"""Score the PIN entry at the door with the Innate core, carry it to the vault, route by suspected cause. Rules only: no generative model on this path.
Flow: docs/product/flow.md."""
from dataclasses import asdict, dataclass, field

from app.scoring import features, fusion, human, human_model, owner, owner_model, replay

from . import budget

HIGH_VALUE = 5_000_000  # VND, demo setting. Below the 10 million level where a biometric check is already required
SLOW_PAUSE_MS = 20_000  # unvalidated: a long wait on the last screen before confirming

CHECKS = {"normal": "otp", "machine": "other_channel", "other_person": "face", "coached": "dialogue"}


@dataclass
class Signals:
    """Context from the bank app. None of these comes from the touch data."""
    remote_control: bool = False  # the app sees screen sharing or an accessibility service in control
    call_active: bool = False
    recipient_flagged: bool = False  # e.g. a SIMO warning about the receiving account
    pause_ms: float = 0


@dataclass
class Decision:
    cause: str
    check: str
    risk: float | None
    threshold: float
    human: float | None
    owner: float | None
    group: str
    high_value: bool
    coached: bool
    reasons: list[str] = field(default_factory=list)

    def dict(self): return asdict(self)


def score(raw: dict, template: dict | None, history: list[dict]) -> dict:
    """Same chain as POST /score in the backend."""
    f = features.extract(raw)
    h, why = human.score(f)
    p = human_model.predict(raw)
    if p is not None:
        h = p if why == ["insufficient_data"] else min(h, p)
    copied = replay.is_replay(f, history[-50:])
    if copied:
        h = min(h, 0.1)
    o, z = owner.score(f, template) if template else (None, {})
    if o:
        learned = owner_model.predict(z)
        o = o if learned is None else learned
    risk, _, _ = fusion.fuse(h, o, False, 0.0)
    return {"features": f, "risk": risk, "human": h, "owner": o, "replay": copied}


def _entry(s: dict, stopped: bool, remote_control: bool) -> tuple[bool, list[str]]:
    """What one PIN entry says: (clearly a machine, reasons)."""
    why = [w for w, on in (("replay", s["replay"]), ("remote_control", remote_control)) if on]
    machine = bool(why) or s["human"] < fusion.HUMAN_HOLD
    if s["human"] < 0.5 and (stopped or machine): why.append("machine_rhythm")
    if s["owner"] is not None and s["owner"] < 0.5 and stopped: why.append("different_rhythm")
    if stopped and not why: why.append("sum_above_budget")
    return machine, why


def _round(x: float | None) -> float | None: return None if x is None else round(x, 4)


def door(s: dict, remote_control: bool = False) -> Decision:
    """The PIN after three failed face scans. The failed scans are not evidence: owners fail them too (poor light, a mask).
    Weak machine suspicion (human 0.3 to 0.5) counts as "someone else": over half of the real owners stopped by the live rule were there (E36, 3b)."""
    t = budget.lookup(False, budget.DOOR_BUDGET)
    stopped = s["risk"] > t
    machine, why = _entry(s, stopped, remote_control)
    cause = "machine" if machine else "other_person" if stopped else "normal"
    return Decision(cause, {"machine": "other_channel", "other_person": "question"}.get(cause, "none"), _round(s["risk"]), t, _round(s["human"]), _round(s["owner"]),
                    "door", False, False, why)


def vault(at_door: dict | None, suspect: bool, amount: int, new_recipient: bool, sig: Signals) -> Decision:
    """A transfer. No PIN is asked: the door's score (None after a face sign-in) meets the context sent by the app."""
    high = amount >= HIGH_VALUE
    t = budget.lookup(True, budget.VAULT_BUDGET)
    # The risk of the entry with "new recipient" added, as in E36. Sessions let in at the door passed the 15% cut, so only the stricter one can still stop them
    risk = None if at_door is None else at_door["risk"] + fusion.WEIGHTS["new_recipient"] * new_recipient
    why = []
    if suspect and (new_recipient or high): why.append("once_suspected")
    if risk is not None and new_recipient and high and risk > t: why.append("door_score")
    other = bool(why)
    # coaching: the person is right, so only the context can tell. Unvalidated rule, to be tuned with a bank
    slow = sig.pause_ms >= SLOW_PAUSE_MS
    coached = sig.recipient_flagged or (new_recipient and high and (sig.call_active or slow))
    if sig.recipient_flagged: why.append("recipient_flagged")
    if coached and sig.call_active: why.append("call_active")
    if coached and slow: why.append("slow_start")
    if sig.remote_control: why.insert(0, "remote_control")
    cause = "machine" if sig.remote_control else "other_person" if other else "coached" if coached else "normal"
    return Decision(cause, CHECKS[cause], _round(risk), t, at_door and at_door["human"], at_door and at_door["owner"], budget.group(new_recipient, high), high, coached, why)


REASON_VI = {
    "once_suspected": "Lần nhập PIN khi đăng nhập từng không giống chủ tài khoản",
    "door_score": "Nhịp nhập PIN khi đăng nhập chưa đủ giống chủ cho một khoản lớn tới người mới",
    "replay": "Lần nhập PIN gần như trùng khớp một lần nhập cũ",
    "remote_control": "Ứng dụng phát hiện màn hình đang bị chia sẻ hoặc điều khiển",
    "machine_rhythm": "Nhịp chạm giống máy hơn giống người",
    "different_rhythm": "Nhịp nhập PIN khác thói quen của chủ tài khoản",
    "recipient_flagged": "Tài khoản nhận có cảnh báo",
    "call_active": "Khách đang có cuộc gọi khi chuyển tiền",
    "slow_start": "Khách dừng lâu bất thường trước khi xác nhận",
    "sum_above_budget": "Tổng rủi ro của lần nhập PIN vượt ngưỡng",
}
