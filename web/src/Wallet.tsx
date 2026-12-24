import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import type { Tap } from './api'
import { Recorder } from './capture'
import Check, { LOGIN_FACE_MS, LoginFace } from './Check'
import { DEMO_ENROLL, type CheckKind, type DemoScore } from './demoSim'
import { useT } from './i18n'
import type { Layout } from './synth'

// The demo wallet: a fictional e-wallet with the Innate SDK inside. Flow (docs/plan/bon-cong-pipeline.md §7.4):
// the owner is logged in by face, so a replayed transfer goes account → PIN → Innate scores → result. A replayed login (ghost.login)
// plays failed face scans → PIN → Innate scores. Typing it yourself (viewOnly off) still unlocks with the PIN first.
// In enroll mode it only shows the PIN pad. A "ghost" script replays synthetic taps on the real keys (story, attacker cases).
// viewOnly (the guided story): the wallet only plays the story; the visitor's taps are ignored, so they never mix with Hà's.
export const DEMO_PIN = '159357'
const CLEAR = 'C' // clears every digit typed so far (shown as Xoá / Delete), like the Try it (#/try) keypad
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', CLEAR, '0', '⌫']
type L = { en: string; vi: string }

export const CONTACTS = [
  { id: 'me', name: { en: 'Mum', vi: 'Mẹ' }, acct: '0901 234 567', known: true },
  { id: 'tuan', name: { en: 'Tuấn (landlord)', vi: 'Anh Tuấn (chủ nhà)' }, acct: '0912 888 120', known: true },
  { id: 'new', name: { en: 'Bank account', vi: 'Tài khoản ngân hàng' }, acct: '', known: false },
]
// Account number lengths as published by each bank (see Innate_Odylytics docs/research/transfer-flow.md §5.1)
export const BANKS = [
  { id: 'vcb', name: 'Vietcombank', len: 13 }, { id: 'bidv', name: 'BIDV', len: 14 }, { id: 'ctg', name: 'VietinBank', len: 12 },
  { id: 'agr', name: 'Agribank', len: 13 }, { id: 'tcb', name: 'Techcombank', len: 14 }, { id: 'mb', name: 'MB', len: 13 },
]
// Fictional name shown after the account "lookup" (a real wallet asks Napas)
const LOOKUP = ['NGUYEN VAN AN', 'TRAN THI BICH', 'LE HOANG NAM', 'PHAM MINH KHOA', 'DO THU TRANG']
const lookup = (acct: string) => LOOKUP[[...acct].reduce((a, c) => a + Number(c), 0) % LOOKUP.length]
export interface Account { bank: string; acct: string; typing?: number[] } // typing: ms per digit when a ghost types it
export const AMOUNTS = [200_000, 500_000, 2_000_000, 20_000_000]
export interface PayCtx { recipient: string; recipient_is_new: boolean; amount: number }
export type Ghost = { id: number; taps: Tap[]; label: L; login?: boolean; pay?: { recipient: string; amount: number; account?: Account } }

// The end of each path. The money never leaves while a check is open.
const RESULT: Record<CheckKind, { title: L; text: L }> = {
  none: { title: { en: 'Sent', vi: 'Đã chuyển' }, text: { en: '', vi: '' } },
  viewOnly: { title: { en: 'Logged in, view only', vi: 'Đã vào ví, chỉ xem' }, text: { en: 'The PIN is right, but this does not look like the owner. A transfer needs a face check first.', vi: 'PIN đúng, nhưng có vẻ không phải chủ ví. Muốn chuyển tiền phải kiểm tra khuôn mặt trước.' } },
  face: { title: { en: 'Face does not match', vi: 'Khuôn mặt không khớp' }, text: { en: 'The transfer is held and bank staff review it. The money is still in the owner’s account.', vi: 'Lệnh được giữ lại để nhân viên xem. Tiền vẫn ở trong tài khoản của chủ ví.' } },
  dialogue: { title: { en: 'Held to give you time', vi: 'Tạm giữ để bạn có thêm thời gian' }, text: { en: 'If you are on a call, hang up. The bank will call you from its official number. Your money is still in your account.', vi: 'Nếu đang nghe điện thoại, bạn hãy cúp máy. Ngân hàng sẽ gọi cho bạn từ số tổng đài chính thức. Tiền vẫn ở trong tài khoản của bạn.' } },
  staff: { title: { en: 'Transfer on hold', vi: 'Lệnh đang được tạm giữ' }, text: { en: 'Bank staff will contact the owner another way. The money is still in the account.', vi: 'Nhân viên sẽ liên hệ chủ ví qua kênh khác. Tiền vẫn ở trong tài khoản.' } },
}

type Screen = 'home' | 'face' | 'transfer' | 'account' | 'pin' | 'wait' | 'result'

export default function Wallet({ mode, enrollStep, busy, outcome, ghost, onLayout, onPin, onDone, viewOnly = false, scene }: {
  viewOnly?: boolean
  scene?: number // story step: each new step starts the wallet on its home screen (pay) or the set-up PIN pad (enroll)
  mode: 'enroll' | 'pay'
  enrollStep: number
  busy: boolean
  outcome: DemoScore | null
  ghost: Ghost | null
  onLayout: (l: Layout) => void
  onPin: (rec: Recorder, ctx: PayCtx) => void
  onDone: () => void
}) {
  const { t, lang, money } = useT()
  const tx = (x: L) => x[lang]
  const [screen, setScreen] = useState<Screen>(mode === 'enroll' ? 'pin' : 'home')
  const [digits, setDigits] = useState('')
  const [shake, setShake] = useState(false)
  const [pressed, setPressed] = useState<string | null>(null)
  const [recipient, setRecipient] = useState(CONTACTS[0].id)
  const [amount, setAmount] = useState(AMOUNTS[1])
  const [note, setNote] = useState<L | null>(null)
  const [bank, setBank] = useState<string | null>(null)
  const [acct, setAcct] = useState('')
  const [checked, setChecked] = useState<string | null>(null) // the session whose extra check has finished playing
  const rec = useRef(new Recorder())
  const keyEls = useRef<Record<string, HTMLButtonElement | null>>({})
  const ctx = (): PayCtx => {
    const c = CONTACTS.find((x) => x.id === recipient)!
    return { recipient: c.known ? c.name[lang] : acctReady ? lookup(acct) : c.name[lang], recipient_is_new: !c.known, amount }
  }

  // a fresh recording for every attempt
  // pay mode keeps the unlock PIN's recording until the transfer is confirmed, so one session carries PIN + transfer taps
  const toTransfer = () => { if (viewOnly) return; rec.current.screen('transfer'); setNote(null); setBank(null); setAcct(''); setScreen('transfer') }
  // after a result: back to the (still unlocked) home screen, with a fresh recording for the next transfer
  const toHome = () => { rec.current = new Recorder(); rec.current.screen('home'); setDigits(''); setNote(null); setBank(null); setAcct(''); setScreen('home') }
  const begin = (s: Screen) => { rec.current = new Recorder(); rec.current.screen(s); setDigits(''); setNote(null); setBank(null); setAcct(''); setScreen(s) }
  const bankLen = BANKS.find((b) => b.id === bank)?.len ?? 14
  const acctReady = !!bank && acct.length === bankLen
  // account digits: the SDK records when each key was pressed and deletions, never the digits (account numbers are personal data)
  const acctPress = (k: string) => {
    if (busy || ghost || viewOnly) return
    if (k === '⌫') { if (acct) { setAcct(acct.slice(0, -1)); rec.current.field('recipient', 'delete') } return }
    if (k === CLEAR) { if (acct) { setAcct(''); rec.current.field('recipient', 'delete') } return }
    if (!k || acct.length >= bankLen) return
    setAcct(acct + k); rec.current.field('recipient', 'key')
  }
  // view-only + already set up: nobody types the unlock PIN, so open on the home screen (the story does the same on its steps)
  useEffect(() => { begin(viewOnly && mode === 'pay' ? 'home' : 'pin') }, [mode, enrollStep]) // eslint-disable-line react-hooks/exhaustive-deps
  const screenRef = useRef(screen)
  screenRef.current = screen
  // pay mode: a result shows the result screen; "Back to home" (clearing it) goes to the home screen, as its label says
  useEffect(() => {
    if (mode !== 'pay') return
    if (outcome) setScreen('result')
    else if (screenRef.current === 'result') toHome()
  }, [outcome, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  // story: a new step (or the set-up state it brings) resets the screen; declared after the effects above so it wins
  useEffect(() => {
    if (scene == null) return
    if (mode === 'pay') toHome(); else begin('pin')
  }, [scene, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  // while the API works the screen turns into a spinner (enroll: after the PIN; pay: after the transfer confirm)
  useEffect(() => {
    if (busy) { setScreen((s) => (s === 'pin' || s === 'transfer' ? 'wait' : s)); return }
    if (screenRef.current !== 'wait') return
    if (mode === 'pay' && outcome) setScreen('result')
    else begin('pin') // enrolment attempt done, or no result (error): start over
  }, [busy]) // eslint-disable-line react-hooks/exhaustive-deps

  // the real key centres on screen, for synthetic sessions
  useLayoutEffect(() => {
    if (screen !== 'pin') return
    const measure = () => {
      const l: Layout = {}
      for (const k of KEYS) {
        const el = keyEls.current[k]
        if (!k || k === '⌫' || k === CLEAR || !el) continue
        const r = el.getBoundingClientRect()
        l[k] = { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }
      }
      onLayout(l)
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, { passive: true })
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure) }
  }, [screen, onLayout])

  // ghost playback: play the failed face scans (login) or fill the account (transfer), light the PIN keys at the synthetic times, then wait for the score
  useEffect(() => {
    if (!ghost) return
    if (ghost.pay) { setRecipient(ghost.pay.recipient); setAmount(ghost.pay.amount) }
    setDigits(''); setNote(null); setScreen(ghost.login ? 'face' : ghost.pay?.account ? 'account' : 'pin')
    const timers: number[] = []
    const a = ghost.pay?.account
    const t0 = ghost.taps[0]?.t_down ?? 0
    let lead = 0 // the same lead time Demo.replay waits for
    if (ghost.login) lead = LOGIN_FACE_MS
    if (a) {
      setBank(a.bank); setAcct('')
      if (!a.typing) { timers.push(window.setTimeout(() => setAcct(a.acct), 700)); lead = 1900 }
      else {
        let t = 500
        a.typing.forEach((dt, i) => { t += dt; timers.push(window.setTimeout(() => setAcct(a.acct.slice(0, i + 1)), t)) })
        lead = t + 900
      }
    }
    if (lead) timers.push(window.setTimeout(() => setScreen('pin'), lead))
    let end = lead
    ghost.taps.forEach((tp) => {
      timers.push(window.setTimeout(() => setPressed(tp.key), lead + tp.t_down - t0 + 250))
      end = lead + tp.t_up - t0 + 250
      timers.push(window.setTimeout(() => { setPressed(null); setDigits((d) => (d + tp.key).slice(0, DEMO_PIN.length)) }, end))
    })
    timers.push(window.setTimeout(() => setScreen('wait'), end))
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [ghost])

  // keyboard presses carry no touch position or timing; say so on the first one instead of after a whole PIN
  const KEYBOARD_NOTE: L = { en: 'Tap the keys with a finger or mouse; the keyboard leaves no rhythm to measure.', vi: 'Hãy bấm phím bằng ngón tay hoặc chuột; bàn phím không để lại nhịp để đo.' }
  const keyboardPress = () => { setDigits(''); rec.current.clearTaps(); setNote(KEYBOARD_NOTE) }

  const press = (k: string) => {
    if (busy || ghost || viewOnly) return
    if (k === '⌫') { // delete one digit, and its tap, so the recorded rhythm still matches the digits
      if (!digits) return
      setDigits(digits.slice(0, -1)); rec.current.popTap(); setNote(null); return
    }
    if (k === CLEAR) { // delete every digit and its tap; not a tap itself
      if (!digits) return
      setDigits(''); rec.current.clearTaps(); setNote(null); return
    }
    if (!k) return
    const next = digits + k
    // a click with no pointer tap behind it came from the keyboard (Tab + Enter/Space)
    if (rec.current.taps.length < next.length) { keyboardPress(); return }
    setNote(null)
    setDigits(next)
    if (next.length < DEMO_PIN.length) return
    if (next !== DEMO_PIN) {
      setShake(true); window.setTimeout(() => { setShake(false); setDigits(''); rec.current.clearTaps() }, 450)
      setNote({ en: `Wrong PIN. The demo PIN is ${DEMO_PIN}.`, vi: `Sai PIN. PIN demo là ${DEMO_PIN}.` })
      return
    }
    window.setTimeout(() => {
      if (mode === 'enroll') onPin(rec.current, ctx())
      else { setDigits(''); rec.current.screen('home'); setScreen('home') } // unlock: recorded now, scored at the transfer
    }, 0)
  }

  useEffect(() => {
    if (screen !== 'pin' || ghost || viewOnly) return
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key) && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) keyboardPress()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [screen, ghost, viewOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  const keyDown = (e: RPointerEvent<HTMLButtonElement>, k: string) => {
    if (busy || ghost || viewOnly || !k || k === '⌫' || k === CLEAR) return
    rec.current.keyDown(e.nativeEvent, k, e.currentTarget)
    setPressed(k)
  }
  const keyUp = (e: RPointerEvent<HTMLButtonElement>) => { rec.current.keyUp(e.nativeEvent); setPressed(null) }

  const swipe = {
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); rec.current.swipeStart(e.nativeEvent) },
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => rec.current.swipeMove(e.nativeEvent),
    // a swipe up confirms; so does a plain tap or click (a mouse cannot swipe, and the bar used to ignore clicks)
    onPointerUp: () => { const dy = rec.current.swipeEnd(); if (dy < -60 || Math.abs(dy) < 8) confirm() },
  }
  const needAcct = recipient === 'new' && !acctReady
  // confirming the transfer is where Innate scores the session (PIN recorded at unlock + this transfer)
  const confirm = () => {
    if (viewOnly || busy || ghost) return
    if (needAcct) { rec.current.screen('account'); setScreen('account'); return }
    onPin(rec.current, ctx())
  }

  const keyName = (k: string) => (k === '⌫' ? (lang === 'en' ? 'Delete one digit' : 'Xoá một số') : k === CLEAR ? (lang === 'en' ? 'Delete all' : 'Xoá hết') : k)
  const keyFace = (k: string) => (k === CLEAR ? <small>{lang === 'en' ? 'Delete' : 'Xoá'}</small> : k)
  const c = CONTACTS.find((x) => x.id === recipient)!
  const toName = c.known ? tx(c.name) : acctReady ? lookup(acct) : tx(c.name)
  const check = outcome?.check
  // a check that ends in a hold: the demo's impostor and the pressured owner both stop here
  const act = check === 'none' ? 'allow' : check === 'viewOnly' ? 'step_up' : 'hold'

  return (
    <div className={`wallet ${viewOnly ? 'is-view' : ''}`} aria-label={lang === 'en' ? 'Demo wallet' : 'Ví demo'}>
      <div className="wallet-notch" aria-hidden="true" />
      <div className="wallet-screen">
        <div className="wallet-status"><span>9:41</span><span className="mono">Innate SDK</span></div>

        {screen === 'home' && (
          <div className="w-home">
            <span className="w-hello">{lang === 'en' ? 'Hi, Hà' : 'Chào Hà'}</span>
            <div className="w-balance"><span>{lang === 'en' ? 'Balance' : 'Số dư'}</span><b>{money(12_450_000)}</b></div>
            <div className="w-actions">
              <button className="w-act primary" onClick={toTransfer} disabled={viewOnly}>{lang === 'en' ? 'Transfer' : 'Chuyển tiền'}</button>
              <button className="w-act" disabled>{lang === 'en' ? 'Top up' : 'Nạp tiền'}</button>
              <button className="w-act" disabled>{lang === 'en' ? 'Bills' : 'Hóa đơn'}</button>
            </div>
            <p className="w-foot">{lang === 'en' ? 'Fictional wallet for the Innate demo' : 'Ví giả tưởng cho demo Innate'}</p>
          </div>
        )}

        {screen === 'transfer' && (
          <div className="w-transfer">
            <h3>{lang === 'en' ? 'Send money' : 'Chuyển tiền'}</h3>
            <fieldset><legend>{lang === 'en' ? 'To' : 'Đến'}</legend>
              {CONTACTS.map((x) => (
                <label key={x.id} className={`w-opt ${recipient === x.id ? 'on' : ''}`}>
                  <input type="radio" name="to" checked={recipient === x.id} onChange={() => setRecipient(x.id)} />
                  <b>{tx(x.name)}</b><span>{x.acct || (x.id === 'new' && acctReady
                    ? `${BANKS.find((b) => b.id === bank)!.name} · ${lookup(acct)}`
                    : (lang === 'en' ? 'type an account number' : 'nhập số tài khoản'))}</span>
                </label>
              ))}
            </fieldset>
            {recipient === 'new' && (
              <button className="w-act" onClick={() => { rec.current.screen('account'); setScreen('account') }}>
                {acctReady ? (lang === 'en' ? 'Change account' : 'Đổi tài khoản') : (lang === 'en' ? 'Enter account number' : 'Nhập số tài khoản')}
              </button>
            )}
            <fieldset><legend>{lang === 'en' ? 'Amount' : 'Số tiền'}</legend>
              <div className="w-amounts">
                {AMOUNTS.map((a) => (
                  <label key={a} className={`w-chip ${amount === a ? 'on' : ''}`}>
                    <input type="radio" name="amt" checked={amount === a} onChange={() => setAmount(a)} />{money(a)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="w-swipe" {...swipe} role="button" tabIndex={0} aria-label={lang === 'en' ? 'Swipe up or tap to continue' : 'Vuốt lên hoặc chạm để tiếp tục'}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') confirm() }}>
              <span className="w-swipe-arrow" aria-hidden="true">↑</span>
              {lang === 'en' ? 'Swipe up or tap to continue' : 'Vuốt lên hoặc chạm để tiếp tục'}
            </div>
          </div>
        )}

        {screen === 'face' && <LoginFace key={ghost?.id} />}

        {screen === 'account' && (
          <div className="w-transfer w-account">
            <h3>{lang === 'en' ? 'To a bank account' : 'Đến tài khoản ngân hàng'}</h3>
            <div className="w-banks" role="radiogroup" aria-label={lang === 'en' ? 'Bank' : 'Ngân hàng'}>
              {BANKS.map((b) => (
                <label key={b.id} className={`w-chip ${bank === b.id ? 'on' : ''}`}>
                  <input type="radio" name="bank" checked={bank === b.id} disabled={!!ghost}
                    onChange={() => { setBank(b.id); setAcct((v) => v.slice(0, b.len)) }} />{b.name}
                </label>
              ))}
            </div>
            <div className="w-acct" aria-live="polite">
              <span className="mono">{acct || (lang === 'en' ? 'Account number' : 'Số tài khoản')}</span>
              <small>{bank ? `${acct.length}/${bankLen}` : (lang === 'en' ? 'Pick a bank first' : 'Chọn ngân hàng trước')}</small>
            </div>
            <p className="w-hint">{ghost ? tx(ghost.label) : acctReady ? `${lang === 'en' ? 'Name' : 'Tên'}: ${lookup(acct)}` : ''}</p>
            <div className="w-keys w-keys-sm">
              {KEYS.map((k, i) => k === '' ? <span key={i} /> : (
                <button key={i} className={`w-key ${k === '⌫' || k === CLEAR ? 'del' : ''}`} disabled={!bank && k !== '⌫' && k !== CLEAR}
                  onClick={() => acctPress(k)} aria-label={keyName(k)}>{keyFace(k)}</button>
              ))}
            </div>
            <button className="w-act primary" disabled={!acctReady || !!ghost} onClick={() => setScreen('transfer')}>
              {lang === 'en' ? 'Done' : 'Xong'}
            </button>
          </div>
        )}

        {(screen === 'pin' || screen === 'wait') && (
          <div className="w-pin">
            <h3>{mode === 'enroll'
              ? (lang === 'en' ? `Set your rhythm · ${enrollStep}/${DEMO_ENROLL}` : `Đặt nhịp · lần ${enrollStep}/${DEMO_ENROLL}`)
              : ghost?.login ? (lang === 'en' ? 'Enter the PIN to log in' : 'Nhập PIN để đăng nhập')
              : ghost ? (lang === 'en' ? 'Enter the PIN to send' : 'Nhập PIN để chuyển tiền')
              : (lang === 'en' ? 'Unlock your wallet' : 'Mở ví bằng PIN')}</h3>
            <p className="w-hint">{ghost ? tx(ghost.label) : viewOnly ? (lang === 'en' ? 'The story plays here. To type yourself: Try it myself.' : 'Câu chuyện đang phát. Muốn tự gõ: bấm Tự thử.') : mode === 'enroll' ? (lang === 'en' ? `Demo PIN ${DEMO_PIN}` : `PIN demo ${DEMO_PIN}`)
              : (lang === 'en' ? `Demo PIN ${DEMO_PIN} · recorded, not scored yet` : `PIN demo ${DEMO_PIN} · chỉ ghi, chưa chấm điểm`)}</p>
            <div className={`w-dots ${shake ? 'shake' : ''}`} aria-label={`${digits.length}/${DEMO_PIN.length}`}>
              {Array.from({ length: DEMO_PIN.length }, (_, i) => i).map((i) => <i key={i} className={i < digits.length ? 'on' : ''} />)}
            </div>
            {note && <p className="w-note" role="status">{tx(note)}</p>}
            {screen === 'wait'
              ? <div className="w-wait" role="status"><span className="w-spin" aria-hidden="true" />{lang === 'en' ? 'Innate is scoring…' : 'Innate đang chấm điểm…'}</div>
              : (
                <div className="w-keys">
                  {KEYS.map((k, i) => k === '' ? <span key={i} /> : (
                    <button key={i} ref={(el) => { keyEls.current[k] = el }} className={`w-key ${pressed === k ? 'down' : ''} ${k === '⌫' || k === CLEAR ? 'del' : ''}`}
                      onPointerDown={(e) => keyDown(e, k)} onPointerUp={keyUp} onPointerCancel={(e) => { rec.current.cancelKey(e.nativeEvent); setPressed(null) }} onClick={() => press(k)}
                      aria-label={keyName(k)}>{keyFace(k)}</button>
                  ))}
                </div>
              )}
          </div>
        )}

        {screen === 'result' && outcome && (check === 'face' || check === 'dialogue') && checked !== outcome.session_id && (
          <Check key={outcome.session_id} kind={check} onDone={() => setChecked(outcome.session_id)} />
        )}

        {screen === 'result' && outcome && (check === 'none' || check === 'viewOnly' || check === 'staff' || checked === outcome.session_id) && (
          <div className={`w-result ${act}`}>
            <span className="w-res-ico" aria-hidden="true">{act === 'allow' ? '✓' : act === 'step_up' ? '!' : '■'}</span>
            <h3>{tx(RESULT[outcome.check].title)}</h3>
            <p>{act === 'allow' ? `${money(amount)} → ${toName}` : tx(RESULT[outcome.check].text)}</p>
            <span className={`status ${act === 'allow' ? 'matched' : 'discrepancy'}`}>{t(`act_${act}`)}</span>
            {!viewOnly && <button className="w-act primary" onClick={onDone}>{lang === 'en' ? 'Back to home' : 'Về trang chủ'}</button>}
          </div>
        )}
      </div>
    </div>
  )
}
