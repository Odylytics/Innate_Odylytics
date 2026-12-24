"""Score one PIN entry with the Innate core, then route by suspected cause. Rules only: no generative model on this path."""
from dataclasses import asdict, dataclass, field

from app.scoring import features, fusion, human, human_model, owner, owner_model, replay

from . import budget

HIGH_VALUE = 5_000_000  # VND, demo setting. Below the 10 million level where a biometric check is already required
SLOW_FIRST_TOUCH_MS = 20_000  # unvalidated: a long wait before the first touch

CHECKS = {"normal": "none", "machine": "other_channel", "other_person": "face", "coached": "dialogue"}


@dataclass
class Signals:
    """Context from the bank app. None of these comes from the touch data."""
    remote_control: bool = False  # the app sees screen sharing or an accessibility service in control
    call_active: bool = False
    recipient_flagged: bool = False  # e.g. a SIMO warning about the receiving account
    first_touch_ms: float = 0


@dataclass
class Decision:
    cause: str
    check: str
    risk: float
    threshold: float
    human: float
    owner: float | None
    group: str
    high_value: bool
    coached: bool
    reasons: list[str] = field(default_factory=list)

    def dict(self): return asdict(self)


def score(raw: dict, template: dict | None, history: list[dict], new_recipient: bool) -> dict:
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
    risk, _, _ = fusion.fuse(h, o, new_recipient, 0.0)
    return {"features": f, "risk": risk, "human": h, "owner": o, "replay": copied}


def route(s: dict, amount: int, new_recipient: bool, sig: Signals, budgets: dict[str, float] = budget.DEFAULT_BUDGET) -> Decision:
    high = amount >= HIGH_VALUE
    g = budget.group(new_recipient, high)
    t = budget.lookup(new_recipient, budgets[g])
    stopped = s["risk"] > t
    why: list[str] = []
    if s["replay"]: why.append("replay")
    if sig.remote_control: why.append("remote_control")
    hard_machine = bool(why) or s["human"] < fusion.HUMAN_HOLD
    if s["human"] < 0.5 and (stopped or hard_machine): why.append("machine_rhythm")
    if s["owner"] is not None and s["owner"] < 0.5 and stopped: why.append("different_rhythm")
    # coaching: the person and the PIN are right, so only the context can tell. Unvalidated rule, to be tuned with a bank
    slow = sig.first_touch_ms >= SLOW_FIRST_TOUCH_MS
    coached = sig.recipient_flagged or (new_recipient and high and (sig.call_active or slow))
    if sig.recipient_flagged: why.append("recipient_flagged")
    if coached and sig.call_active: why.append("call_active")
    if coached and slow: why.append("slow_start")

    # Weak machine suspicion (0.3 to 0.5) goes to the face check, not to a hold: more than half of the real owners stopped by the live rule were there (E36, 3b)
    if hard_machine: cause = "machine"
    elif stopped: cause = "other_person"  # includes "stopped by the sum alone": the face check is the cheapest way to settle it
    elif coached: cause = "coached"
    else: cause = "normal"
    if stopped and not why: why.append("sum_above_budget")
    return Decision(cause, CHECKS[cause], round(s["risk"], 4), t, round(s["human"], 4), None if s["owner"] is None else round(s["owner"], 4), g, high, coached, why)


def route_signin(s: dict, remote_control: bool = False) -> tuple[str, Decision]:
    """PIN sign-in after the face scans failed: full access, look only, or stopped. No transfer yet, so only the entry counts.
    The failed scans themselves are not evidence: owners fail them too (poor light, a mask)."""
    d = route(s, 0, False, Signals(remote_control=remote_control), {**budget.DEFAULT_BUDGET, "known/ordinary": budget.SIGNIN_BUDGET})
    return {"machine": "stopped", "other_person": "view_only"}.get(d.cause, "full"), d


def after_view_only(d: Decision) -> Decision:
    """A transfer from a look-only session always meets the face check first, however well this PIN entry matches. A machine is still held."""
    if d.cause != "machine":
        d.cause, d.check = "other_person", CHECKS["other_person"]
    d.reasons.append("view_only")
    return d


REASON_VI = {
    "view_only": "Lần đăng nhập trước đó bằng PIN không giống chủ tài khoản",
    "replay": "Lần nhập PIN gần như trùng khớp một lần nhập cũ",
    "remote_control": "Ứng dụng phát hiện màn hình đang bị chia sẻ hoặc điều khiển",
    "machine_rhythm": "Nhịp chạm giống máy hơn giống người",
    "different_rhythm": "Nhịp nhập PIN khác thói quen của chủ tài khoản",
    "recipient_flagged": "Tài khoản nhận có cảnh báo",
    "call_active": "Khách đang có cuộc gọi khi chuyển tiền",
    "slow_start": "Khách dừng lâu bất thường trước khi thao tác",
    "sum_above_budget": "Tổng rủi ro vượt ngưỡng của nhóm giao dịch",
}
