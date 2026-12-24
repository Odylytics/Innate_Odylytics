import { useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ApiError, api, reasonText, type AccountStatus, type CollectionMeta, type Score, type SessionIn, type UserStatus } from './api'
import { MAX_ENROLL, MIN_JUDGE_ENROLL, impostorStopped } from './enrollCurve'
import { Recorder } from './capture'
import { ComposeRecorder } from './compose'
import { LangContext } from './i18n'
import { TRY_ROUTE } from './entry'
import { canPromptInstall, isIOS, isInstalled, isPhone, onInstallChange, promptInstall } from './device'
import { AppIcon, Wordmark } from './landing/ui'
import qrcode from 'qrcode-generator'
import './try.css'

// Try it (#/try, "Try it" / "Dùng thử"; old #/collect links are redirected here by entry.ts), the phone app with the live backend: sign up (one account per email, password hashed on the server)
// or sign in; then the rhythm set-up, a 10-digit pad (+ delete) where the tester creates a 6-digit PIN and types it 5 to 10 times,
// each entry sent and enrolled at once, with the Accuracy check bar under the keypad (enrollCurve.ts); then transfers confirmed
// with the PIN and scored live against that rhythm. Set-up sessions carry name + email in `meta`; transfer sessions carry none.
// The PIN digits are stored on purpose (pin_taps[].key, for per-key research); the form warns not to reuse a real one.
// Phone only: on a desktop it shows a "open on your phone" notice (add ?dev=1 to test in devtools).
const PIN_LEN = 6
// the bot demo types at the same beat as the server's bot session (backend/app/main.py BOT_HOLD_MS, BOT_GAP_MS)
const BOT_KEY_MS = 60, BOT_GAP_MS = 180
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
// reason codes from backend/app/scoring/explain.py: machine-like cues, and ways the rhythm differs from the owner's template
const BOT_REASON = /^(timing_too_regular|tap_exact_center|swipe_perfectly_straight|swipe_uniform_speed|replayed_session|ml_bot_pattern|challenge_|text_set_without_keys)/
const OWNER_REASON = /^(pin_rhythm_|tap_offset_|swipe_(faster|slower|straighter|curvier))/
const CLEAR = 'C'   // clears every digit typed so far (shown as Xoá / Delete)
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', CLEAR, '0', '⌫']
// VITE_COLLECT_CONTACT is the name used before 30/11, still read so an existing deploy setting keeps working
const CONTACT = (import.meta.env.VITE_TRY_CONTACT ?? import.meta.env.VITE_COLLECT_CONTACT) as string | undefined
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** the site language (LangContext from App.tsx); tx(english, vietnamese) picks one */
function useTx() {
  const { lang } = useContext(LangContext)
  return (en: string, vi: string) => (lang === 'en' ? en : vi)
}

// shown when the build has no SDK key (VITE_SDK_KEY) or the API rejects it: nothing could ever be saved
const NO_KEY = ['This build has no API key configured. Tell the team.', 'Bản này chưa cấu hình khoá API. Báo cho đội.'] as const
const isKeyError = (e: unknown) => e instanceof ApiError && (e.status === 401 || e.status === 403)

// Stable id from the email (cyrb53), so all sessions of one person group together.
function idOf(email: string) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (const c of email.toLowerCase()) {
    const k = c.codePointAt(0)!
    h1 = Math.imul(h1 ^ k, 2654435761); h2 = Math.imul(h2 ^ k, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 'e' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
}


// Signed-in account: kept on this phone only (never the password), so the next visit goes straight to the transfer.
const ACCOUNT_KEY = 'innate.tryAccount'
const OLD_ACCOUNT_KEY = 'innate.collectAccount' // before 30/11: read once and moved, so phones already signed in stay signed in
const loadAccount = (): AccountStatus | null => {
  try {
    const old = localStorage.getItem(OLD_ACCOUNT_KEY)
    if (old !== null) { if (localStorage.getItem(ACCOUNT_KEY) === null) localStorage.setItem(ACCOUNT_KEY, old); localStorage.removeItem(OLD_ACCOUNT_KEY) }
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? 'null')
  } catch { return null }
}
const saveAccount = (a: AccountStatus | null) => { try { if (a) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(a)); else localStorage.removeItem(ACCOUNT_KEY) } catch { /* private mode */ } }
const enrolling = (a: AccountStatus) => !a.template_ready || a.enroll_open === true
// The PIN the owner typed correctly on this phone during this visit: memory only (never stored or sent again), so the bot demo
// can light the same keys the server's bot types. Forgotten on reload, sign-out and PIN reset.
let typedPin: string | null = null

// The hidden stage page #/finale (final-round pitch, admin accounts only): the outcome of each transfer is scripted on the server.
// The first transfer is allowed, every later one asks for the sentence, the bot is held; nothing is locked or learned.
// The count lives in this tab (sessionStorage); #/finale?reset=1 or signing out starts the script again.
const STAGE_KEY = 'innate.finale.n'
const stage = {
  get: () => { try { return Number(sessionStorage.getItem(STAGE_KEY)) || 0 } catch { return 0 } },
  set: (n: number) => { try { if (n) sessionStorage.setItem(STAGE_KEY, String(n)); else sessionStorage.removeItem(STAGE_KEY) } catch { /* private mode */ } },
}

export default function Try({ finale = false }: { finale?: boolean }) {
  const tx = useTx()
  useEffect(() => {
    const html = document.documentElement
    html.dataset.page = 'try'
    const robots = document.createElement('meta'); robots.name = 'robots'; robots.content = 'noindex'
    document.head.appendChild(robots)
    // browser / status bar colour matches this light app while it is shown
    const theme = document.querySelector('meta[name="theme-color"]')
    const prevTheme = theme?.getAttribute('content') ?? null
    theme?.setAttribute('content', '#F5FBF9')
    return () => { delete html.dataset.page; robots.remove(); if (theme && prevTheme) theme.setAttribute('content', prevTheme) }
  }, [])
  const dev = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('dev') === '1'
  const [phone, setPhone] = useState(() => dev || isPhone())
  useEffect(() => {
    const on = () => setPhone(dev || isPhone())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [dev])
  const [account, setAccountState] = useState<AccountStatus | null>(loadAccount)
  const setAccount = (a: AccountStatus | null) => { saveAccount(a); setAccountState(a) }
  const [lockWhy, setLockWhy] = useState<LockWhy | null>(null) // only known in the session that caused the lock; after a reload the text is generic
  // stage page: null while the server is asked whether this account may open it
  const [admin, setAdmin] = useState<boolean | 'offline' | null>(null)
  const [adminTry, setAdminTry] = useState(0)
  const uid = account?.user_id
  useEffect(() => {
    if (!finale) return
    const reset = () => { if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('reset') === '1') { stage.set(0); history.replaceState(null, '', '#/finale') } }
    reset()
    window.addEventListener('hashchange', reset)
    return () => window.removeEventListener('hashchange', reset)
  }, [finale])
  useEffect(() => {
    setAdmin(null)
    if (!finale || !uid) return
    let live = true
    // a network failure is not a "no": say so and let the presenter try again
    api.isAdmin(uid).then((r) => { if (live) setAdmin(r.admin) }, (e: unknown) => { if (live) setAdmin(e instanceof ApiError && e.status >= 400 && e.status < 500 ? false : 'offline') })
    return () => { live = false }
  }, [finale, uid, adminTry])

  if (!phone) return <PhoneGate />
  if (!account) return <Start onDone={setAccount} />
  const signOut = () => { typedPin = null; stage.set(0); setAccount(null) }
  if (finale && admin !== true) return (
    <div className="try try-app"><div className="try-page">
      <p className="try-sub" role="status" style={{ marginTop: 32 }}>{admin === null ? '…' : admin === 'offline' ? tx('No connection.', 'Không có mạng.') : tx('This page is not available.', 'Trang này không khả dụng.')}</p>
      {admin === 'offline' && <button className="try-btn" onClick={() => setAdminTry((n) => n + 1)}>{tx('Try again', 'Thử lại')}</button>}
      {admin !== null && <button className="try-link" onClick={signOut}>{tx('Sign out', 'Đăng xuất')}</button>}
    </div></div>
  )
  const strip = (right: string) => (
    <div className="try-strip"><span>{account.full_name || account.email}</span>
      <span><b>{right}</b> · <button className="try-link try-out" onClick={signOut}>{tx('Sign out', 'Đăng xuất')}</button></span></div>
  )
  if (enrolling(account)) return <EnrollRounds account={account} onStatus={(st) => setAccount({ ...account, ...st })} strip={strip} />
  const setLocked = (pin_locked: boolean, why: LockWhy | null = null) => { setLockWhy(why); setAccount({ ...account, pin_locked, pin_reset_required: pin_locked && why === 'pin' }) }
  // a forgotten PIN was reset with the emailed code: back to the PIN set-up (new PIN, new rhythm); the typing profile stays
  const afterReset = () => { typedPin = null; setLockWhy(null); setAccount({ ...account, pin_locked: false, pin_reset_required: false, template_ready: false, enroll_open: true, enrolled_sessions: 0, consistency: null }) }
  if (account.pin_locked) return <Unlock account={account} why={lockWhy} strip={strip} onUnlocked={() => setLocked(false)} onReset={afterReset} />
  if (!account.has_typing) return <TypingSetup account={account} strip={strip} onDone={() => setAccount({ ...account, has_typing: true, typing_enrolled: 3 })} />
  return <Transfer account={account} strip={strip} finale={finale} onLocked={(why) => setLocked(true, why)} />
}

function Start({ onDone }: { onDone: (a: AccountStatus) => void }) {
  const tx = useTx()
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const n = name.trim().replace(/\s+/g, ' '), m = email.trim().toLowerCase()
  const valid = EMAIL.test(m) && m.length <= 254 && password.length >= (mode === 'signup' ? 6 : 1)
    && (mode === 'login' || (n.length >= 2 && n.length <= 100 && !/\d/.test(n) && ok))

  async function submit() {
    setBusy(true); setErr(null)
    try {
      if (mode === 'signup') {
        const a = await api.signup({ email: m, password, full_name: n })
        // research link (participants table), as before; the account works even if this fails
        await api.registerParticipant({ participant_id: idOf(m), email: m, full_name: n }).catch(() => undefined)
        onDone(a)
      } else onDone(await api.login({ email: m, password }))
    } catch (e) {
      const st = e instanceof ApiError ? e.status : -1
      setErr(st === 409 ? tx('This email already has an account. Sign in instead.', 'Email này đã có tài khoản. Hãy đăng nhập.')
        : st === 401 && mode === 'login' ? tx('Wrong email or password.', 'Sai email hoặc mật khẩu.')
        : isKeyError(e) ? tx(...NO_KEY)
        : st === 0 ? tx('No connection. Check your network.', 'Không có mạng. Kiểm tra kết nối.')
        : `${tx('Error', 'Lỗi')} ${st}`)
    } finally { setBusy(false) }
  }

  return (
    <div className="try try-page">
      <AppBar />
      <InstallHint />
      <h1>{tx('Try Innate', 'Dùng thử Innate')}</h1>
      <div className="try-tabs" role="tablist">
        {(['signup', 'login'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={mode === k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setErr(null) }}>
            {k === 'signup' ? tx('Sign up', 'Đăng ký') : tx('Sign in', 'Đăng nhập')}</button>
        ))}
      </div>
      {mode === 'signup' && <label className="try-field"><span>{tx('Full name', 'Họ và tên')}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} /></label>}
      <label className="try-field"><span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email"
          autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={254} /></label>
      <label className="try-field"><span>{tx('Password', 'Mật khẩu')}</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={128}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
      {mode === 'signup' && <>
        <p className="try-note">{tx(`One account per email. Make up a 6-digit PIN and type it ${MIN_JUDGE_ENROLL} to ${MAX_ENROLL} times; the bar under the keypad shows how well Innate can tell you apart. `, `Mỗi email một tài khoản. Bạn tự đặt một mã PIN 6 số rồi nhập ${MIN_JUDGE_ENROLL} đến ${MAX_ENROLL} lần; thanh dưới bàn phím cho biết Innate nhận ra bạn tốt đến đâu. `)}
          <b>{tx('The PIN is stored', 'Mã PIN được lưu lại')}</b>{tx(' on our server, so it ', ' trên máy chủ, nên ')}
          <b>{tx('must not match', 'không được trùng')}</b>{tx(' any password or PIN you really use. Use a new password here too.',
            ' với mật khẩu hay mã PIN nào bạn đang dùng. Mật khẩu ở đây cũng nên là mật khẩu mới.')}</p>
        <details className="try-more"><summary>{tx('What Innate keeps while you test it', 'Innate lưu gì khi bạn dùng thử')}</summary>
          <ul>
            <li>{tx('Kept: full name, email, a password (stored only as a hash), the practice PIN you make up, the time, position and contact size of each tap, and when each key is typed while you copy the sentences the app shows (not the letters you type). We do not take your phone number, photos, voice, location or messages.',
              'Lưu: họ tên, email, mật khẩu (chỉ lưu dạng băm), mã PIN thử bạn đặt, thời điểm, vị trí và kích thước vùng chạm khi gõ, và thời điểm gõ từng phím khi bạn chép các câu do app đưa ra (không lưu chữ bạn gõ). Không lấy số điện thoại, ảnh, giọng nói, vị trí hay tin nhắn.')}</li>
            <li>{tx('Why: to run your test of Innate and to see how well it tells bots and other people apart from you (MoMo Tech Contest 2026); only aggregate figures are published.',
              'Để làm gì: chạy bản dùng thử của bạn và xem Innate phân biệt bot, người khác với bạn tốt đến đâu (MoMo Tech Contest 2026); chỉ công bố số liệu tổng hợp.')}</li>
            <li>{tx('Stored in the team database, never sold or shared with third parties. You can stop, view or ask us to delete your data at any time: contact ', 'Lưu trong cơ sở dữ liệu của đội, không bán hay chia cho bên thứ ba. Bạn có thể ngừng dùng, xem hoặc yêu cầu xoá dữ liệu bất cứ lúc nào: liên hệ ')}{CONTACT ?? tx('the Innate team', 'đội Innate')}.</li>
            <li>{tx('This is personal data (touch data can be sensitive) under the 2025 Vietnamese Personal Data Protection Law; we process it with your consent.',
              'Đây là dữ liệu cá nhân (dữ liệu thao tác có thể là dữ liệu nhạy cảm) theo Luật Bảo vệ dữ liệu cá nhân 2025; việc xử lý dựa trên sự đồng ý của bạn.')}</li>
          </ul>
        </details>
        <label className="try-check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          <span>{tx('I agree to test Innate and will use a new PIN that does not match any password or PIN I really use.', 'Tôi đồng ý dùng thử Innate và sẽ đặt mã PIN mới, không trùng mật khẩu hay mã PIN nào tôi đang dùng.')}</span></label>
      </>}
      {!api.hasSdkKey() && <p className="try-err" role="alert">{tx(...NO_KEY)}</p>}
      {err && <p className="try-err" role="alert">{err}</p>}
      <button className="try-btn" disabled={!valid || busy || !api.hasSdkKey()} onClick={() => void submit()}>
        {busy ? '…' : mode === 'signup' ? tx('Create account', 'Tạo tài khoản') : tx('Sign in', 'Đăng nhập')}</button>
    </div>
  )
}

/** One PIN pad: 6 dots, a 10-digit pad (+ delete). Calls onEntry with the digits once 6 are typed with a finger on each key.
 *  ghost: the bot demo drives it (n dots filled, key pressed); the keys then ignore the visitor. */
function PinPad({ title, sub, busy, onEntry, recRef, msg, ghost, busyText, foot }: {
  title: string; sub: string; busy: boolean; msg?: string | null
  onEntry: (digits: string) => void; recRef: React.MutableRefObject<Recorder>
  ghost?: { n: number; key: string | null }; busyText?: string; foot?: ReactNode
}) {
  const tx = useTx()
  const [digits, setDigits] = useState('')
  const [pressed, setPressed] = useState<string | null>(null)
  const press = (k: string) => {
    if (busy) return
    // delete one digit and its tap (taps are pushed on key-up, so the last tap is the last digit)
    if (k === '⌫') { if (digits) { setDigits(digits.slice(0, -1)); recRef.current.taps.length = Math.min(recRef.current.taps.length, digits.length - 1) }; return }
    if (k === CLEAR) { setDigits(''); recRef.current.clearTaps(); return }
    if (digits.length >= PIN_LEN) return
    const next = digits + k
    recRef.current.keepTap(digits.length)
    setDigits(next)
    if (next.length < PIN_LEN) return
    window.setTimeout(() => {
      setDigits('')
      recRef.current.taps.splice(PIN_LEN) // a stray tap after the last digit
      if (recRef.current.taps.map((t) => t.key).join('') !== next) { recRef.current.clearTaps(); return } // a digit came without a finger on the key
      onEntry(next)
    }, 120)
  }
  return (
    <div className="try-pin">
      <h2>{title}</h2>
      <p className="try-sub">{sub}</p>
      <div className="try-dots" aria-label={`${ghost ? ghost.n : digits.length}/${PIN_LEN}`}>
        {Array.from({ length: PIN_LEN }, (_, i) => <i key={i} className={i < (ghost ? ghost.n : digits.length) ? 'on' : ''} />)}
      </div>
      {/* always rendered so the keypad does not jump when a message appears */}
      <p className="try-err" role="alert">{msg}</p>
      {busy
        ? <div className="try-wait" role="status"><span className="try-spin" aria-hidden="true" />{busyText ?? tx('Saving…', 'Đang ghi nhận…')}</div>
        : (
          <div className={`try-keys ${ghost ? 'is-ghost' : ''}`} aria-hidden={ghost ? true : undefined}>
            {KEYS.map((k, i) => k === '' ? <span key={i} /> : (
              <button key={i} data-key={k} tabIndex={ghost ? -1 : undefined} className={`try-key ${(ghost ? ghost.key === k : pressed === k) ? 'down' : ''}`}
                onPointerDown={(e) => { if (k !== '⌫' && k !== CLEAR) recRef.current.keyDown(e.nativeEvent, k, e.currentTarget); setPressed(k) }}
                onPointerUp={(e) => { recRef.current.keyUp(e.nativeEvent); setPressed(null) }}
                onPointerCancel={(e) => { recRef.current.cancelKey(e.nativeEvent); setPressed(null) }}
                onClick={() => press(k)} aria-label={k === '⌫' ? tx('Delete one digit', 'Xoá một số') : k === CLEAR ? tx('Delete all', 'Xoá hết') : k}>{k === CLEAR ? <small>{tx('Delete', 'Xoá')}</small> : k}</button>
            ))}
          </div>
        )}
      {foot}
    </div>
  )
}

/** Rhythm set-up: the PIN typed 5 to 10 times, each entry sent and enrolled at once; the accuracy bar sits under the keypad. */
function EnrollRounds({ account, onStatus, strip }: {
  account: AccountStatus; onStatus: (st: UserStatus) => void; strip: (right: string) => JSX.Element
}) {
  const tx = useTx()
  const k = account.enrolled_sessions
  const pin = useRef('') // the PIN made on the first entry of this visit; later entries must match it
  const rec = useRef(new Recorder())
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { rec.current.screen('pin') }, [])

  async function onEntry(digits: string) {
    if (pin.current && digits !== pin.current) {
      setMsg(tx('Does not match the PIN you made. Try again.', 'Không khớp mã đã tạo. Nhập lại.'))
      rec.current = new Recorder(); rec.current.screen('pin'); return
    }
    const meta: CollectionMeta = { participant_id: idOf(account.email), sitting: 1, role: 'genuine', email: account.email, ...(account.full_name ? { full_name: account.full_name } : {}) }
    const s: SessionIn = { ...rec.current.payload(account.user_id), meta }
    setBusy(true); setMsg(null)
    try {
      const { session_id } = await api.createSession(s)
      onStatus(await api.enroll(account.user_id, session_id, true))
      pin.current = digits
      typedPin = digits
    } catch (e) {
      setMsg(e instanceof ApiError && e.message === 'pin_mismatch' ? tx('Does not match the PIN you made. Try again.', 'Không khớp mã đã tạo. Nhập lại.')
        : e instanceof ApiError && e.status === 0 ? tx('No connection. Type the PIN again.', 'Không có mạng. Nhập lại mã PIN.')
        : isKeyError(e) ? tx(...NO_KEY) : `${tx('Could not save', 'Không lưu được')}${e instanceof ApiError ? ` (${e.status})` : ''}`)
    } finally {
      rec.current = new Recorder(); rec.current.screen('pin'); setBusy(false)
    }
  }
  async function finish() {
    setBusy(true)
    try { onStatus(await api.finishEnroll(account.user_id)) } catch { setMsg(tx('Could not save. Try again.', 'Không lưu được. Thử lại.')) } finally { setBusy(false) }
  }

  const { value, measured } = impostorStopped(k)
  const c = account.consistency
  return (
    <div className="try try-app">
      {strip(`${k}/${MAX_ENROLL}`)}
      <PinPad recRef={rec} busy={busy} msg={msg} onEntry={(d) => void onEntry(d)}
        title={k === 0 && !pin.current ? tx('Create a 6-digit PIN', 'Tạo mã PIN 6 số') : tx('Enter your PIN again', 'Nhập lại mã PIN')}
        sub={k === 0 && !pin.current ? tx('A new PIN, not one you really use.', 'Mã mới, không trùng PIN/mật khẩu thật.')
          : tx(`Entry ${k + 1}: the same PIN, as you normally type`, `Lần ${k + 1}: đúng mã đó, gõ như bình thường`)} />
      <section className="try-acc" aria-live="polite">
        <div className="try-acc-head"><b>{tx('Accuracy check', 'Độ chính xác')}</b><b className="try-acc-val">{Math.round(value * 100)}%</b></div>
        <div className="try-acc-bar"><i style={{ width: `${value * 100}%` }} /></div>
        <p>{tx(`After ${k} entries about ${Math.round(value * 100)}% of people who know your PIN are stopped.`, `Sau ${k} lần nhập, khoảng ${Math.round(value * 100)}% người biết PIN của bạn bị chặn.`)}{' '}
          {measured ? tx('Measured on real phone PINs.', 'Đo trên PIN điện thoại thật.') : tx('Above 4 entries: estimated, not yet measured.', 'Trên 4 lần: ước lượng, chưa đo.')}
          {c != null && <> {tx('Your steadiness', 'Độ ổn định nhịp của bạn')}: <b>{Math.round(c * 100)}%</b>.</>}</p>
        <button className="try-btn" disabled={busy || k < MIN_JUDGE_ENROLL} onClick={() => void finish()}>
          {k < MIN_JUDGE_ENROLL ? tx(`Done (at least ${MIN_JUDGE_ENROLL} entries)`, `Xong (ít nhất ${MIN_JUDGE_ENROLL} lần)`) : tx('Done, save my rhythm', 'Xong, lưu nhịp của tôi')}</button>
      </section>
    </div>
  )
}

const RECIPIENTS = [
  { id: 'mum', name: ['Mum', 'Mẹ'], sub: ['Saved contact', 'Người quen'], isNew: false },
  { id: 'new', name: ['New recipient', 'Người nhận mới'], sub: ['First transfer', 'Lần đầu chuyển'], isNew: true },
] as const
const AMOUNTS = [500_000, 2_000_000, 5_000_000, 20_000_000]

type Finger = { x: number; y: number; down: boolean; quick: boolean }

/** After set-up: a transfer confirmed with the PIN, scored live against this account's rhythm.
 *  "Simulate a bot attack" lets a bot drive this same screen: it picks a new recipient and 20,000,000 ₫, taps Continue and types
 *  the PIN at a machine-steady beat, then the live models' answer is shown like any transfer. The server builds and scores the
 *  bot session from the stored PIN (POST /simulate/bot: nothing locked, emailed or learned); this page only animates it, and lights
 *  the keys when the owner typed the PIN on this phone during this visit (typedPin). */
function Transfer({ account, strip, onLocked, finale = false }: { account: AccountStatus; strip: (right: string) => JSX.Element; onLocked: (why?: LockWhy) => void; finale?: boolean }) {
  const tx = useTx()
  const { lang } = useContext(LangContext)
  const [to, setTo] = useState<(typeof RECIPIENTS)[number]['id']>('mum')
  const [amount, setAmount] = useState(AMOUNTS[0])
  const [step, setStep] = useState<'form' | 'pin' | 'result'>('form')
  const [score, setScore] = useState<Score | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [verified, setVerified] = useState(false) // the typing check passed at a step-up
  const [missed, setMissed] = useState(false) // stage page: the sentence did not match (shown as a hold, nothing locked)
  const [stageN, setStageN] = useState(stage.get) // stage page: human transfers so far (0 = the next one is let through)
  const rec = useRef(new Recorder())
  const money = (v: number) => v.toLocaleString('vi-VN') + ' ₫'
  const r = RECIPIENTS.find((x) => x.id === to)!

  // bot demo state: `bot` is set while the bot drives the app (n dots typed, key under its finger, wait = scoring)
  const [bot, setBot] = useState<{ n: number; key: string | null; wait: boolean } | null>(null)
  const [botScore, setBotScore] = useState<Score | null>(null)
  const [botErr, setBotErr] = useState<string | null>(null)
  const [finger, setFinger] = useState<Finger | null>(null)
  const botRun = useRef(0) // id of the running animation; bumping it stops that run (unmount, sign-out)
  const botPrev = useRef({ to, amount })
  const botLit = useRef(false) // this run lights the keys (the PIN is known on this phone)
  useEffect(() => () => { botRun.current++ }, [])

  async function onEntry(digits: string) {
    setBusy(true); setMsg(null)
    try {
      const { session_id } = await api.createSession(rec.current.payload(account.user_id))
      // the server checks the PIN first (the wallet's own authentication); only a correct PIN is scored by Innate
      const pin = await api.pinVerify(account.user_id, session_id)
      if (!pin.ok) {
        if (pin.locked) onLocked('pin')
        else setMsg(tx(`Wrong PIN. ${pin.tries_left} ${pin.tries_left === 1 ? 'try' : 'tries'} left.`, `Sai mã PIN. Còn ${pin.tries_left} lần thử.`))
        return
      }
      typedPin = digits
      const script = finale ? (stage.get() === 0 ? 'allow' : 'step_up') : undefined
      const sc = await api.score(session_id, { recipient_is_new: r.isNew, amount, ...(script ? { script } : {}) })
      if (finale) { stage.set(stage.get() + 1); setStageN(stage.get()) }
      if (sc.locked) { onLocked('hold'); return } // a hold locks the transfers until the emailed code is entered
      setScore(sc); setStep('result')
    } catch (e) {
      if (e instanceof ApiError && e.status === 423) { onLocked(); return }
      if (e instanceof ApiError && e.status === 409) { setMsg(tx('This account has no usable PIN. Sign out, sign in again and set a new PIN.', 'Tài khoản chưa có mã PIN dùng được. Hãy đăng xuất, đăng nhập lại rồi đặt mã PIN mới.')); return }
      setMsg(e instanceof ApiError && e.status === 0 ? tx('No connection. Type the PIN again.', 'Không có mạng. Nhập lại mã PIN.') : `${tx('Error', 'Lỗi')}${e instanceof ApiError ? ` ${e.status}` : ''}`)
    } finally { rec.current = new Recorder(); rec.current.screen('pin'); setBusy(false) }
  }

  async function runBot() {
    const run = ++botRun.current, alive = () => botRun.current === run
    botPrev.current = { to, amount }
    botLit.current = typedPin != null
    setBotErr(null); setMsg(null)
    // ask the server at once; its answer is shown when the animation ends
    const answer = api.simulateBot(account.user_id, finale).then((s) => ({ s }), (e: unknown) => ({ e }))
    const centre = (sel: string) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return b && { x: b.left + b.width / 2, y: b.top + b.height / 2 } }
    // move the finger onto an element, press it (act = what the tap does), lift it
    const tap = async (sel: string, act: () => void) => {
      const c = centre(sel)
      if (c) { setFinger({ ...c, down: false, quick: false }); await sleep(560) }
      if (!alive()) return false
      setFinger((f) => f && { ...f, down: true }); act()
      await sleep(160); if (!alive()) return false
      setFinger((f) => f && { ...f, down: false }); await sleep(240)
      return alive()
    }
    setBot({ n: 0, key: null, wait: false })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setFinger({ x: window.innerWidth / 2, y: window.innerHeight - 40, down: false, quick: true })
    await sleep(450); if (!alive()) return
    if (!await tap('[data-bot="to-new"]', () => setTo('new'))) return
    if (!await tap('[data-bot="amt-20000000"]', () => setAmount(20_000_000))) return
    if (!await tap('[data-bot="continue"]', () => setStep('pin'))) return
    await sleep(500); if (!alive()) return
    // the PIN: each digit held BOT_KEY_MS, BOT_GAP_MS between keys, on the exact key centre (the server's bot session)
    const pin = typedPin
    for (let i = 0; i < PIN_LEN; i++) {
      const d = pin?.[i] ?? null, c = d && centre(`.try-keys [data-key="${d}"]`)
      setFinger(c ? { ...c, down: false, quick: true } : null)
      await sleep(i === 0 ? 420 : BOT_GAP_MS); if (!alive()) return
      setFinger((f) => f && { ...f, down: true }); setBot({ n: i, key: d, wait: false })
      await sleep(BOT_KEY_MS); if (!alive()) return
      setFinger((f) => f && { ...f, down: false }); setBot({ n: i + 1, key: null, wait: false })
    }
    await sleep(350); if (!alive()) return
    setFinger(null); setBot({ n: PIN_LEN, key: null, wait: true })
    const [got] = await Promise.all([answer, sleep(700)]); if (!alive()) return
    setBot(null)
    if ('s' in got) { setBotScore(got.s); setStep('result'); return }
    setTo(botPrev.current.to); setAmount(botPrev.current.amount); setStep('form')
    setBotErr(got.e instanceof ApiError && got.e.status === 0 ? tx('No connection. Try again.', 'Không có mạng. Thử lại.') : tx('Could not run the bot. Try again.', 'Không chạy được bot. Thử lại.'))
  }

  const fingerEl = finger && <span aria-hidden="true" className={`try-finger ${finger.down ? 'down' : ''} ${finger.quick ? 'quick' : ''}`}
    style={{ transform: `translate(${finger.x}px, ${finger.y}px)` }} />
  const botBar = bot && <div className="try-botbar" role="status"><i aria-hidden="true" />{tx('A bot is using this phone · simulated', 'Bot đang điều khiển máy · giả lập')}</div>

  if (step === 'pin') return (
    <div className={`try try-app ${bot ? 'is-bot' : ''}`}>
      {strip(money(amount))}
      {botBar}
      {bot
        ? <PinPad recRef={rec} busy={bot.wait} onEntry={() => undefined} ghost={bot} busyText={tx('Innate is checking…', 'Innate đang chấm…')}
          title={tx('The bot is typing your PIN', 'Bot đang nhập mã PIN của bạn')} sub={`${money(amount)} → ${r.name[lang === 'en' ? 0 : 1]}`}
          foot={<p className="try-beat">{botLit.current
            ? tx('Every digit the same: 60 ms on the key, 180 ms to the next, on the exact centre.', 'Số nào cũng y hệt: giữ 60 ms, 180 ms sang phím sau, chạm đúng tâm phím.')
            : tx('The bot types your real PIN. This page forgets the PIN on reload, so the keys are not lit.', 'Bot gõ đúng mã PIN của bạn. Trang không nhớ PIN sau khi tải lại nên không tô phím.')}</p>} />
        : <>
          <PinPad recRef={rec} busy={busy} msg={msg} onEntry={(d) => void onEntry(d)}
            title={tx('Enter your PIN to confirm', 'Nhập mã PIN để xác nhận')} sub={`${money(amount)} → ${r.name[lang === 'en' ? 0 : 1]}`} />
          <button className="try-link try-back" onClick={() => setStep('form')}>{tx('Back', 'Quay lại')}</button>
        </>}
      {fingerEl}
    </div>
  )

  const done = botScore ?? score
  if (step === 'result' && done) {
    const isBot = botScore != null
    const a = done.action
    // one result sheet, coloured by Innate's recommendation: jade = allow, amber = step-up (the sentence is asked right here), coral = hold
    const kind = missed && !isBot ? 'hold' : a === 'allow' || (verified && !isBot) ? 'allow' : a === 'step_up' ? 'step_up' : 'hold'
    const asking = a === 'step_up' && !verified && !missed && !isBot
    const title = isBot
      ? (kind === 'hold' ? tx('Bot stopped: transfer on hold', 'Đã chặn bot: lệnh bị tạm giữ') : kind === 'step_up' ? tx('Bot asked for an extra check', 'Bot bị yêu cầu xác minh thêm') : tx('The bot got through', 'Bot đã lọt qua'))
      : kind === 'allow' ? tx('Sent', 'Đã chuyển') : kind === 'step_up' ? tx('Extra check needed', 'Cần xác minh thêm') : tx('Transfer on hold', 'Lệnh đang tạm giữ')
    const verdict = isBot ? tx('Innate · live models · simulated bot', 'Innate · mô hình thật · bot giả lập')
      : verified ? tx('Innate · extra check passed', 'Innate · đã xác minh thêm') : kind === 'allow' ? tx('Innate · allow', 'Innate · cho phép') : kind === 'step_up' ? tx('Innate · extra check', 'Innate · xác minh thêm') : tx('Innate · hold', 'Innate · giữ lại')
    // One short sentence per outcome, built here from the action and reason codes so it never contradicts the coloured result
    // (the API's free-text explanation can say "matches the owner" on a step-up, when the risk came from elsewhere).
    // Reason chips are hidden on an owner's allow: small rhythm differences under the threshold read like warnings there.
    const botLike = done.reasons.some((x) => BOT_REASON.test(x)), off = done.reasons.some((x) => OWNER_REASON.test(x))
    const chips = kind === 'allow' && !isBot ? [] : done.reasons
    const resultText = () => isBot
      ? (kind === 'allow' ? tx('This time Innate did not tell the bot apart from you.', 'Lần này Innate không phân biệt được bot với bạn.')
        : kind === 'step_up' ? tx('To finish, the bot would have to copy a sentence in your typing rhythm.', 'Muốn chuyển tiếp, bot phải chép một câu theo đúng nhịp gõ của bạn.')
        : botLike ? tx('The taps look machine-made. In a real wallet this locks transfers and emails the owner a code.', 'Thao tác có dấu hiệu do máy thực hiện. Ở ví thật, lệnh này khoá chuyển tiền và gửi mã cho chủ ví.')
        : tx('High risk. In a real wallet this locks transfers and emails the owner a code.', 'Rủi ro cao. Ở ví thật, lệnh này khoá chuyển tiền và gửi mã cho chủ ví.'))
      : verified ? tx('Your sentence matched, so the transfer went through.', 'Câu xác minh đúng, giao dịch đã được chuyển.')
      : missed ? tx('The sentence was not typed like the owner, so Innate holds the transfer.', 'Câu xác minh không giống cách chủ ví gõ, nên Innate tạm giữ giao dịch.')
      : kind === 'allow' ? tx('Your touch rhythm matches the owner. Transfer allowed.', 'Nhịp gõ khớp với chủ ví. Cho phép giao dịch.')
      : kind === 'step_up' ? (botLike && done.human_score < 0.5 ? tx('Some taps look machine-made, so Innate asks for one more check.', 'Vài thao tác giống máy, nên Innate hỏi thêm một bước.')
        : off ? tx('The touch rhythm differs from the owner’s usual one.', 'Nhịp gõ khác thường lệ của chủ ví.') : tx('Innate is not sure enough that this is the owner.', 'Innate chưa đủ chắc đây là chủ ví.'))
      : (botLike ? tx('The taps look machine-made. Innate recommends holding the transfer and telling the owner.', 'Thao tác có dấu hiệu do máy thực hiện. Innate đề nghị tạm giữ lệnh và báo cho chủ tài khoản.')
        : tx('High risk. Innate recommends holding the transfer and telling the owner.', 'Rủi ro cao. Innate đề nghị tạm giữ lệnh và báo cho chủ tài khoản.'))
    const again = () => {
      if (isBot) { setTo(botPrev.current.to); setAmount(botPrev.current.amount) }
      setScore(null); setBotScore(null); setVerified(false); setMissed(false); setStep('form')
    }
    // leave the extra check and type the PIN again for the same transfer: a fresh /score, the step-up session stays unverified
    const retryPin = () => { setScore(null); setVerified(false); setMsg(null); rec.current = new Recorder(); rec.current.screen('pin'); setStep('pin') }
    return (
      <div className="try try-app">
        {strip(asking ? tx('Extra check', 'Xác minh thêm') : money(amount))}
        <div className="try-res">
          <p className="try-res-what">{isBot ? tx('Simulated bot transfer', 'Bot giả lập chuyển tiền') : tx('Confirm transfer', 'Xác nhận chuyển tiền')}</p>
          <p className="try-res-amt">{money(amount)}</p>
          <p className="try-res-to">{tx('to', 'tới')} {r.name[lang === 'en' ? 0 : 1]}</p>
          <div className={`try-sheet is-${kind}`} role="status">
            {asking && <button className="try-x" onClick={retryPin} aria-label={tx('Leave and enter the PIN again', 'Thoát và nhập lại mã PIN')}>×</button>}
            <span className="try-tick" aria-hidden="true">{kind === 'allow' ? '✓' : kind === 'step_up' ? '!' : '■'}</span>
            <h2>{title}</h2>
            <span className="try-verdict">{verdict}</span>
            <p>{resultText()}</p>
            {asking && chips.length > 0 && <ul className="try-reasons">{chips.map((x) => <li key={x}>{reasonText(x, lang)}</li>)}</ul>}
            {asking
              ? <>
                <TypingCheck bare account={account} sessionId={done.session_id} onLocked={onLocked} onOk={() => setVerified(true)} onMiss={finale ? () => setMissed(true) : undefined} />
              </>
              : <>
                {/* stage page: the outcome is scripted, so the live scores are not shown next to it */}
                {!(finale && !isBot) && <div className="try-stats">
                  <span>{tx('Owner match', 'Khớp chủ ví')}<b>{done.owner_match == null ? '—' : `${Math.round(done.owner_match * 100)}%`}</b></span>
                  <span>{tx('Human', 'Người thật')}<b>{Math.round(done.human_score * 100)}%</b></span>
                </div>}
                {chips.length > 0 && <ul className="try-reasons">{chips.map((x) => <li key={x}>{reasonText(x, lang)}</li>)}</ul>}
                {isBot && <p className="try-note-sm">{tx('Simulated: your account is not locked and nothing was learned.', 'Giả lập: tài khoản của bạn không bị khoá, Innate không học gì từ lần này.')}</p>}
                <button className="try-btn" onClick={again}>{tx('Another transfer', 'Giao dịch khác')}</button>
              </>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`try try-app ${bot ? 'is-bot' : ''}`}>
      {strip(tx('Rhythm saved', 'Đã lưu nhịp'))}
      {botBar}
      <div className="try-page">
      <h2 style={{ marginTop: 16 }}>{tx('Send money', 'Chuyển tiền')}</h2>
      <p className="try-sub">{tx('Innate checks your touch rhythm when you confirm with the PIN. Hand the phone to someone who knows your password and PIN to see the difference.', 'Innate kiểm tra nhịp chạm khi bạn xác nhận bằng PIN. Đưa máy cho người biết mật khẩu và PIN của bạn để thấy khác biệt.')}</p>
      <h3>{tx('To', 'Đến')}</h3>
      {RECIPIENTS.map((x) => (
        <label key={x.id} data-bot={`to-${x.id}`} className={`try-person ${to === x.id ? 'on' : ''}`}>
          <input type="radio" name="to" checked={to === x.id} onChange={() => setTo(x.id)} />
          <i>{x.name[1][0]}</i><span><b>{x.name[lang === 'en' ? 0 : 1]}</b><small>{x.sub[lang === 'en' ? 0 : 1]}</small></span>
        </label>
      ))}
      <h3>{tx('Amount', 'Số tiền')}</h3>
      <div className="try-amounts">
        {AMOUNTS.map((v) => (
          <label key={v} data-bot={`amt-${v}`} className={`try-chip ${amount === v ? 'on' : ''}`}>
            <input type="radio" name="amt" checked={amount === v} onChange={() => setAmount(v)} />{money(v)}
          </label>
        ))}
      </div>
      <button className="try-btn" data-bot="continue" onClick={() => { rec.current = new Recorder(); rec.current.screen('pin'); setStep('pin') }}>{tx('Continue', 'Tiếp tục')}</button>
      <div className="try-botsim">
        <button className="try-btn ghost" disabled={bot != null} onClick={() => void runBot()}>{tx('Simulate a bot attack', 'Giả lập bot tấn công')}</button>
        <p className="try-note-sm">{tx('A bot that knows your PIN takes over this screen, types the PIN like a script and tries to send 20,000,000 ₫ to a new recipient. Simulated: your account is not locked.',
          'Bot biết mã PIN của bạn sẽ tự điều khiển màn hình này, gõ PIN như máy và thử chuyển 20.000.000 ₫ cho người nhận mới. Giả lập: tài khoản của bạn không bị khoá.')}</p>
        {botErr && <p className="try-err" role="alert">{botErr}</p>}
      </div>
      {/* stage page: start the script again, so the next person's transfer is let through */}
      {finale && <div className="try-botsim">
        <button className="try-btn ghost" disabled={stageN === 0} onClick={() => { stage.set(0); setStageN(0) }}>
          {stageN === 0 ? tx('Reset ✓', 'Đã đặt lại ✓') : tx('Reset', 'Đặt lại')}</button>
      </div>}
      </div>
      {fingerEl}
    </div>
  )
}

/** Records how a field is typed (time, kind, count; never the text). restart() begins a new recording (call it when the field is
 *  emptied, so the clearing is not read as a delete); take() returns what was recorded since. */
function useTypingRecorder(ref: RefObject<HTMLInputElement | null>) {
  const rec = useRef<ComposeRecorder | null>(null)
  const restart = () => {
    rec.current?.finish() // detach the old listeners
    const t0 = performance.now()
    rec.current = ref.current ? new ComposeRecorder(ref.current, () => Math.round(performance.now() - t0)) : null
  }
  useEffect(() => () => { rec.current?.finish() }, [])
  return { restart, take: () => rec.current?.finish() ?? [] }
}

const TYPING_ERR: Record<string, [string, string]> = {
  text_mismatch: ['That is not the sentence shown. Type it again.', 'Chưa đúng câu trên màn hình. Gõ lại nhé.'],
  too_few_keys: ['Type letter by letter, without the keyboard suggestions.', 'Gõ từng chữ, đừng chọn từ gợi ý của bàn phím.'],
}

/** A sentence shown by the server (GET /challenge) and a field to copy it into, with its typing recorded. Shared by set-up and the step-up. */
function useCopySentence() {
  const [c, setC] = useState<{ token: string; phrase: string } | null>(null)
  const [text, setText] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const rec = useTypingRecorder(ref)
  const next = () => { setText(''); setC(null); api.challenge('en').then(setC).catch(() => setC(null)) }
  useEffect(() => () => document.documentElement.classList.remove('try-kbd'), [])
  useEffect(next, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (text === '') rec.restart() }, [text]) // eslint-disable-line react-hooks/exhaustive-deps
  const take = () => ({ token: c!.token, text, events: rec.take() })
  // phone: lift the sentence + field to the top once the keyboard is open. Also on tap (an autoFocus-ed field never fires focus again),
  // and with extra bottom room (`try-kbd`) so a short page can still scroll that far.
  const liftIntoView = () => {
    document.documentElement.classList.add('try-kbd')
    setTimeout(() => ref.current?.closest('label')?.previousElementSibling?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 350)
  }
  const field = (tx: (en: string, vi: string) => string, autoFocus = false) => <>
    <p className="try-say" aria-live="polite">{c ? c.phrase : '…'}</p>
    <label className="try-field"><span>{tx('Type the sentence above', 'Gõ lại câu trên')}</span>
      <input ref={ref} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} autoFocus={autoFocus} onFocus={liftIntoView} onClick={liftIntoView} onBlur={() => document.documentElement.classList.remove('try-kbd')}
        autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} /></label>
  </>
  return { c, text, setText, next, take, field }
}

/** Set-up, after the PIN rhythm: copy 3 sentences shown by the server, key by key; their typing rhythm becomes the profile. */
function TypingSetup({ account, strip, onDone }: { account: AccountStatus; strip: (right: string) => JSX.Element; onDone: () => void }) {
  const tx = useTx()
  const [k, setK] = useState(account.typing_enrolled ?? 0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const s = useCopySentence()
  async function save() {
    setBusy(true); setErr(null)
    try {
      const r = await api.typingEnroll(account.user_id, s.take())
      if (r.ready) { onDone(); return }
      setK(r.enrolled); s.next()
    } catch (e) {
      if (e instanceof ApiError && e.message === 'typing_set') { onDone(); return } // finished on another visit
      const m = e instanceof ApiError ? TYPING_ERR[e.message] : undefined
      setErr(m ? tx(...m) : e instanceof ApiError && e.status === 0 ? tx('No connection. Try again.', 'Không có mạng. Thử lại.') : tx('Could not save. Try again.', 'Không lưu được. Thử lại.'))
      if (m) s.setText(''); else s.next()
    } finally { setBusy(false) }
  }
  return (
    <div className="try try-app">
      {strip(`${tx('Sentence', 'Câu')} ${Math.min(k + 1, 3)}/3`)}
      <div className="try-page">
        <h2 style={{ marginTop: 16 }}>{tx('Learn how you type', 'Học cách bạn gõ')}</h2>
        <p className="try-sub">{tx('Copy 3 short English sentences, letter by letter, as you normally type. When Innate is not sure it is you, it shows a new sentence and compares how you type it.', 'Chép lại 3 câu tiếng Anh ngắn, gõ từng chữ như bình thường (không cần bộ gõ tiếng Việt). Khi Innate chưa chắc là bạn, máy sẽ đưa một câu mới và so cách bạn gõ.')}</p>
        {s.field(tx)}
        <p className="try-err" role="alert">{err}</p>
        <button className="try-btn" disabled={busy || !s.c || !s.text.trim()} onClick={() => void save()}>{busy ? '…' : k >= 2 ? tx('Save and finish', 'Lưu và hoàn tất') : tx('Next sentence', 'Câu tiếp theo')}</button>
      </div>
    </div>
  )
}

/** Step-up after a correct PIN: copy a new sentence; its rhythm is compared with the profile. Match = the transfer goes through;
 *  one sentence: a miss locks transfers and emails a code. A sentence typed wrong or with too few keys is just typed again. */
function TypingCheck({ account, sessionId, onOk, onLocked, onMiss, bare = false }: { account: AccountStatus; sessionId: string; onOk: () => void; onLocked: (why?: LockWhy) => void; onMiss?: () => void; bare?: boolean }) {
  const tx = useTx()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const s = useCopySentence()
  async function check() {
    setBusy(true); setErr(null)
    try {
      const r = await api.typingVerify(account.user_id, sessionId, s.take())
      if (r.ok) { onOk(); return }
      if (onMiss) { onMiss(); return } // stage page: a miss ends this transfer as a hold, the account is not locked
      if (r.locked) { onLocked('phrase'); return }
      setErr(tx('The typing rhythm does not match.', 'Nhịp gõ chưa khớp.'))
      s.next()
    } catch (e) {
      if (e instanceof ApiError && e.status === 423) { onLocked(); return }
      const m = e instanceof ApiError ? TYPING_ERR[e.message] : undefined
      setErr(m ? tx(...m) : e instanceof ApiError && e.status === 0 ? tx('No connection. Try again.', 'Không có mạng. Thử lại.') : tx('Could not check. Try again.', 'Không kiểm tra được. Thử lại.'))
      if (m) s.setText(''); else s.next()
    } finally { setBusy(false) }
  }
  return (
    <div className={bare ? 'try-phrase' : 'try-page'}>
      {!bare && <h2 style={{ marginTop: 16 }}>{tx('Confirm it is you', 'Xác nhận là bạn')}</h2>}
      <p className="try-sub">{tx('Type this sentence as you normally do. Innate compares how you type it with your set-up.', 'Gõ câu này như bình thường. Innate so cách bạn gõ với lúc cài đặt.')}</p>
      {s.field(tx, true)}
      <p className="try-err" role="alert">{err}</p>
      <button className="try-btn" disabled={busy || !s.c || !s.text.trim()} onClick={() => void check()}>{busy ? '…' : tx('Confirm', 'Xác nhận')}</button>
    </div>
  )
}

const OTP_ERR: Record<string, [string, string]> = {
  otp_wrong: ['Wrong code. Try again.', 'Sai mã. Nhập lại.'],
  otp_expired: ['This code has expired. Ask for a new one.', 'Mã đã hết hạn. Hãy gửi lại mã mới.'],
  otp_exhausted: ['Too many wrong codes. Ask for a new one.', 'Nhập sai quá nhiều lần. Hãy gửi lại mã mới.'],
  otp_none: ['This code is no longer valid. Ask for a new one.', 'Mã không còn hiệu lực. Hãy gửi lại mã mới.'],
}

type LockWhy = 'pin' | 'hold' | 'phrase'
const LOCK_WHY: Record<LockWhy, [string, string]> = {
  pin: ['You entered a wrong PIN 5 times in a row.', 'Bạn đã nhập sai PIN 5 lần liên tiếp.'],
  hold: ['Innate held your last transfer as high risk.', 'Innate đã tạm giữ giao dịch vừa rồi vì rủi ro cao.'],
  phrase: ['The typing rhythm of the sentence did not match.', 'Nhịp gõ câu xác minh không khớp.'],
}

/** Transfers are locked (5 wrong PINs, a hold, or 2 sentences typed unlike the owner): a 6-digit code was emailed to the account; the right code unlocks them. The server owns the lock. */
function Unlock({ account, why, strip, onUnlocked, onReset }: { account: AccountStatus; why: LockWhy | null; strip: (right: string) => JSX.Element; onUnlocked: () => void; onReset: () => void }) {
  const tx = useTx()
  const [mustReset, setMustReset] = useState(account.pin_reset_required === true || why === 'pin') // locked by wrong PINs: the code sets a new PIN
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [wait, setWait] = useState(60) // seconds until "resend" works again (a code was just sent when the PIN locked)
  useEffect(() => {
    if (wait <= 0) return
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(id)
  }, [wait])

  async function unlock(resetPin: boolean) {
    setBusy(true); setErr(null); setInfo(null)
    try { const r = await api.pinUnlock(account.user_id, code, resetPin); if (r.pin_reset) onReset(); else onUnlocked() } catch (e) {
      if (e instanceof ApiError && e.message === 'pin_reset_required') { setMustReset(true); setErr(tx('You entered a wrong PIN 5 times: use the code to set a new PIN.', 'Bạn đã nhập sai PIN 5 lần: dùng mã để đặt mã PIN mới.')); return }
      if (e instanceof ApiError && e.status === 409 && e.message === 'PIN is not locked') { onUnlocked(); return } // already unlocked elsewhere: only this exact answer, never another 409
      const k = e instanceof ApiError ? OTP_ERR[e.message] : undefined
      setErr(k ? tx(...k) : e instanceof ApiError && e.status === 0 ? tx('No connection. Check your network.', 'Không có mạng. Kiểm tra kết nối.') : tx('Could not unlock. Try again.', 'Không mở khoá được. Thử lại.'))
      if (k) setCode('')
    } finally { setBusy(false) }
  }
  async function resend() {
    setBusy(true); setErr(null); setInfo(null)
    try {
      const r = await api.pinResend(account.user_id)
      setWait(r.resend_in_s); setCode('')
      if (r.sent) setInfo(tx('A new code was sent.', 'Đã gửi mã mới.'))
      else setErr(tx('Could not send the email. Try again in a minute.', 'Chưa gửi được email. Thử lại sau ít phút.'))
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.message === 'PIN is not locked') { onUnlocked(); return }
      if (e instanceof ApiError && e.status === 429) { setWait(60); setInfo(tx('A code was just sent. Check your inbox.', 'Vừa gửi mã xong. Hãy kiểm tra hộp thư.')) }
      else setErr(tx('Could not send the code. Try again.', 'Không gửi được mã. Thử lại.'))
    } finally { setBusy(false) }
  }

  return (
    <div className="try try-app">
      {strip(tx('Transfers locked', 'Chuyển tiền bị khoá'))}
      <div className="try-page">
        <h2 style={{ marginTop: 16 }}>{tx('Transfers temporarily locked', 'Chuyển tiền tạm thời bị khoá')}</h2>
        <p className="try-sub">{(why ?? (mustReset ? 'pin' : null)) ? tx(...LOCK_WHY[(why ?? 'pin') as LockWhy]) : tx('For your safety.', 'Vì lý do an toàn.')}{' '}{tx(`We emailed a 6-digit code to ${account.email}. Enter it to unlock (valid for 5 minutes).`,
          `Chúng tôi đã gửi mã 6 số tới ${account.email}. Nhập mã để mở khoá (hiệu lực 5 phút).`)}
          {mustReset && <> {tx('Then make up a new PIN and type it 5 to 10 times, so Innate learns its rhythm.', 'Sau đó bạn đặt mã PIN mới và gõ 5 đến 10 lần để Innate học lại nhịp.')}</>}</p>
        <label className="try-field try-code"><span>{tx('Unlock code', 'Mã mở khoá')}</span>
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} /></label>
        <p className="try-err" role="alert">{err}</p>
        <p className="try-info" role="status">{info}</p>
        <button className="try-btn" disabled={busy || code.length !== 6} onClick={() => void unlock(mustReset)}>
          {busy ? '…' : mustReset ? tx('Set a new PIN', 'Đặt mã PIN mới') : tx('Unlock', 'Mở khoá')}</button>
        {!mustReset && <button className="try-link" disabled={busy || code.length !== 6} onClick={() => void unlock(true)}>{tx('Forgot your PIN? Set a new one', 'Quên PIN? Đặt mã PIN mới')}</button>}
        <button className="try-btn ghost" disabled={busy || wait > 0} onClick={() => void resend()}>
          {wait > 0 ? tx(`Resend code (${wait}s)`, `Gửi lại mã (${wait}s)`) : tx('Resend code', 'Gửi lại mã')}</button>
      </div>
    </div>
  )
}

/** Top of the start screen: the app icon, a language switch and a way to the main Innate site.
 *  Not shown during the PIN and phrase steps, so nothing near the keypad can be tapped by accident. */
function AppBar() {
  const tx = useTx()
  const { lang, setLang } = useContext(LangContext)
  return (
    <header className="try-bar">
      {/* the logo is the home button: it opens the Overview page (the landing) */}
      <a className="try-brand" href="#/" aria-label={tx('Overview', 'Tổng quan')}><Wordmark height={26} /></a>
      <span className="try-bar-right">
        <span className="try-lang" role="group" aria-label={tx('Language', 'Ngôn ngữ')}>
          {(['vi', 'en'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={lang === k} onClick={() => setLang(k)}>{k.toUpperCase()}</button>
          ))}
        </span>
      </span>
    </header>
  )
}

/** "Add to Home Screen" tip: Android gets the browser's own install button, iPhone gets the Share-menu steps. Dismissable. */
function InstallHint() {
  const tx = useTx()
  const [, force] = useState(0)
  useEffect(() => onInstallChange(() => force((n) => n + 1)), [])
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('innate.installHint') === 'off' } catch { return false } })
  if (hidden || isInstalled()) return null
  const android = canPromptInstall()
  if (!android && !isIOS()) return null
  const close = () => { setHidden(true); try { localStorage.setItem('innate.installHint', 'off') } catch { /* private mode */ } }
  return (
    <div className="try-install" role="note">
      <AppIcon size={36} />
      <p>{android
        ? tx('Install Innate on your home screen to open it full screen, like an app.', 'Cài Innate ra màn hình chính để mở toàn màn hình như một ứng dụng.')
        : tx('To use Innate like an app: tap Share, then “Add to Home Screen”.', 'Để dùng Innate như ứng dụng: bấm Chia sẻ, rồi “Thêm vào MH chính”.')}</p>
      {android && <button className="try-install-go" onClick={() => void promptInstall()}>{tx('Install', 'Cài đặt')}</button>}
      <button className="try-install-x" onClick={close} aria-label={tx('Hide', 'Ẩn')}>×</button>
    </div>
  )
}

/** On a laptop or tablet: point to the phone with a QR code of this page. */
function PhoneGate() {
  const tx = useTx()
  const url = `${window.location.origin}${window.location.pathname}${TRY_ROUTE}`
  const local = /^(localhost|127\.|\[::1\])/.test(window.location.hostname)
  const qr = qrcode(0, 'M')
  qr.addData(url)
  qr.make()
  const n = qr.getModuleCount()
  const cells: string[] = []
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) cells.push(`M${c} ${r}h1v1h-1z`)
  return (
    <div className="try try-gate">
      <AppIcon size={56} className="try-gate-icon" />
      <h1>{tx('Open this page on your phone', 'Mở trang này trên điện thoại')}</h1>
      <p>{tx('Innate reads how you touch a phone screen, so this page only works on a touchscreen phone. Scan the code with your phone camera.',
        'Innate đọc cách bạn chạm màn hình điện thoại, nên trang này chỉ chạy trên điện thoại cảm ứng. Quét mã bằng camera điện thoại.')}</p>
      <svg className="try-qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={url} shapeRendering="crispEdges">
        <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
        <path d={cells.join('')} fill="#071A1C" />
      </svg>
      <p className="try-url">{url}</p>
      {local && <p className="try-note">{tx('This is a localhost address, which a phone cannot open. Start the dev server with --host and open the Network address it prints instead.',
        'Đây là địa chỉ localhost, điện thoại không mở được. Chạy dev server với --host rồi mở địa chỉ Network nó in ra.')}</p>}
      <a className="try-about" href="#/">{tx('Back to the Innate site', 'Về trang Innate')}</a>
    </div>
  )
}
