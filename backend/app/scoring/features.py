import math
from statistics import fmean, pstdev

from . import challenge, vi_ime


def _swipe_stats(points: list[dict]) -> tuple[float, float, float, float, float]:
    """(time, path length, straightness, mean velocity, peak velocity)."""
    seg = [
        (math.hypot(b["x"] - a["x"], b["y"] - a["y"]), b["t"] - a["t"])
        for a, b in zip(points, points[1:])
    ]
    path = sum(d for d, _ in seg)
    dur = points[-1]["t"] - points[0]["t"]
    chord = math.hypot(points[-1]["x"] - points[0]["x"], points[-1]["y"] - points[0]["y"])
    straight = chord / path if path > 0 else 1.0
    v_mean = path / dur if dur > 0 else 0.0
    v_peak = max((d / dt for d, dt in seg if dt > 0), default=0.0)
    return dur, path, straight, v_mean, v_peak


def _speed_cv(points: list[dict]) -> float | None:
    """Variation (standard deviation / mean) of velocity between the points of a stroke; None if < 2 segments."""
    sp = [math.hypot(b["x"] - a["x"], b["y"] - a["y"]) / (b["t"] - a["t"]) for a, b in zip(points, points[1:]) if b["t"] > a["t"]]
    return pstdev(sp) / fmean(sp) if len(sp) >= 2 and fmean(sp) > 0 else None


ROBOTIC_SPEED_CV = 0.3  # E19: 0/20,896 real-person strokes (Touchalytics) below this threshold; bots swiping evenly/with ±30% timing noise are all below


def _key_gaps(events: list[dict]) -> list[float]:
    ts = sorted(e["t"] for e in events if e["kind"] == "key")
    return [b - a for a, b in zip(ts, ts[1:])]


def extract(raw: dict) -> dict[str, float]:
    """Raw session (SessionIn.model_dump()) -> features. Time in ms, tap position normalized by key size."""
    f: dict[str, float] = {}

    taps = sorted(raw.get("pin_taps", []), key=lambda t: t["t_down"])
    for i, t in enumerate(taps):
        f[f"pin_hold_{i}"] = t["t_up"] - t["t_down"]
        f[f"pin_dx_{i}"] = (t["x"] - t["key_cx"]) / t["key_w"]
        f[f"pin_dy_{i}"] = (t["y"] - t["key_cy"]) / t["key_h"]
    for i in range(len(taps) - 1):
        f[f"pin_flight_{i}"] = taps[i + 1]["t_down"] - taps[i]["t_up"]
    if taps:
        f["pin_total"] = taps[-1]["t_up"] - taps[0]["t_down"]
        f["tap_w_mean"] = fmean(t["w"] for t in taps)
        f["tap_h_mean"] = fmean(t["h"] for t in taps)
        f["tap_w_std"] = pstdev([t["w"] for t in taps])

    stats = [_swipe_stats(s["points"]) for s in raw.get("swipes", [])]
    if stats:
        f["swipe_count"] = len(stats)
        for j, name in enumerate(["dur", "len", "straight", "v_mean", "v_peak"]):
            f[f"swipe_{name}_mean"] = fmean(s[j] for s in stats)
        f["swipe_straight_max"] = max(s[2] for s in stats)
        cvs = [c for c in (_speed_cv(s["points"]) for s in raw["swipes"]) if c is not None]
        if cvs:
            f["swipe_robotic"] = sum(c < ROBOTIC_SPEED_CV for c in cvs) / len(cvs)  # fraction of strokes with abnormally uniform velocity

    waits = [s["t_first_touch"] - s["t_enter"] for s in raw.get("screens", []) if s.get("t_first_touch") is not None]
    if waits:
        f["screen_first_touch_mean"] = fmean(waits)

    # summary of how text enters the field (not a habit, so owner.py drops it from the identification features)
    chars = {k: sum(e["n"] for fl in raw.get("fields", []) for e in fl["events"] if e["kind"] == k) for k in ("key", "paste", "set_text")}
    if sum(chars.values()):
        f["fld_set_text_frac"] = chars["set_text"] / sum(chars.values())
    amount = [fl for fl in raw.get("fields", []) if fl["name"] == "amount"]
    if amount:
        f["fld_amount_set_text"] = float(any(e["kind"] == "set_text" for fl in amount for e in fl["events"]))

    chal = [fl for fl in raw.get("fields", []) if fl["name"] == "challenge"]
    if chal:  # a random challenge phrase cannot be pasted/preset by a real person; a stronger signal than the other fields
        f["fld_challenge_set_text"] = float(any(e["kind"] == "set_text" for fl in chal for e in fl["events"]))
        expected = max((fl.get("expected_len") or 0) for fl in chal)
        pasted = sum(e["n"] for fl in chal for e in fl["events"] if e["kind"] == "paste")
        f["fld_challenge_paste"] = float(expected > 0 and pasted >= 0.5 * expected)

    for fl in chal:
        if not fl.get("token"):
            continue
        phrase = challenge.verify(fl["token"])
        if not phrase or fl.get("token_status", "ok") != "ok":
            f["fld_challenge_token_bad"] = 1.0  # forged signature, expired or reused: a sign of replaying a recorded session
        elif phrase in challenge.PHRASES:  # an English sentence has no tone marks to type
            f.update(vi_ime.style_features(fl["events"], phrase))

    for fld in raw.get("fields", []):
        gaps = _key_gaps(fld["events"])
        if len(gaps) >= 3:  # typing rhythm within the field; needs >= 3 intervals to be stable
            f[f"fld_{fld['name']}_gap_mean"] = fmean(gaps)
            f[f"fld_{fld['name']}_gap_std"] = pstdev(gaps)

    return f
