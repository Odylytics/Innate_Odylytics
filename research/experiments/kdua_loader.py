"""Load KDUA-Mobile (CC BY 4.0, DOI 10.5281/zenodo.23691798) as PIN-LIKE entries in the backend's SessionIn format.

The corpus holds sentences, not PINs. An entry here = 6 consecutive letters of the same pangram (transcribe_ua) typed without a correction, so
"the same segment typed by someone else" plays the part of "someone who knows the PIN". Limits: letter keyboard (small keys, two thumbs),
not a PIN pad; three typing conditions (sitting, standing, phone on a table), so owner entries vary more than normal use.
Data: git clone https://github.com/evtushenkoserhii/keystroke-dynamics-ua-mobile research/data/KDUA-Mobile
"""
from pathlib import Path

import pandas as pd

DATA = Path(__file__).parents[1] / "data/KDUA-Mobile/data"
N_KEYS, STEP = 6, 6


def load(n_keys: int = N_KEYS, step: int = STEP) -> list[dict]:
    """[{person, record, device, seg, sitting(=session id), session}]; record = (person, device)."""
    ses = pd.read_csv(DATA / "sessions.csv").query("task_code == 'transcribe_ua' and privacy_mode == 'KEY_ID'")
    ppl = pd.read_csv(DATA / "participants.csv").set_index("participant_id")
    ev = pd.read_csv(DATA / "key_events.csv.gz")
    ev = ev[ev.session_id.isin(set(ses.session_id))].sort_values(["session_id", "seq"])
    target = ses.stimulus.mode()[0].lower()
    segs = [target[i:i + n_keys] for i in range(0, len(target) - n_keys + 1, step)]
    by = dict(tuple(ev.groupby("session_id", sort=False)))
    out = []
    for s in ses.itertuples():
        if s.stimulus.lower() != target or s.session_id not in by:
            continue
        presses, open_ = [], {}
        for r in by[s.session_id].itertuples():
            k = (r.key_row, r.key_col, r.key_class)
            if r.action == "down":
                p = {"ch": chr(int(r.key_code)) if r.key_code == r.key_code and r.key_code > 0 else "\0", "t_down": r.t_rel_ns / 1e6, "t_up": None, "r": r}
                presses.append(p); open_[k] = p
            elif k in open_:
                p = open_.pop(k)
                if r.action == "up":
                    p["t_up"] = r.t_rel_ns / 1e6
        text = "".join(p["ch"] for p in presses)
        for j, seg in enumerate(segs):
            i = text.find(seg)
            if i < 0:
                continue
            w = presses[i:i + n_keys]
            if any(p["t_up"] is None or p["t_up"] < p["t_down"] or p["r"].offset_x != p["r"].offset_x for p in w) or w[-1]["t_up"] - w[0]["t_down"] > 6000:
                continue
            t0 = w[0]["t_down"]
            taps = [{"key": p["ch"], "t_down": p["t_down"] - t0, "t_up": p["t_up"] - t0, "x": p["r"].offset_x * p["r"].key_w, "y": p["r"].offset_y * p["r"].key_h,
                     "w": p["r"].touch_major, "h": p["r"].touch_minor, "key_cx": 0.0, "key_cy": 0.0, "key_w": p["r"].key_w, "key_h": p["r"].key_h} for p in w]
            out.append({"person": ppl.person_id[s.participant_id], "record": s.participant_id, "device": s.device_id, "seg": j, "sitting": s.session_id,
                        "session": {"user_id": s.participant_id, "pin_taps": taps, "swipes": [], "screens": []}})
    return out


if __name__ == "__main__":
    S = load()
    print(len(S), "entries", len({e["person"] for e in S}), "people", len({e["device"] for e in S}), "devices", len({e["seg"] for e in S}), "segments")
