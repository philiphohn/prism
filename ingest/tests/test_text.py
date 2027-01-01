import unittest
from datetime import datetime, timedelta, timezone

from prism_ingest.cluster import cluster
from prism_ingest.config import Source
from prism_ingest.parse import parse_feed, parse_sitemap
from prism_ingest.store import Item
from prism_ingest.text import clean_keyword, normalize_url, section_hint, split_kicker, stem, tokens, url_parts

SOURCE = Source(id="test", name="Test", group="kern", kind="", spectrum="", owner="", feeds=(),
                exclude_paths=("/regionales/",))


class TextTest(unittest.TestCase):
    def test_stem_keeps_wetter_and_wetten_apart(self):
        self.assertNotEqual(stem("wetter"), stem("wetten"))
        self.assertEqual(stem("angriffen"), stem("angriffe"))

    def test_tokens_fold_umlauts_like_url_slugs(self):
        title = [s for s, _ in tokens("Unfälle in Leipzig")]
        slug = [s for s, _ in tokens(url_parts("https://example.org/panorama/unfaelle-in-leipzig.html")[0])]
        self.assertEqual(title, slug)

    def test_tokens_add_hyphen_compounds(self):
        surfaces = [raw for _, raw in tokens("Sparkurs für Sachsen-Anhalt")]
        self.assertIn("Sachsen-Anhalt", surfaces)

    def test_split_kicker(self):
        self.assertEqual(split_kicker("Krieg in der Ukraine: Feuerpause"), ("Krieg in der Ukraine", "Feuerpause"))
        self.assertEqual(split_kicker("Ohne Dachzeile"), ("", "Ohne Dachzeile"))

    def test_normalize_url(self):
        self.assertEqual(
            normalize_url("https://www.example.org/panorama/x-a-1.html?utm_source=rss#ref=rss"),
            "https://www.example.org/panorama/x-a-1.html",
        )
        canonical = ("/!(\\d+)/?$", "/!{}/")
        self.assertEqual(
            normalize_url("https://example.org/Nach-den-US-Angriffen-auf-Kuba/!6241905/", canonical),
            normalize_url("https://example.org/Militaerschlag-war-laut-Trump/!6241905/", canonical),
        )

    def test_url_parts_and_section(self):
        slug, sections = url_parts(
            "https://example.org/ausland/tuerkei-ankara-bringt-luftabwehr-a-c9e820f5-d172-4153-8ac7-dedf8cf1c066"
        )
        self.assertEqual(slug, "tuerkei ankara bringt luftabwehr")
        self.assertEqual(section_hint(sections, []), "politik")
        _, sections = url_parts("https://example.org/leben-wissen/auto/oldtimer-diese-autos-sind-reif-6b23ec43")
        self.assertEqual(section_hint(sections, []), "ratgeber")

    def test_clean_keyword(self):
        self.assertEqual(clean_keyword("Personalausweise (ks)"), "Personalausweise")
        self.assertEqual(clean_keyword("Donald (geb.1946)"), "Donald")
        self.assertEqual(clean_keyword("SEO-nicht-benutzen"), "")


FEED = """<?xml version="1.0"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>T</title>
<item><title>Kuba: Angriff</title><link>https://example.org/ausland/kuba-angriff.html#ref=rss</link>
<pubDate>Wed, 30 Dec 2026 10:00:00 +0100</pubDate><description>Teaser wird verworfen</description>
<author>Erika Mustermann</author><dc:source>dpa/krö</dc:source><category>Kuba</category></item>
<item><title>Regional</title><link>https://example.org/regionales/x.html</link></item>
</channel></rss>""".encode()

SITEMAP = """<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
 xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"><url><loc>https://example.org/a.html</loc>
<news:news><news:publication_date>2026-12-30T09:00:00Z</news:publication_date><news:title>Titel</news:title>
<news:keywords>Kuba, Team First</news:keywords></news:news></url></urlset>""".encode()


class ParseTest(unittest.TestCase):
    def test_feed_keeps_only_metadata(self):
        items = parse_feed(FEED, SOURCE)
        self.assertEqual(len(items), 1)  # /regionales/ ausgeschlossen
        it = items[0]
        self.assertEqual(it.url, "https://example.org/ausland/kuba-angriff.html")
        self.assertEqual(it.agency, "dpa")
        self.assertEqual(it.keywords, ["Kuba"])
        self.assertNotIn("Mustermann", repr(it))
        self.assertNotIn("Teaser", repr(it))

    def test_sitemap(self):
        (it,) = parse_sitemap(SITEMAP, SOURCE)
        self.assertEqual(it.keywords, ["Kuba"])
        self.assertEqual(it.published, datetime(2026, 12, 30, 9, tzinfo=timezone.utc))


class ClusterTest(unittest.TestCase):
    def test_same_story_from_two_outlets_forms_one_topic(self):
        t0 = datetime(2026, 12, 30, 8, tzinfo=timezone.utc)

        def item(src, title, url, minutes):
            ts = t0 + timedelta(minutes=minutes)
            return Item(url=url, source_id=src, title=title, published=ts, keywords=[], agency=None,
                        via="feed", first_seen=ts, last_seen=ts)

        items = [
            item("a", "Galeria: Insolvenzverfahren beginnt im Januar", "https://a.de/wirtschaft/galeria-insolvenz", 0),
            item("b", "Galeria-Insolvenz startet zum 1. Januar", "https://b.de/wirtschaft/galeria-insolvenz-start", 5),
            item("c", "Vierschanzentournee: Skispringer enttäuschen", "https://c.de/sport/vierschanzentournee", 7),
            item("a", "Vierschanzentournee: Fehlstart der Skispringer", "https://a.de/sport/skispringen", 9),
        ] + [item("c", f"Füllmeldung {w}", f"https://c.de/x/{w}-meldung", 10 + i)
             for i, w in enumerate(["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"])]
        topics = [t for t in cluster(items, {"a": "kern", "b": "kern", "c": "kern"}) if len(t.outlets) >= 2]
        outlets = sorted(sorted(t.outlets) for t in topics)
        self.assertEqual(outlets, [["a", "b"], ["a", "c"]])
        galeria = next(t for t in topics if t.outlets == {"a", "b"})
        self.assertEqual(galeria.category(), ("wirtschaft", None))
        self.assertIn("Galeria", " ".join(galeria.label_terms()))



class RobotsTest(unittest.TestCase):
    def test_rfc9309_rules(self):
        from prism_ingest.fetch import Robots

        body = "User-agent: *\nAllow: /feed/$\nDisallow: /feed/\nDisallow: */comments/\n"
        r = Robots(200, body)
        self.assertTrue(r.can_fetch("PRISM-Bot", "https://example.org/feed/"))
        self.assertFalse(r.can_fetch("PRISM-Bot", "https://example.org/feed/atom/"))
        self.assertFalse(r.can_fetch("PRISM-Bot", "https://example.org/a/comments/"))

    def test_status_codes(self):
        from prism_ingest.fetch import Robots

        self.assertTrue(Robots(404, "").can_fetch("PRISM-Bot", "https://example.org/feed"))
        for status in (401, 403, 429, 500, 0):
            self.assertFalse(Robots(status, "").can_fetch("PRISM-Bot", "https://example.org/feed"), status)

    def test_exclude_pattern(self):
        source = Source(id="t", name="T", group="test", kind="", spectrum="", owner="", feeds=(),
                        exclude_paths=("*/dpa-*",))
        feed = FEED.replace(b"/ausland/kuba-angriff.html", b"/berlin/dpa-kuba.html")
        self.assertEqual([i.url for i in parse_feed(feed, source)], ["https://example.org/regionales/x.html"])


class StoreTest(unittest.TestCase):
    def test_sqlite_roundtrip(self):
        import tempfile
        from pathlib import Path

        from prism_ingest.store import Store

        with tempfile.TemporaryDirectory() as d:
            store = Store(Path(d) / "t.sqlite3")
            seen = datetime(2026, 12, 30, 10, tzinfo=timezone.utc)
            items = parse_feed(FEED, SOURCE)
            self.assertEqual(store.upsert(items, seen), 1)
            self.assertEqual(store.upsert(items, seen), 0)
            (it,) = store.items_since(seen - timedelta(hours=48))
            self.assertEqual(it.keywords, ["Kuba"])
            store.save_radar("2026-12-30T10:00:00Z", "{}")
            store.save_radar("2026-12-30T10:10:00Z", '{"a":1}')
            self.assertEqual(store._x("SELECT data FROM prism_radar").fetchall()[0]["data"], '{"a":1}')
            store.close()


class KnowledgeTest(unittest.TestCase):
    def _knowledge(self, responses):
        import tempfile
        from pathlib import Path

        from prism_ingest.config import Settings
        from prism_ingest.knowledge import Knowledge
        from prism_ingest.store import Store

        self.tmp = tempfile.TemporaryDirectory()
        store = Store(Path(self.tmp.name) / "k.sqlite3")
        settings = Settings(user_agent="PRISM-Bot/0.1", feed_interval_minutes=10, sitemap_interval_minutes=30,
                            window_hours=48, retention_days=14, data_dir=Path(self.tmp.name))
        k = Knowledge(store, settings)
        calls = []

        def fake(url, headers=None):
            calls.append(url)
            for marker, data in responses.items():
                if marker in url:
                    return data
            return None

        k._get_json = fake
        return k, calls

    def tearDown(self):
        self.tmp.cleanup()

    def test_dip_ranks_by_matching_terms_and_caches(self):
        dip = {"documents": [
            {"id": 1, "titel": "Bewertung der US-Politik gegenüber Kuba", "datum": "2026-08-21", "vorgangstyp": "Schriftliche Frage"},
            {"id": 2, "titel": "Haushalt 2027", "datum": "2026-12-01", "vorgangstyp": "Gesetzgebung"},
            {"id": 3, "titel": "Kuba - Völkerrecht verteidigen", "datum": "2026-11-12", "vorgangstyp": "Antrag"},
        ]}
        k, calls = self._knowledge({"dip.bundestag.de": dip})
        result = k.dip(["Kuba", "US-Politik"])
        self.assertEqual([r["url"].rsplit("/", 1)[1] for r in result], ["1", "3"])  # 2 Treffer vor 1, ohne Treffer raus
        k.dip(["Kuba", "US-Politik"])
        self.assertEqual(len(calls), 1)  # zweite Anfrage aus dem Zwischenspeicher

    def test_openalex_uses_exact_wikidata_match_and_filters_titles(self):
        wikidata = {"search": [{"label": "Cuba", "match": {"language": "de", "text": "Kuba"}}]}
        openalex = {"results": [
            {"id": "W1", "display_name": "Cuba and the embargo", "publication_year": 2021, "doi": None, "type": "article"},
            {"id": "W2", "display_name": "Unrelated paper", "publication_year": 2022, "doi": None, "type": "article"},
        ]}
        k, _ = self._knowledge({"wikidata.org": wikidata, "openalex.org": openalex})
        works, query = k.openalex(["Kuba"])
        self.assertEqual(query, "Cuba")
        self.assertEqual([w["title"] for w in works], ["Cuba and the embargo"])


class EvaluateTest(unittest.TestCase):
    def test_weighted_estimate(self):
        from prism_ingest.evaluate import _estimate

        # Schicht „gleich-1“: 100 Paare, Stichprobe 2 (1 richtig); „getrennt-1“: 1000 Paare, 4 bewertet (1 übersehen)
        strata = {"gleich-1": [(True, True), (False, True)],
                  "getrennt-1": [(False, False), (False, False), (False, False), (True, False)]}
        p, r, f1 = _estimate(strata, {"gleich-1": 100, "getrennt-1": 1000}, extra=0, extra_true=0.0)
        self.assertAlmostEqual(p, 0.5)
        self.assertAlmostEqual(r, 50 / (50 + 250))
        # Zusätzliche Paare ohne Schicht zählen mit ihrem Anteil nur für die Genauigkeit
        p2, r2, _ = _estimate(strata, {"gleich-1": 100, "getrennt-1": 1000}, extra=100, extra_true=50.0)
        self.assertAlmostEqual(p2, (50 + 50) / 200)
        self.assertAlmostEqual(r2, r)

    def test_check_series_count_only_for_their_region(self):
        from prism_ingest.evaluate import _extra_true

        # 100 Paare abgedeckt (Anteil 0,9), 900 außerhalb aller Serien: dort gilt der Anteil aller Prüfpaare
        covered = [True] * 9 * 2 + [False] * 2
        self.assertAlmostEqual(_extra_true([(100, covered)], 900, covered, covered), 1000 * 0.9)
        # zu wenige Prüfpaare im Bereich: Anteil aller Prüfpaare
        self.assertAlmostEqual(_extra_true([(100, [False] * 3)], 0, [True] * 10, [True] * 10), 100.0)

    def test_allocation_prefers_large_uncertain_strata(self):
        from prism_ingest.evaluate import _allocate

        strata = {"gross": [("a", str(i)) for i in range(5000)], "klein": [("b", str(i)) for i in range(50)],
                  "sicher": [("c", str(i)) for i in range(5000)]}
        rows = ([{"schicht": "gross", "label": i % 2 == 0} for i in range(20)]
                + [{"schicht": "klein", "label": i % 2 == 0} for i in range(20)]
                + [{"schicht": "sicher", "label": True} for _ in range(20)])
        add = _allocate(strata, rows, 50)
        self.assertLessEqual(sum(add.values()), 50)
        self.assertGreater(add["gross"], add["sicher"])
        self.assertEqual(add["klein"], 0)

    def test_pairs_only_across_outlets(self):
        from prism_ingest.cluster import bundle, vectorize
        from prism_ingest.evaluate import _same_topic_pairs, _strata, similar_pairs

        t0 = datetime(2026, 12, 30, 8, tzinfo=timezone.utc)
        items = [Item(url=f"https://{s}.de/{i}", source_id=s, title=t, published=t0, keywords=[], agency=None,
                      via="feed", first_seen=t0, last_seen=t0)
                 for i, (s, t) in enumerate([("a", "Galeria Insolvenz beginnt"), ("a", "Galeria Insolvenz Filialen"),
                                             ("b", "Galeria Insolvenz startet"), ("c", "Skispringer enttäuschen"),
                                             ("d", "Skispringer Fehlstart"), ("d", "Wetter Sturm")])]
        docs = vectorize(items, {})
        similar = similar_pairs(docs)
        self.assertTrue(similar)
        self.assertTrue(all(a.split("/")[2] != b.split("/")[2] for a, b in similar))
        strata = _strata(similar, _same_topic_pairs(bundle(docs)))
        self.assertTrue(all(h.startswith(("gleich-", "getrennt-")) for h in strata))

    def test_read_labels(self):
        import tempfile
        from pathlib import Path

        from prism_ingest.evaluate import FIELDS, read_pairs

        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "paare.csv"
            path.write_text(",".join(FIELDS) + "\n" + "\n".join(f"{i},{v}" + "," * (len(FIELDS) - 2)
                                                             for i, v in enumerate(["j", "Nein", "?", ""])),
                            encoding="utf-8")
            self.assertEqual([r["label"] for r in read_pairs(path)], [True, False, None, None])


class SemanticTest(unittest.TestCase):
    def _items(self, pairs):
        t0 = datetime.now(timezone.utc).replace(microsecond=0)
        return [Item(url=f"https://{src}.de/{i}", source_id=src, title=title, published=t0 + timedelta(minutes=i),
                     keywords=[], agency=None, via="feed", first_seen=t0 + timedelta(minutes=i),
                     last_seen=t0 + timedelta(minutes=i))
                for i, (src, title) in enumerate(pairs)]

    def test_meaning_joins_headlines_without_shared_terms(self):
        import numpy as np

        from prism_ingest.cluster import bundle, vectorize

        docs = vectorize(self._items([("a", "Havanna unter Beschuss"), ("b", "Luftschlag gegen Kuba")]), {})
        for d in docs:
            d.emb = np.array([1.0, 0.0], dtype=np.float32)
        self.assertEqual(len(bundle(docs)), 1)
        self.assertEqual(len(bundle(docs, weight=0)), 0)  # ohne gemeinsame Begriffe kein Thema

    def test_opted_out_source_is_not_embedded_and_cache_is_reused(self):
        import tempfile
        from pathlib import Path

        from prism_ingest import embed
        from prism_ingest.cluster import vectorize
        from prism_ingest.config import Settings

        calls = []

        def fake(texts):
            calls.append(list(texts))
            return [[1.0, float(len(t))] for t in texts]

        with tempfile.TemporaryDirectory() as d:
            sources = (Source(id="a", name="A", group="kern", kind="", spectrum="", owner="", feeds=()),
                       Source(id="b", name="B", group="kern", kind="", spectrum="", owner="", feeds=(),
                              llm_allowed=False))
            settings = Settings(user_agent="t", feed_interval_minutes=10, sitemap_interval_minutes=30,
                                window_hours=48, retention_days=14, data_dir=Path(d), sources=sources)
            items = self._items([("a", "Erste Meldung"), ("b", "Zweite Meldung")])
            docs = vectorize(items, {})
            self.assertTrue(embed.attach(docs, settings, fake))
            self.assertEqual(calls, [["Erste Meldung"]])
            self.assertIsNotNone(docs[0].emb)
            self.assertIsNone(docs[1].emb)
            again = vectorize(items, {})
            embed.attach(again, settings, fake)
            self.assertEqual(len(calls), 1)  # aus dem Zwischenspeicher
            self.assertAlmostEqual(float(again[0].emb @ docs[0].emb), 1.0, places=3)


class DraftTest(unittest.TestCase):
    def test_names_of_members_are_removed(self):
        from prism_ingest.drafts import _clean_dip

        text = "Antrag\nder Abgeordneten Erika Muster, Max Beispiel\nund der Fraktion Die Linke\nKuba – Völkerrecht"
        cleaned = _clean_dip(text)
        self.assertNotIn("Muster", cleaned)
        self.assertIn("der Fraktion Die Linke", cleaned)

    def test_names_in_written_questions_are_removed(self):
        from prism_ingest.drafts import _clean_dip

        text = ("Verzeichnis der Fragenden Muster, Erika, Dr. (AfD) . . . . . 12\n"
                "12. Abgeordnete\nDr. Erika von der Muster\n(AfD)\nWie hoch sind die Preise?\n"
                "Antwort des Parlamentarischen Staatssekretärs Max Beispiel vom 5. November 2026\n"
                "Siehe Frage 7 der Abgeordneten Erika Muster auf Drucksache 21/1.")
        cleaned = _clean_dip(text)
        self.assertNotIn("Muster", cleaned)
        self.assertNotIn("Beispiel", cleaned)
        self.assertIn("Frage aus der Fraktion AfD: Wie hoch", cleaned)
        self.assertIn("Antwort des Parlamentarischen Staatssekretärs vom 5. November", cleaned)

    def test_quote_must_appear_in_passage(self):
        from prism_ingest.drafts import _support

        passage = "Seit 1992 verurteilt die UN-Generalversammlung jährlich mit großer Mehrheit die Blockade."
        self.assertEqual(_support("verurteilt die UN-Generalversammlung jährlich mit großer Mehrheit", passage)[0], 0.9)
        self.assertLess(_support("Seit 1992", passage)[0], 0.9)  # zu kurz
        self.assertLess(_support("Die USA haben die Blockade beendet", passage)[0], 0.5)

    def test_positions_need_their_authors(self):
        from prism_ingest.drafts import _position_flag

        motion = {"kind": "Antrag", "detail": "Fraktion DIE LINKE"}
        self.assertIsNotNone(_position_flag({"text": "Die USA sehen Kuba als Hinterhof.", "aiEvidence": "meinung"}, motion))
        self.assertIsNone(_position_flag({"text": "Die Linke fordert Hilfe für Kuba.", "aiEvidence": "meinung"}, motion))
        self.assertIsNone(_position_flag({"text": "Die Union fordert mehr.", "aiEvidence": "meinung"},
                                         {"kind": "Antrag", "detail": "Fraktion der CDU/CSU"}))

    def test_draft_follows_its_story_when_topic_id_changes(self):
        from prism_ingest.drafts import _keys, assign

        old = {"id": "aaaaaaaaaa", "articles": [{"url": f"https://a.de/{i}"} for i in range(10)]}
        new = {"id": "bbbbbbbbbb", "articles": [{"url": f"https://a.de/{i}"} for i in range(4, 20)]}
        other = {"id": "cccccccccc", "articles": [{"url": "https://a.de/x"}]}
        index = {"aaaaaaaaaa": {"generatedAt": "2026-12-31T10:00:00Z", "articles": _keys(old)}}
        self.assertEqual(assign([new, other], index), {"bbbbbbbbbb": "aaaaaaaaaa"})


if __name__ == "__main__":
    unittest.main()
