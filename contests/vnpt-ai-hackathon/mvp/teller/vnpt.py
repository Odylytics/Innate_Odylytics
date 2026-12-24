"""VNPT AI clients (eKYC, SmartBot, SmartVoice): standard library HTTP, keys from env vars only, short timeouts.

Written from ../../notes/api-research.md (copies of VNPT documents). NOT YET CALLED against the real service: no keys until the organizers send them.
A product without its keys runs in MOCK mode; `modes()` reports it and every result carries `mock`.
Any failure (timeout, HTTP error, unexpected body) raises Unavailable; the caller then uses the fallback path, never a silent pass.
"""
import json
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

HOST = "https://api.idg.vnpt.vn"
BOT_URL = "https://assistant-stream.vnpt.vn/v1/conversation"
TIMEOUT_S = 8
HASH_TTL_S = 6 * 86400  # an uploaded file hash works for 7 days; upload again one day early


class Unavailable(Exception):
    """VNPT could not give an answer we can use. Never means pass or fail."""


def _env(product: str) -> tuple[str, str] | None:
    keys = os.environ.get(f"VNPT_{product}_TOKEN_ID"), os.environ.get(f"VNPT_{product}_TOKEN_KEY")
    ok = all(keys) and os.environ.get("VNPT_USERNAME") and os.environ.get("VNPT_PASSWORD")
    if product == "SMARTBOT":
        ok = ok and os.environ.get("VNPT_SMARTBOT_BOT_ID")
    return keys if ok else None


def modes() -> dict[str, str]:
    return {p.lower(): "live" if _env(p) else "mock" for p in ("EKYC", "SMARTBOT", "SMARTVOICE")}


def _http(url: str, data: bytes, headers: dict, timeout: float = TIMEOUT_S) -> bytes:
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers, method="POST"), timeout=timeout) as r:
            return r.read(4_000_000)
    except (OSError, ValueError) as e:  # URLError, HTTPError and timeouts are OSError
        raise Unavailable(f"{urllib.parse.urlparse(url).path}: {type(e).__name__} {getattr(e, 'code', '')}".strip()) from None


def _json(raw: bytes) -> dict:
    try:
        d = json.loads(raw)
    except ValueError:
        raise Unavailable("response is not JSON") from None
    if not isinstance(d, dict):
        raise Unavailable("response is not an object")
    return d


_token: dict = {"value": None, "until": 0.0}
_lock = threading.Lock()


def _bearer() -> str:
    with _lock:
        if _token["value"] and time.time() < _token["until"]:
            return _token["value"]
        body = json.dumps({"username": os.environ["VNPT_USERNAME"], "password": os.environ["VNPT_PASSWORD"], "client_id": "clientapp",
                           "client_secret": "password", "grant_type": "password"}).encode()
        d = _json(_http(HOST + "/auth/oauth/token", body, {"Content-Type": "application/json"}))
        if not d.get("access_token"):
            raise Unavailable("no access_token")
        # refresh well before expiry; about 8 hours according to other teams' notes
        _token.update(value=d["access_token"], until=time.time() + min(float(d.get("expires_in") or 3600), 28800) * 0.8)
        return _token["value"]


def _headers(product: str) -> dict:
    tid, key = _env(product)
    return {"Authorization": f"Bearer {_bearer()}", "Token-id": tid, "Token-key": key}


def _multipart(fields: dict[str, str], name: str, filename: str, content: bytes, ctype: str) -> tuple[bytes, str]:
    b = uuid.uuid4().hex
    out = b"".join(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
    out += f'--{b}\r\nContent-Disposition: form-data; name="{name}"; filename="{filename}"\r\nContent-Type: {ctype}\r\n\r\n'.encode() + content + f"\r\n--{b}--\r\n".encode()
    return out, f"multipart/form-data; boundary={b}"


# --- eKYC -------------------------------------------------------------------------------------------------------------
def _ekyc(path: str, body: dict) -> dict:
    d = _json(_http(HOST + path, json.dumps({**body, "token": uuid.uuid4().hex, "client_session": f"WEB_innate_{uuid.uuid4().hex}"}).encode(),
                    {**_headers("EKYC"), "Content-Type": "application/json", "mac-address": "TEST1"}))
    if d.get("message") != "IDG-00000000" or not isinstance(d.get("object"), dict):
        raise Unavailable(f"{path}: {str(d.get('message'))[:40]}")
    return d["object"]


def upload(photo: bytes) -> str:
    body, ctype = _multipart({"title": "innate"}, "file", "face.jpg", photo, "image/jpeg")
    d = _json(_http(HOST + "/file-service/v1/addFile", body, {**_headers("EKYC"), "Content-Type": ctype, "mac-address": "TEST1"}))
    h = (d.get("object") or {}).get("hash")
    if not h:
        raise Unavailable("addFile: no hash")
    return h


_hashes: dict[str, tuple[str, float]] = {}  # customer id -> (enrolment photo hash, uploaded at); lost on restart, then uploaded again


def face_check(customer_id: str, enrolled: bytes, selfie: bytes, simulate: str = "match") -> dict:
    """-> {"result": "match" | "mismatch" | "spoof" | "covered", "mock": bool, "calls": [...]}; raises Unavailable.
    `simulate` is read in mock mode only."""
    if _env("EKYC") is None:
        if simulate == "unavailable":
            raise Unavailable("simulated outage")
        return {"result": simulate if simulate in ("match", "mismatch", "spoof", "covered") else "mismatch", "mock": True, "calls": []}
    live = upload(selfie)
    lv = _ekyc("/ai/v1/face/liveness", {"img": live})
    if lv.get("liveness") != "success":  # decide on this field; liveness_prob runs backwards
        return {"result": "spoof", "mock": False, "calls": ["liveness"]}
    if str(_ekyc("/ai/v1/face/mask", {"img": live}).get("masked")).lower() != "no":
        return {"result": "covered", "mock": False, "calls": ["liveness", "mask"]}
    h, at = _hashes.get(customer_id, ("", 0.0))
    if time.time() - at > HASH_TTL_S:
        h = upload(enrolled)
        _hashes[customer_id] = (h, time.time())
    c = _ekyc("/ai/v1/face/compare-general", {"img_face1": h, "img_face2": live, "thres_level": "normal"})
    ok = c.get("msg") == "MATCH" and c.get("multiple_faces") in (False, None, "false", "no")
    return {"result": "match" if ok else "mismatch", "mock": False, "prob": c.get("prob"), "calls": ["liveness", "mask", "compare-general"]}


# --- SmartBot ---------------------------------------------------------------------------------------------------------
def parse_sse(raw: bytes) -> str:
    """Join the text cards of a SmartBot stream. A `chuyen_gdv` card (hand over to a person) returns "[[STAFF]]"."""
    parts: list[str] = []
    for line in raw.decode("utf-8", "replace").splitlines():
        if not line.startswith("data:"):
            continue
        try:
            d = json.loads(line[5:])
        except ValueError:
            continue
        obj = (d.get("object") or {}) if isinstance(d, dict) else {}
        sb = obj.get("sb") or obj
        for card in sb.get("card_data") or []:
            if card.get("type") == "chuyen_gdv":
                return "[[STAFF]]"
            if card.get("text"):
                status = (sb.get("card_data_info") or {}).get("status")
                if status == 0:  # a complete answer in one event replaces the partial ones
                    parts = []
                parts.append(str(card["text"]))
    text = "".join(parts).strip()
    if not text:
        raise Unavailable("SmartBot: empty answer")
    return text


def ask_bot(text: str, system_prompt: str) -> str:
    """One stateless question with a random sender and session id: no name, account number or touch data goes out. Raises Unavailable."""
    if _env("SMARTBOT") is None:
        raise Unavailable("SmartBot has no keys (mock mode)")
    body = {"bot_id": os.environ["VNPT_SMARTBOT_BOT_ID"], "sender_id": uuid.uuid4().hex, "session_id": uuid.uuid4().hex, "text": text,
            "input_channel": "api", "metadata": {"button_variables": []}, "settings": {"system_prompt": system_prompt, "advance_prompt": ""}}
    return parse_sse(_http(BOT_URL, json.dumps(body).encode(), {**_headers("SMARTBOT"), "Content-Type": "application/json"}, 20))


# --- SmartVoice -------------------------------------------------------------------------------------------------------
def speak(text: str) -> str | None:
    """Audio URL, or None in mock mode (the page then uses the browser voice and says so).
    UNVERIFIED body: api-research.md gives the path and `region` only; check the organizers' document first."""
    if _env("SMARTVOICE") is None:
        return None
    d = _json(_http(HOST + "/tts-service/v2/standard", json.dumps({"text": text, "region": "female_north"}).encode(),
                    {**_headers("SMARTVOICE"), "Content-Type": "application/json"}, 15))
    o = d.get("object") or {}
    link = o.get("audio_link") or next((x.get("audio_link") for x in o.get("playlist") or [] if x.get("audio_link")), None)
    if not (isinstance(link, str) and link.startswith("https://")):
        raise Unavailable("SmartVoice: no audio link")
    return link
