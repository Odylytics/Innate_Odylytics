// Static wallet demo (#/demo): no API calls, nothing stored. Enrollment counts locally and each case gets a fixed,
// illustrative decision. The real scoring runs on the phone app (#/try) against the API.
import type { Score, UserStatus } from './api'

export type SimWho = 'you' | 'owner' | 'friendLogin' | 'friend' | 'bot' | 'coached'
/** What happens next, chosen by the suspected cause (as in vnpt-ai-hackathon/mvp): nothing, logged in to look only, face check, the assistant's questions, bank staff */
export type CheckKind = 'none' | 'viewOnly' | 'face' | 'dialogue' | 'staff'
export type DemoScore = Omit<Score, 'explanation_vi'> & { check: CheckKind; why: { en: string; vi: string } }
/** PIN entries to set the rhythm, as in the phone app */
export const DEMO_ENROLL = 5
const ENROLL = DEMO_ENROLL

export function simEnroll(st: UserStatus): UserStatus {
  const n = Math.min(st.enrolled_sessions + 1, ENROLL)
  return { ...st, enrolled_sessions: n, template_ready: n >= ENROLL }
}

const OWNER_OK: Omit<DemoScore, 'session_id'> = { human_score: 0.93, owner_match: 0.86, risk: 'low', risk_score: 0.12, action: 'allow', check: 'none', reasons: [],
  why: { en: 'The touch rhythm matches the owner. The transfer goes through.', vi: 'Nhịp chạm giống chủ tài khoản. Cho phép chuyển tiền.' } }
const CASES: Record<SimWho, Omit<DemoScore, 'session_id'>> = {
  you: OWNER_OK,
  owner: OWNER_OK,
  // login with the PIN after the face scan failed: a stranger may look, not pay
  friendLogin: { human_score: 0.88, owner_match: 0.18, risk: 'medium', risk_score: 0.41, action: 'step_up', check: 'viewOnly', reasons: ['pin_rhythm_slower_35pct', 'tap_offset_down'],
    why: { en: 'The PIN is right, but the face scan failed and the PIN rhythm is not the owner’s. Suspected: someone else. Let them in to look only; any transfer needs a face check first.',
      vi: 'PIN đúng, nhưng quét mặt không được và nhịp PIN không giống chủ tài khoản. Nghi là người khác: chỉ cho xem ví, muốn chuyển tiền phải kiểm tra khuôn mặt trước.' } },
  friend: { human_score: 0.88, owner_match: 0.18, risk: 'medium', risk_score: 0.47, action: 'step_up', check: 'face', reasons: ['pin_rhythm_slower_35pct', 'tap_offset_down'],
    why: { en: 'A real person, but the PIN rhythm is 35% slower and the taps land lower than the owner’s. Suspected: someone else. Check the face.',
      vi: 'Người thật nhưng nhịp PIN chậm hơn 35% và chạm lệch xuống so với chủ tài khoản. Nghi là người khác: kiểm tra khuôn mặt.' } },
  bot: { human_score: 0.06, owner_match: 0.31, risk: 'high', risk_score: 0.91, action: 'hold', check: 'staff', reasons: ['timing_too_regular', 'tap_exact_center', 'text_set_without_keys'],
    why: { en: 'Machine-even rhythm, taps on the exact key centres, and the account number was filled without the keyboard. Suspected: a machine. Hold, and let staff reach the owner another way.',
      vi: 'Nhịp gõ đều bất thường, chạm đúng tâm phím và số tài khoản được điền thẳng không qua bàn phím. Nghi là máy: tạm giữ, nhân viên liên hệ chủ ví qua kênh khác.' } },
  // the rhythm is really the owner's, so the score stays low: only the bank app's context can raise this one
  coached: { human_score: 0.93, owner_match: 0.86, risk: 'low', risk_score: 0.3, action: 'step_up', check: 'dialogue', reasons: ['amount_unusual', 'call_active'],
    why: { en: 'The rhythm is the owner’s, so the rhythm alone sees nothing wrong. The bank app adds the context: a new recipient, a large amount, and a phone call in progress. Suspected: the owner is being told what to do. Ask a few questions.',
      vi: 'Nhịp đúng là của chủ ví, nên chỉ nhìn nhịp thì không thấy gì lạ. Ứng dụng ngân hàng cho thêm ngữ cảnh: người nhận mới, số tiền lớn, đang có cuộc gọi. Nghi chủ ví bị dẫn dắt: hỏi vài câu.' } },
}

export function simScore(who: SimWho, recipientIsNew: boolean): DemoScore {
  const c = CASES[who]
  return { ...c, session_id: `sim_${Math.random().toString(36).slice(2, 10)}`, reasons: [...c.reasons, ...(recipientIsNew && c.check !== 'none' ? ['new_recipient'] : [])] }
}
