// Static wallet demo (#/demo): no API calls, nothing stored. Enrollment counts locally and each case gets a fixed,
// illustrative decision. The real scoring runs on the phone app (#/try) against the API.
import type { Score, UserStatus } from './api'

export type SimWho = 'ownerLogin' | 'owner' | 'friendLogin' | 'friend' | 'bot' | 'coached'
/**
 * What happens next (as in contests/vnpt-ai-hackathon/mvp). The door, at sign-in: `enter` (in, the score goes with the session), `question` (answer
 * one the owner chose; a sentence to copy is the fall-back, not shown here). The vault, at a transfer, where no PIN is asked: `otp`, `face` (eKYC), `dialogue` (the assistant asks), `staff` (held at once).
 */
export type CheckKind = 'enter' | 'question' | 'otp' | 'face' | 'dialogue' | 'staff'
/** pin: this session has a PIN score from the door. Someone who signed in with their face has none, so only the context speaks at the vault. */
export type DemoScore = Omit<Score, 'explanation_vi'> & { check: CheckKind; pin: boolean; why: { en: string; vi: string } }
/** PIN entries to set the rhythm, as in the phone app */
export const DEMO_ENROLL = 5
const ENROLL = DEMO_ENROLL

export function simEnroll(st: UserStatus): UserStatus {
  const n = Math.min(st.enrolled_sessions + 1, ENROLL)
  return { ...st, enrolled_sessions: n, template_ready: n >= ENROLL }
}

const CASES: Record<SimWho, Omit<DemoScore, 'session_id'>> = {
  // the door
  ownerLogin: { human_score: 0.93, owner_match: 0.86, risk: 'low', risk_score: 0.12, action: 'allow', check: 'enter', pin: true, reasons: [],
    why: { en: 'The PIN is right and the touch rhythm matches the owner. She is in, and the score goes with the session.', vi: 'PIN đúng và nhịp chạm giống chủ ví. Vào ví, điểm đi theo phiên.' } },
  friendLogin: { human_score: 0.88, owner_match: 0.18, risk: 'medium', risk_score: 0.41, action: 'step_up', check: 'question', pin: true, reasons: ['pin_rhythm_slower_35pct', 'tap_offset_down'],
    why: { en: 'The PIN is right, but the rhythm is not the owner’s. Suspected: someone else. Ask a question the owner chose, and check both the answer and the typing rhythm.',
      vi: 'PIN đúng nhưng nhịp không giống chủ ví. Nghi là người khác: hỏi một câu chủ ví đã tự chọn, xét cả đáp án lẫn nhịp gõ.' } },
  // the vault
  owner: { human_score: 0.93, owner_match: 0.86, risk: 'low', risk_score: 0.12, action: 'allow', check: 'otp', pin: true, reasons: [],
    why: { en: 'A clean sign-in, a known recipient, a usual amount. The wallet’s own OTP is enough.', vi: 'Đăng nhập ổn, người nhận quen, số tiền thường ngày. Chỉ cần mã OTP như ví đang làm.' } },
  friend: { human_score: 0.88, owner_match: 0.18, risk: 'medium', risk_score: 0.47, action: 'step_up', check: 'face', pin: true, reasons: ['once_suspected'],
    why: { en: 'This session was suspected at the door, and the money goes to a new recipient. Suspected: someone else. Check the face.',
      vi: 'Phiên này từng bị nghi ở cửa, và tiền đi tới người nhận mới. Nghi là người khác: kiểm tra khuôn mặt.' } },
  // signed in with her face, so there is no PIN score: only what the wallet app reports can raise these two
  bot: { human_score: 0, owner_match: null, risk: 'high', risk_score: 0.91, action: 'hold', check: 'staff', pin: false, reasons: ['remote_control', 'text_set_without_keys'],
    why: { en: 'The wallet app reports that the phone is being controlled remotely, and the account number was filled without the keyboard. Hold, and let staff reach the owner another way.',
      vi: 'Ứng dụng ví báo máy đang bị điều khiển từ xa, số tài khoản được điền thẳng không qua bàn phím. Tạm giữ, nhân viên liên hệ chủ ví qua kênh khác.' } },
  coached: { human_score: 0, owner_match: null, risk: 'medium', risk_score: 0.44, action: 'step_up', check: 'dialogue', pin: false, reasons: ['amount_unusual', 'call_active'],
    why: { en: 'It really is the owner, so touch would see nothing wrong. The context does: a new recipient, a large amount, a phone call in progress. Suspected: she is being told what to do. Ask a few questions.',
      vi: 'Đúng là chủ ví, nên cách chạm không cho thấy gì lạ. Hoàn cảnh thì có: người nhận mới, số tiền lớn, đang có cuộc gọi. Nghi chủ ví bị dẫn dắt: hỏi vài câu.' } },
}

export function simScore(who: SimWho, recipientIsNew: boolean): DemoScore {
  const c = CASES[who]
  return { ...c, session_id: `sim_${Math.random().toString(36).slice(2, 10)}`, reasons: [...c.reasons, ...(recipientIsNew ? ['new_recipient'] : [])] }
}
