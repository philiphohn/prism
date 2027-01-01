"""Sprachmodelle für Entwürfe (Ebene 3) über kostenlose Zugänge mit OpenAI-kompatibler Schnittstelle.

Solange PRISM keine Förderung hat, laufen die Entwürfe über freie Kontingente. Die Anbieter
werden der Reihe nach versucht; scheitert einer oder liefert kein gültiges JSON, kommt der
nächste. Alle hier eingetragenen Anbieter nutzen Anfragen laut ihren Bedingungen nicht zum
Training (Stand 31.12.2026, siehe ingest/README.md). Anbieter, die das tun, gehören nicht hierher.

Umgebungsvariablen (alle optional):
  PRISM_LLM_ORDER           Reihenfolge, z. B. „gemini,ovh“ (Standard: alle eingerichteten)
  PRISM_GEMINI_API_KEY      Google AI Studio; PRISM_GEMINI_MODEL wählt das Modell
  PRISM_CLOUDFLARE_ACCOUNT, PRISM_CLOUDFLARE_TOKEN   Workers AI
  PRISM_OVH_MODEL           OVHcloud AI Endpoints, anonym ohne Schlüssel; nur zum Testen (PRISM_LLM_ORDER=ovh)

Schlüssel testen: `python -m prism_ingest.llm` schickt jedem Anbieter eine kurze Anfrage.
"""

from __future__ import annotations

import json
import logging
import os
import re
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field

log = logging.getLogger("prism_ingest")

TIMEOUT = 240  # große Modelle brauchen für 2.000 Wörter Antwort eine Weile


@dataclass(frozen=True)
class Provider:
    name: str
    label: str  # für die Anzeige, z. B. „Qwen3.5 397B (OVHcloud)“
    base_url: str
    model: str
    key: str | None = None
    headers: dict = field(default_factory=dict)


def providers() -> list[Provider]:
    env = os.environ.get
    available: dict[str, Provider] = {}
    if env("PRISM_GEMINI_API_KEY"):
        model = env("PRISM_GEMINI_MODEL", "gemini-3.5-flash-lite")
        available["gemini"] = Provider("gemini", f"{model} (Google)",
                                       "https://generativelanguage.googleapis.com/v1beta/openai", model,
                                       env("PRISM_GEMINI_API_KEY"))
    if env("PRISM_CLOUDFLARE_ACCOUNT") and env("PRISM_CLOUDFLARE_TOKEN"):
        model = env("PRISM_CLOUDFLARE_MODEL", "@cf/google/gemma-4-26b-a4b-it")
        available["cloudflare"] = Provider(
            "cloudflare", f"{model.rsplit('/', 1)[-1]} (Cloudflare)",
            f"https://api.cloudflare.com/client/v4/accounts/{env('PRISM_CLOUDFLARE_ACCOUNT')}/ai/v1", model,
            env("PRISM_CLOUDFLARE_TOKEN"))
    # Nur zum Ausprobieren: anonym ohne Schlüssel, aber nur eine Anfrage je Modell und Tag
    # (Kopfzeilen der Antwort, Stand 31.12.2026). Deshalb nicht in der Standardreihenfolge.
    model = env("PRISM_OVH_MODEL", "gemma-4-26b-a4b")
    available["ovh"] = Provider("ovh", f"{model} (OVHcloud)", "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1", model)

    order = [n.strip() for n in env("PRISM_LLM_ORDER", "gemini,cloudflare").split(",") if n.strip()]
    return [available[n] for n in order if n in available]


class NoAnswer(Exception):
    pass


def _post(p: Provider, payload: dict) -> dict:
    headers = {"Content-Type": "application/json", "User-Agent": "PRISM-Entwurf/0.1", **p.headers}
    if p.key:
        headers["Authorization"] = f"Bearer {p.key}"
    req = urllib.request.Request(f"{p.base_url}/chat/completions", json.dumps(payload).encode(), headers)
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return json.loads(r.read())


def _reason(e: urllib.error.HTTPError) -> str:
    """Kurzer Grund aus der Fehlerantwort, etwa „API key not valid“. Der Schlüssel steht darin nicht."""
    try:
        body = json.loads(e.read())
    except (ValueError, OSError):
        return ""
    if isinstance(body, list) and body:
        body = body[0]
    err = body.get("error") if isinstance(body, dict) else None
    if isinstance(err, dict):
        return str(err.get("message", ""))[:160]
    if isinstance(body, dict) and body.get("errors"):  # Cloudflare
        return "; ".join(str(x.get("message", x)) if isinstance(x, dict) else str(x) for x in body["errors"])[:160]
    return str(err or "")[:160]


def _json(text: str) -> dict:
    """JSON aus der Antwort, auch wenn das Modell Denkspuren oder Codeblöcke drumherum schreibt."""
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("kein JSON-Objekt in der Antwort")
    return json.loads(text[start:end + 1])


def complete_json(system: str, user: str, check=None, max_tokens: int = 12000) -> tuple[dict, Provider]:
    """Fragt die Anbieter der Reihe nach, bis einer gültiges JSON liefert (und `check` es annimmt)."""
    errors = []
    for p in providers():
        payload = {
            "model": p.model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "temperature": 0.2,
            "max_tokens": max_tokens,
            "response_format": {"type": "json_object"},
        }
        for attempt in range(2):
            try:
                started = time.monotonic()
                answer = _post(p, payload)
                content = answer["choices"][0]["message"].get("content") or ""
                try:
                    data = _json(content)
                except ValueError:
                    log.warning("%s: Antwort ohne gültiges JSON (%s): %.300s", p.name,
                                answer["choices"][0].get("finish_reason"), content)
                    raise
                if check:
                    check(data)
                log.info("Entwurf von %s in %.0f s", p.label, time.monotonic() - started)
                return data, p
            except urllib.error.HTTPError as e:
                reason = _reason(e)
                errors.append(f"{p.name}: HTTP {e.code}" + (f" ({reason})" if reason else ""))
                if e.code == 429 and attempt == 0:
                    time.sleep(35)  # Minutengrenze abwarten, dann ein zweiter Versuch
                    continue
                break
            except (urllib.error.URLError, TimeoutError, OSError, KeyError, IndexError, ValueError) as e:
                errors.append(f"{p.name}: {type(e).__name__}: {str(e)[:120]}")
                break
    raise NoAnswer("; ".join(errors) or "kein Anbieter eingerichtet")


def main() -> int:
    """Schickt jedem eingerichteten Anbieter einzeln eine kurze Anfrage im selben Format wie die Entwürfe."""
    found = providers()
    if not found:
        print("Kein Anbieter eingerichtet.")
        return 1
    failed = 0
    for p in found:
        os.environ["PRISM_LLM_ORDER"] = p.name
        started = time.monotonic()
        try:
            data, _ = complete_json("Antworte nur mit einem JSON-Objekt.", 'Gib genau {"ok": true} zurück.',
                                    max_tokens=2000)
            print(f"{p.label}: Antwort in {time.monotonic() - started:.1f} s, {json.dumps(data)[:60]}")
        except NoAnswer as e:
            failed += 1
            print(f"{p.label}: keine Antwort, {e}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
