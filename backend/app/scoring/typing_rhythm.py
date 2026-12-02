"""Typing rhythm on a sentence the server shows (30/11): enrol by copying 3 sentences, verify by copying a new one at a step-up.

Method of E13 (research/results/e13_length_effect.md): six statistics of the log inter-key interval, a profile from 3 enrolled
sentences, score = mean |feature - mean| / sd (scaled Manhattan). E13 on real phone typing (Aalto, English, 30 keys): EER 0.245,
FAR 0.489 at FRR 5%. So this is a weak signal: the step-up lets only one sentence decide, and a miss locks.

Calibrated by E34 (research/results/e34_typing_threshold.md, Aalto, 1000 people, these exact functions). The step-up shows ONE
sentence, so MAX_DIST 1.40 is the E34 single-try point (chosen 01/12, stricter): the owner is rejected ~10%, a PIN-knowing impostor gets through ~34%.
Enrol and verify came from one sitting, so real owners days later will miss more; English sentences only, no Vietnamese data.
SD_FLOOR barely changes the trade-off (E34 table 1), so it stays.
Pure Python (no numpy on Vercel).
"""

import math
import os
import re
import statistics
import unicodedata

ENROLL_N = 3  # sentences copied at set-up (as in E13)
MIN_KEYS = 15  # fewer key events (keyboard suggestions, paste) give no usable rhythm
SD_FLOOR = 0.15  # log-ms; stands in for E13's population prior (E34: 0.10-0.25 give the same trade-off)
MAX_DIST = float(os.environ.get("NHIP_TYPING_MAX_DIST", "1.40"))  # E34 single try: owner rejected ~10%, impostor through ~34% (Aalto backup default)


def features(events: list[dict]) -> list[float] | None:
    """Mean, sd, median, 10th and 90th percentile of the log inter-key interval, and the mean successive change. None if too few keys."""
    ts = sorted(e["t"] for e in events if e["kind"] == "key")
    if len(ts) < MIN_KEYS:
        return None
    lg = [math.log(max(b - a, 1.0)) for a, b in zip(ts, ts[1:])]
    q = statistics.quantiles(lg, n=10, method="inclusive")
    return [statistics.fmean(lg), statistics.pstdev(lg), statistics.median(lg), q[0], q[-1],
            statistics.fmean(abs(b - a) for a, b in zip(lg, lg[1:]))]


def profile(samples: list[list[float]]) -> tuple[list[float], list[float]]:
    cols = list(zip(*samples))
    return [statistics.fmean(c) for c in cols], [max(statistics.stdev(c) if len(c) > 1 else 0.0, SD_FLOOR) for c in cols]


def distance(f: list[float], mu: list[float], sd: list[float]) -> float:
    return statistics.fmean(abs(x - m) / s for x, m, s in zip(f, mu, sd))


def _plain(text: str) -> str:
    t = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    t = "".join(c for c in t if not unicodedata.combining(c))
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", t).split())


def _edits(a: str, b: str) -> int:
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def text_matches(typed: str, phrase: str) -> bool:
    """Same sentence once tone marks, case and punctuation are ignored, allowing a few typos (max(2, 10% of the length))."""
    a, b = _plain(typed), _plain(phrase)
    return _edits(a, b) <= max(2, len(b) // 10)
