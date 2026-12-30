"""Textverarbeitung für die Themenerkennung.

Bewusst einfach und ohne Sprachmodell. Grundlage sind nur Überschrift, URL und
Schlagworte der Medien. Teaser und Volltexte werden nicht verwendet.
"""

from __future__ import annotations

import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

# Umlaute wie in URLs üblich ausschreiben, damit Überschrift und URL-Slug zusammenpassen
_FOLD = str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss"})
_WORD = re.compile(r"[^\W_]+")
_COMPOUND = re.compile(r"[^\W\d_]{2,}(?:-[^\W\d_]{2,})+")
_UUID = re.compile(r"-?a?-?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
# Bewusst nur wenige Endungen: „-er“ abzuschneiden würde „Wetter“ und „Wetten“ gleichsetzen
_SUFFIXES = ("en", "es", "e", "s")

AGENCY = re.compile(r"\b(dpa|afp|reuters|ap|epd|kna|sid|dts|apa)\b", re.IGNORECASE)
# Agenturticker im URL-Pfad, z. B. /newsticker/dpa_nt/…
AGENCY_PATH = re.compile(r"/(dpa|afp|reuters|epd|kna|sid|dts)(?:_[a-z]+)?/", re.IGNORECASE)

# Interne CMS-Schlagworte der Verlage, keine Themen (z. B. „Team First“, „SEO-nicht-benutzen“, „2news“)
KEYWORD_NOISE = re.compile(
    r"^(team\b|kc[ _]|seo\b|aufmacher|g-standard|super-a|2news|newsteam|newsos|aa|aktuell|leben\b|sport-tag)"
    r"|leuchtturm|teaser|import",
    re.IGNORECASE,
)

# Zweibuchstabige Kürzel, die als Begriff zählen
SHORT_OK = {"us", "eu", "un", "ki", "uk"}

STOPWORDS = set(
    """
    aber alle allem allen aller alles als also am an ander andere anderem anderen anderer anderes
    anders auch auf aus bei beim bin bis bist da dabei dadurch dafuer dagegen daher dahin damals damit
    danach daneben dann daran darauf daraus darf darin darueber darum darunter das dass dasselbe davon
    davor dazu dein deine dem demnach den denen denn dennoch der deren derer des deshalb dessen dich die
    dies diese dieselbe diesem diesen dieser dieses dir doch dort du durch duerfen ein eine einem einen
    einer eines einige einigen einiger einiges einmal er es etwa etwas euch euer eure fuer gegen gewesen
    hab habe haben hast hat hatte hatten hier hin hinter ich ihm ihn ihnen ihr ihre ihrem ihren ihrer
    ihres im in indem ins ist ja jede jedem jeden jeder jedes jedoch jene jenem jenen jener jenes jetzt
    kann kannst kein keine keinem keinen keiner keines koennen koennte konnte machen man manche manchem
    manchen mancher manches mein meine meinem meinen meiner mich mir mit muss musste nach nachdem nicht
    nichts noch nun nur ob oder ohne sehr sein seine seinem seinen seiner seit selbst sich sie sind so
    solche solchem solchen solcher soll sollen sollte sondern sonst ueber um und uns unser unsere unter
    viel viele vom von vor waehrend war waren warst was weg weil weiter welche welchem welchen welcher
    welches wenn wer werde werden wie wieder will wir wird wirst wo wollen wollte wuerde wuerden zu zum
    zur zwar zwischen the and for with
    neu neue neuen neuer neues mehr erst erste ersten zwei drei vier fuenf zehn jahr jahre jahren jahres
    tag tage tagen woche wochen monat monaten heute gestern morgen bisher wohl laut sagt sagen sagte geht
    gibt gab macht kommt kommen steht stehen bleibt bleiben zeigt zeigen warum wieso wann wohin was wer
    liveblog liveticker newsblog ticker live video videos bilder foto fotos podcast kommentar meinung
    analyse interview exklusiv eilmeldung update aktuell aktuelle aktuellen nachrichten news newsteam
    ueberblick faq prozent euro millionen milliarden deutschland deutschlands deutsche deutschen deutscher
    online zeitung
    html htm php article artikel li accg id index amp plus premium
    januar februar maerz april mai juni juli august september oktober november dezember
    montag dienstag mittwoch donnerstag freitag samstag sonntag
    """.split()
)

# Rubrikenwörter aus URL-Pfaden und Feed-Kategorien → PRISM-Kategorie oder Bereich außerhalb
SECTION_HINTS: dict[str, str] = {}
for _cat, _words in {
    "politik": "politik inland ausland deutschland innenpolitik aussenpolitik europa international "
    "bundestag wahl wahlen investigativ",
    "wirtschaft": "wirtschaft finanzen geld unternehmen boerse maerkte marktberichte verbraucher "
    "immobilien arbeit karriere konjunktur",
    "wissenschaft": "wissenschaft wissen gesundheit medizin klima umwelt natur forschung",
    "technologie": "netzwelt digital technik technologie tech",
    "gesellschaft": "panorama gesellschaft kultur feuilleton bildung familie vermischtes "
    "kriminalitaet justiz regional region lokales religion personalien",
    "sport": "sport fussball bundesliga formel tennis wintersport handball basketball",
    "unterhaltung": "unterhaltung stars promis royals leute tv kino",
    "ratgeber": "ratgeber auto mobilitaet reise lifestyle leben essen trinken mode beauty "
    "partnerschaft spiele horoskop quiz kaufberatung produkte deals shopping garten",
}.items():
    for _w in _words.split():
        SECTION_HINTS[_w] = _cat
# ganze Pfadsegmente, die sonst über ein Einzelwort falsch zugeordnet würden („leben-wissen“ ≠ Wissenschaft)
SECTION_HINTS.update({"leben-wissen": "ratgeber", "technik-motor": "technologie"})

OFF_TOPIC = {"sport", "unterhaltung", "ratgeber"}


def register_source_names(names: list[str]) -> None:
    """Namen der Medien tauchen in Überschriften und Schlagworten auf, sind aber kein Thema."""
    for name in names:
        STOPWORDS.update(fold(w) for w in _WORD.findall(name))


def fold(word: str) -> str:
    return word.lower().translate(_FOLD)


def stem(word: str) -> str:
    """Leichtes Abschneiden deutscher Endungen (Plural, Kasus), z. B. „Angriffen“ → „angriff“."""
    for suffix in _SUFFIXES:
        if word.endswith(suffix) and len(word) - len(suffix) >= 4:
            return word[: -len(suffix)]
    return word


def tokens(text: str) -> list[tuple[str, str]]:
    """Inhaltswörter als Paare (Stamm, Originalform). Zahlen und Stoppwörter fallen weg."""
    out = []
    for raw in _WORD.findall(text):
        if any(c.isdigit() for c in raw):
            continue
        folded = fold(raw)
        if folded in STOPWORDS or (len(folded) < 3 and folded not in SHORT_OK):
            continue
        s = stem(folded)
        if s in STOPWORDS:
            continue
        out.append((s, raw))
    for raw in _COMPOUND.findall(text):
        folded = fold(raw).replace("-", "")
        if folded not in STOPWORDS:
            out.append((stem(folded), raw))
    return out


def split_kicker(title: str) -> tuple[str, str]:
    """Trennt eine Dachzeile ab („Krieg in der Ukraine: …“, „Oldtimer! - …“)."""
    for sep in (": ", " - ", " – "):
        head, found, rest = title.partition(sep)
        if found and rest and len(head.split()) <= 6:
            return head, rest
    return "", title


_TRACKING = re.compile(r"^(utm_|wt_|at_|ref$|xtor$|cid$|icid$|source$|fbclid$)", re.IGNORECASE)


def normalize_url(url: str, canonical: tuple[str, str] | None = None) -> str:
    """Entfernt Fragment und Tracking-Parameter, damit Feed- und Sitemap-Einträge zusammenfallen.

    `canonical` = (Muster, Ersatz) für Medien, die denselben Artikel unter mehreren
    URLs führen, z. B. ("/!(\\d+)/?$", "/!{}/") für /Slug/!123/ und /Anderer-Slug/!123/.
    """
    parts = urlsplit(url.strip())
    host = parts.netloc.lower()
    path = parts.path
    if canonical and (m := re.search(canonical[0], path)):
        path = canonical[1].format(m.group(1))
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if not _TRACKING.match(k)]
    return urlunsplit((parts.scheme.lower(), host, path, urlencode(query), ""))


def _segment_words(segment: str) -> list[str]:
    segment = re.sub(r"\.(html?|php)$", "", segment)
    segment = _UUID.sub("", segment)
    return [w for w in re.split(r"[-_.!]+", segment) if w]


def url_parts(url: str) -> tuple[str, list[str]]:
    """Liefert (Slug-Text, Rubriken) eines Artikel-Links.

    Als Slug gilt das Pfadsegment mit den meisten Wörtern, die übrigen Segmente
    sind Rubriken (z. B. /politik/deutschland/).
    """
    segments = [s for s in urlsplit(url).path.split("/") if s]
    if not segments:
        return "", []
    scored = [(sum(1 for w in _segment_words(s) if w.isalpha()), i) for i, s in enumerate(segments)]
    best_count, best = max(scored)
    if best_count < 3:
        best = -1
    slug = " ".join(_segment_words(segments[best])) if best >= 0 else ""
    sections = [fold(s) for i, s in enumerate(segments) if i != best and not any(c.isdigit() for c in s)]
    return slug, sections


def section_hint(sections: list[str], keywords: list[str]) -> str | None:
    """Rubrik eines Artikels: die spezifischste bekannte Rubrik im Pfad, sonst eine Feed-Kategorie."""
    for segment in reversed(sections):
        if segment in SECTION_HINTS:
            return SECTION_HINTS[segment]
        for word in reversed(_segment_words(segment)):
            if word in SECTION_HINTS:
                return SECTION_HINTS[word]
    for kw in keywords:
        hint = SECTION_HINTS.get(fold(kw.strip()))
        if hint:
            return hint
    return None


def clean_keyword(keyword: str) -> str:
    """Bereinigt ein Schlagwort; interne CMS-Schlagworte werden zu einem leeren String."""
    keyword = re.sub(r"\s*\([^)]*\)$", "", keyword.strip())  # „(ks)“, „(geb.1946)“
    return "" if KEYWORD_NOISE.search(keyword) else keyword
