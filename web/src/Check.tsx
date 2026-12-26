import { useEffect, useState } from 'react'
import type { CheckKind } from './demoSim'
import { useT } from './i18n'

// The check that follows a score in the static demo, chosen by cause (same routing as contests/vnpt-ai-hackathon/mvp). At the door: someone else → a
// question the owner chose. At the vault: low risk → OTP, someone else → face, the owner under pressure → an assistant asks. Scripted: no camera, no VNPT call.
type L = { en: string; vi: string }

// Same order as the MVP's face_check(): a live person, nothing covering the face, then compared with the registered photo
const FACE: { ok: boolean; text: L }[] = [
  { ok: true, text: { en: 'A real face, not a photo', vi: 'Mặt người thật, không phải ảnh' } },
  { ok: true, text: { en: 'Face not covered', vi: 'Không che mặt' } },
  { ok: false, text: { en: 'Not the registered owner', vi: 'Không khớp ảnh của chủ ví' } },
]
// Questions and answers from the MVP's script.json. Two warning signs (read over the phone, never called back) end the questions.
const TALK: { me?: boolean; text: L }[] = [
  { text: { en: 'What is this transfer for?', vi: 'Bạn chuyển khoản này để làm gì?' } },
  { me: true, text: { en: 'To someone I know', vi: 'Gửi cho người quen' } },
  { text: { en: 'How did you get this account number?', vi: 'Bạn nhận được số tài khoản này bằng cách nào?' } },
  { me: true, text: { en: 'Someone read it to me on the phone', vi: 'Có người đọc qua điện thoại' } },
  { text: { en: 'Have you called that person back today, on the number you saved before?', vi: 'Hôm nay bạn đã gọi lại cho người đó bằng số bạn lưu từ trước chưa?' } },
  { me: true, text: { en: 'No', vi: 'Chưa' } },
]
// A question from the MVP's list. Bảo guesses: neither the answer nor the rhythm fits, so he meets staff. Shown growing word by word.
const QUESTION: L = { en: 'What do you like to cook at weekends?', vi: 'Món bạn hay nấu cuối tuần?' }
const GUESS: L = { en: 'fried rice with eggs', vi: 'cơm chiên trứng' }
const OTP = '482913'
type Played = Exclude<CheckKind, 'enter' | 'staff'>
const STEP_MS: Record<CheckKind, number> = { enter: 0, staff: 0, question: 650, otp: 260, face: 1100, dialogue: 1300 }
const STEPS: Record<CheckKind, number> = { enter: 0, staff: 0, question: 6, // 4 words at most, then two verdict lines
  otp: OTP.length + 2, face: FACE.length, dialogue: TALK.length }
/** how long the check plays before its result shows (the story waits for it) */
export const checkMs = (k: CheckKind) => (STEPS[k] + 1) * STEP_MS[k]

const Face = ({ failed, scanning }: { failed: boolean; scanning: boolean }) => (
  <svg className={`w-face ${failed ? 'no' : ''}`} viewBox="0 0 120 150" aria-hidden="true">
    <ellipse cx="60" cy="75" rx="54" ry="70" />
    <path d="M28 142c4-22 17-30 32-30s28 8 32 30M60 104c-16 0-25-15-25-34s9-32 25-32 25 13 25 32-9 34-25 34Z" />
    {scanning && <line x1="8" x2="112" y1="30" y2="30" />}
  </svg>
)

// Login: the app scans the face first and falls back to the PIN after three failures (the flow agreed for VNPT Money, 24/12).
const SCANS = 3, SCAN_MS = 1000
/** how long the failed scans play before the PIN pad opens */
export const LOGIN_FACE_MS = (SCANS + 1.2) * SCAN_MS
export function LoginFace() {
  const { lang } = useT()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (n >= SCANS) return
    const id = window.setTimeout(() => setN(n + 1), SCAN_MS)
    return () => window.clearTimeout(id)
  }, [n])
  return (
    <div className="w-check" role="status">
      <h3>{lang === 'en' ? 'Scan your face to log in' : 'Quét mặt để đăng nhập'}</h3>
      <Face failed={n > 0} scanning={n < SCANS} />
      <ul className="w-ticks">{Array.from({ length: n }, (_, i) => <li key={i} className="no"><b aria-hidden="true">✕</b>{lang === 'en' ? `Scan ${i + 1}: no match` : `Lần ${i + 1}: không khớp`}</li>)}</ul>
      <p className="w-sim">{n < SCANS ? (lang === 'en' ? 'Simulated, no camera' : 'Mô phỏng, không dùng camera') : (lang === 'en' ? 'Switching to the PIN…' : 'Chuyển sang nhập PIN…')}</p>
    </div>
  )
}

const TITLE: Record<Played, L> = {
  question: { en: 'Answer the question you chose', vi: 'Trả lời câu bạn đã chọn' }, otp: { en: 'Enter the OTP', vi: 'Nhập mã OTP' },
  face: { en: 'Look at the camera', vi: 'Nhìn thẳng vào camera' }, dialogue: { en: 'A few quick questions', vi: 'Hỏi nhanh vài câu' },
}
const SOURCE: Record<Played, L> = {
  question: { en: 'VNPT SmartBot asks, Innate checks answer and rhythm · simulated', vi: 'VNPT SmartBot hỏi, Innate xét đáp án và nhịp · mô phỏng' },
  otp: { en: 'The wallet’s own OTP · simulated', vi: 'OTP sẵn có của ví · mô phỏng' },
  face: { en: 'VNPT eKYC · simulated', vi: 'VNPT eKYC · mô phỏng' },
  dialogue: { en: 'VNPT SmartBot, SmartVoice · simulated', vi: 'VNPT SmartBot, SmartVoice · mô phỏng' },
}

/** Plays the check once, then calls onDone. Remount it (key) for a new one. */
export default function Check({ kind, onDone }: { kind: Played; onDone: () => void }) {
  const { lang } = useT()
  const tx = (x: L) => x[lang]
  const [n, setN] = useState(0)
  useEffect(() => {
    const id = window.setTimeout(() => (n < STEPS[kind] ? setN(n + 1) : onDone()), STEP_MS[kind])
    return () => window.clearTimeout(id)
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  const words = tx(GUESS).split(' ')
  return (
    <div className="w-check" role="status">
      <h3>{tx(TITLE[kind])}</h3>
      {kind === 'face' && <>
        <Face failed={n >= STEPS.face} scanning={n < STEPS.face} />
        <ul className="w-ticks">{FACE.slice(0, n).map((f) => <li key={f.text.en} className={f.ok ? '' : 'no'}><b aria-hidden="true">{f.ok ? '✓' : '✕'}</b>{tx(f.text)}</li>)}</ul>
      </>}
      {kind === 'dialogue' && <ol className="w-talk">{TALK.slice(0, n).map((m) => <li key={m.text.en} className={m.me ? 'me' : ''}>{tx(m.text)}</li>)}</ol>}
      {kind === 'question' && <>
        <p className="w-quote">{tx(QUESTION)}</p>
        <p className="w-copybox">{words.slice(0, n).join(' ')}<i aria-hidden="true" /></p>
        <ul className="w-ticks">
          {n > words.length && <li className="no"><b aria-hidden="true">✕</b>{tx({ en: 'Not the owner’s answer', vi: 'Không đúng đáp án của chủ ví' })}</li>}
          {n > words.length + 1 && <li className="no"><b aria-hidden="true">✕</b>{tx({ en: 'Not the owner’s rhythm', vi: 'Nhịp gõ không giống chủ ví' })}</li>}
        </ul>
      </>}
      {kind === 'otp' && <p className="w-otp mono" aria-label="OTP">{[...OTP].map((d, i) => <span key={i}>{i < n ? d : ''}</span>)}</p>}
      <p className="w-sim">{tx(SOURCE[kind])}</p>
    </div>
  )
}
