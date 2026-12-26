import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { reasonText, type Score, type SessionIn, type UserStatus } from './api'
import { checkMs } from './Check'
import { DEMO_ENROLL, simEnroll, simScore, type CheckKind, type DemoScore, type SimWho } from './demoSim'
import { navHistory, store } from './App'
import { useT } from './i18n'
import { isMuted, play, setMuted, unlock } from './sound'
import { STORIES, stepsOf, persona, type Act, type StoryCase } from './story'
import { StoryPanel, StoryStart } from './StoryBar'
import { FRIEND, OWNER, humanSession, rng, type Layout } from './synth'
import { T } from './ui'
import Wallet, { DEMO_PIN, ghostMs, type Account, type Ghost, type PayCtx } from './Wallet'

type L = { en: string; vi: string }
interface Attempt { id: string; who: L; ctx: PayCtx; score: DemoScore; at: Date }

// Used until the wallet has measured its keys; offsets are relative to the key, so scores do not depend on it.
const DEFAULT_LAYOUT: Layout = Object.fromEntries(
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((k, i) => [k, { cx: 70 + (i % 3) * 96, cy: 420 + Math.floor(i / 3) * 64, w: 88, h: 56 }]),
)
const STORY_SEED = 2 // fixed seed so the synthetic taps replay the same way every run
const LOGIN: PayCtx = { recipient: '', recipient_is_new: false, amount: 0 } // a login, not a transfer
const READ_MS = 2600 // time to read the sign-in result before the transfer starts
const TYPING = Array.from({ length: 13 }, () => 160) // ms per digit of an account number typed by hand
type Pay = PayCtx & { id: string; account?: Account }
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms))
const CASES = Object.keys(STORIES) as StoryCase[]
const newId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`

const WHO: Record<SimWho, L> = {
  ownerLogin: { en: 'Hà signs in with the PIN', vi: 'Hà đăng nhập bằng PIN' },
  owner: { en: 'Hà (owner)', vi: 'Hà (chủ ví)' },
  friendLogin: { en: 'Bảo signs in with the PIN', vi: 'Bảo đăng nhập bằng PIN' },
  friend: { en: 'Bảo, if he had got in', vi: 'Bảo, giả sử đã vào được' },
  bot: { en: 'Malware', vi: 'Mã độc' },
  coached: { en: 'Hà, on a scam call', vi: 'Hà, đang bị gọi lừa' },
}

/** The line shown on the wallet while a replay plays */
const GHOST: Record<SimWho, L> = {
  ownerLogin: { en: 'Hà types her PIN as always…', vi: 'Hà gõ PIN như mọi ngày…' },
  owner: { en: 'No PIN this time', vi: 'Lần này không hỏi PIN' },
  friendLogin: { en: 'Bảo types the PIN he saw…', vi: 'Bảo gõ mã PIN đã nhìn lén…' },
  friend: { en: 'Suppose Bảo had got in…', vi: 'Giả sử Bảo đã vào được…' },
  bot: { en: 'Malware fills the account by itself…', vi: 'Mã độc tự điền số tài khoản…' },
  coached: { en: 'Hà types the account read to her…', vi: 'Hà gõ số tài khoản được đọc cho…' },
}

export default function Demo({ storyCase }: { storyCase: StoryCase | null }) {
  const story = storyCase !== null
  const STEPS = storyCase ? stepsOf(storyCase) : []
  const { t, lang, money, pct } = useT()
  const tx = (x: L) => x[lang]

  const [userId, setUserId] = useState(() => {
    if (story) return newId('story')
    const saved = store.get('innate.user')
    if (saved) return saved
    const id = newId('web'); store.set('innate.user', id); return id
  })
  // the wallet demo starts with Hà's rhythm already set (02/12): the visitor only watches the malware and the thief try it
  const ready = (id: string): UserStatus => ({ user_id: id, enrolled_sessions: story ? 0 : DEMO_ENROLL, template_ready: !story })
  const [status, setStatus] = useState<UserStatus>(() => ready(userId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<L | null>(null)
  const [outcome, setOutcome] = useState<DemoScore | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [ghost, setGhost] = useState<Ghost | null>(null)
  const layout = useRef<Layout | null>(null)
  const onLayout = useCallback((l: Layout) => { layout.current = l }, [])
  const statusRef = useRef(status)
  statusRef.current = status

  const mum = (): Pay => ({ id: 'me', recipient: tx({ en: 'Mum', vi: 'Mẹ' }), recipient_is_new: false, amount: 500_000 })
  const stranger = (amount: number, account: Account): Pay => ({ id: 'new', account, recipient: tx({ en: 'New recipient', vi: 'Người nhận mới' }), recipient_is_new: true, amount })

  function fail(e: unknown) {
    setError({ en: `Demo error: ${(e as Error).message}`, vi: `Lỗi demo: ${(e as Error).message}` })
  }

  // static demo: nothing leaves the browser (demoSim.ts); the live scoring is on Try it (#/try)
  // `ok` is false once the story step that started the call has been left: the late result is then dropped
  async function enrollWith(_s: SessionIn, ok = () => true) {
    await sleep(150)
    if (!ok()) return
    const next = simEnroll(statusRef.current)
    statusRef.current = next
    setStatus(next)
  }
  async function score(key: SimWho, ctx: PayCtx, ok = () => true) {
    await sleep(300)
    if (!ok()) return null
    const sc = simScore(key, ctx.recipient_is_new)
    setOutcome(sc)
    setAttempts((a) => [{ id: sc.session_id, who: WHO[key], ctx, score: sc, at: new Date() }, ...a].slice(0, 12))
    play(sc.action === 'allow' ? 'focus' : 'duplicate')
    return sc
  }
  async function guarded(fn: () => Promise<unknown>) {
    setBusy(true); setError(null)
    try { await fn() } catch (e) { fail(e) } finally { setBusy(false) }
  }

  // replay a synthetic sign-in or transfer on the wallet
  const ghostId = useRef(0)
  async function replay(g: Omit<Ghost, 'id'>) {
    setOutcome(null)
    setGhost({ id: ++ghostId.current, ...g })
    await sleep(ghostMs(g))
  }
  const lay = () => layout.current ?? DEFAULT_LAYOUT
  /** The door: three failed face scans, then the PIN, scored once */
  const door = (s: SessionIn, label: L): Omit<Ghost, 'id'> => ({ taps: s.pin_taps, label, login: true })
  /** The vault: the account and the amount. No PIN is asked again, so there are no taps to score. */
  const vault = (p: Pay, label: L): Omit<Ghost, 'id'> => ({ taps: [], label, pay: { recipient: p.id, amount: p.amount, account: p.account } })

  const botAttack = () => guarded(async () => {
    const ctx = stranger(9_000_000, { bank: 'vcb', acct: '0071000123456' }) // written straight into the field, no keys
    await replay(vault(ctx, GHOST.bot))
    await score('bot', ctx)
    setGhost(null)
  })
  const friendTry = () => guarded(async () => {
    await replay(door(humanSession(userId, DEMO_PIN, lay(), FRIEND, rng(Date.now() % 100000)), GHOST.friendLogin))
    await score('friendLogin', LOGIN)
    setGhost(null)
  })
  const ownerTry = () => guarded(async () => {
    await replay(door(humanSession(userId, DEMO_PIN, lay(), OWNER, rng(Date.now() % 100000)), GHOST.ownerLogin))
    await score('ownerLogin', LOGIN)
    await sleep(READ_MS)
    const ctx = mum()
    await replay(vault(ctx, GHOST.owner))
    await score('owner', ctx)
    setGhost(null)
  })
  const coachedPay = () => guarded(async () => {
    const ctx = stranger(9_000_000, { bank: 'mb', acct: '0680112233445', typing: TYPING })
    await replay(vault(ctx, GHOST.coached))
    await score('coached', ctx)
    setGhost(null)
  })
  const resetUser = () => {
    const id = newId('web'); store.set('innate.user', id)
    setUserId(id); setStatus(ready(id)); setOutcome(null); setAttempts([]); setError(null)
  }

  // ===== story =====
  const [started, setStarted] = useState(!story)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false) // the case is over: offer the other one
  const [step, setStep] = useState(0)
  const [muted, setMutedState] = useState(isMuted())
  const [acting, setActing] = useState(false)
  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }
  const goto = useCallback((n: number) => setStep(Math.max(0, Math.min(STEPS.length - 1, n))), [])

  // seeded sessions, generated once in a fixed order so every run scores the same
  const seq = useMemo(() => {
    const g = rng(STORY_SEED)
    const l = DEFAULT_LAYOUT
    return {
      enroll: Array.from({ length: DEMO_ENROLL }, () => humanSession(userId, DEMO_PIN, l, OWNER, g)),
      owner: humanSession(userId, DEMO_PIN, l, OWNER, g),
      friend: humanSession(userId, DEMO_PIN, l, FRIEND, g),
    }
  }, [userId])

  // the story sets the rhythm set-up itself on every step: not done before the set-up step, done after it
  const enrollAt = STEPS.findIndex((x) => x.act === 'enroll')
  function setEnrolled(n: number) {
    const st = { user_id: userId, enrolled_sessions: n, template_ready: n >= DEMO_ENROLL }
    statusRef.current = st; setStatus(st)
  }
  async function ensureEnrolled(show: boolean, ok = () => true) {
    for (let i = statusRef.current.enrolled_sessions; i < DEMO_ENROLL && !statusRef.current.template_ready && ok(); i++) {
      if (show) await replay({ taps: seq.enroll[i].pin_taps, label: { en: `Hà sets her rhythm · ${i + 1}/${DEMO_ENROLL}`, vi: `Hà đặt nhịp · ${i + 1}/${DEMO_ENROLL}` } })
      if (!ok()) return
      await enrollWith(seq.enroll[i], ok)
      if (!ok()) return
      statusRef.current = { ...statusRef.current, enrolled_sessions: i + 1 }
    }
  }

  useEffect(() => {
    if (!story || !started) return
    play(STEPS[step].cue)
    const act = STEPS[step].act
    // Every step starts from the same phone state, whichever step came before (playing on, Back, or a jump from the
    // step names), so nothing from another step shows here and nothing runs backwards:
    //   before the set-up step: not set up yet  ·  the set-up step: starts from 0 and replays Hà's 5 entries
    //   after it: already set up, the wallet on its home screen  ·  a transfer step: plays its own transfer
    setOutcome(null); setGhost(null)
    setEnrolled(enrollAt >= 0 && step <= enrollAt ? 0 : DEMO_ENROLL)
    // Leaving the step (Next, Back, a step name) cancels its action: nothing it was still doing reaches the next step, and the
    // story timer is not left waiting for an action that will never end (it froze the story before).
    let alive = true
    const ok = () => alive
    const run = async (fn: () => Promise<void>) => {
      setActing(true); setError(null)
      try { await fn() } catch (e) { if (alive) fail(e) } finally { if (alive) { setActing(false); setGhost(null) } }
    }
    const scene = (...legs: [SimWho, Omit<Ghost, 'id'>, PayCtx][]) => run(async () => {
      await sleep(400)
      for (const [i, [who, g, ctx]] of legs.entries()) {
        if (i) await sleep(READ_MS)
        if (!alive) return
        await replay(g)
        const sc = alive ? await score(who, ctx, ok) : null
        if (sc) await sleep(checkMs(sc.check)) // the question, the face scan or the dialogue play before the step may end
      }
    })
    const bao = stranger(2_000_000, { bank: 'agr', acct: '2151000088776', typing: TYPING })
    const mule = stranger(9_000_000, { bank: 'vcb', acct: '0071000123456' })
    const read = stranger(9_000_000, { bank: 'mb', acct: '0680112233445', typing: TYPING })
    if (act === 'enroll') run(() => ensureEnrolled(true, ok))
    else if (act === 'owner') scene(['ownerLogin', door(seq.owner, GHOST.ownerLogin), LOGIN], ['owner', vault(mum(), GHOST.owner), mum()])
    else if (act === 'bot') scene(['bot', vault(mule, GHOST.bot), mule])
    else if (act === 'login') scene(['friendLogin', door(seq.friend, GHOST.friendLogin), LOGIN])
    else if (act === 'friend') scene(['friend', vault(bao, GHOST.friend), bao])
    else if (act === 'coached') scene(['coached', vault(read, GHOST.coached), read])
    return () => { alive = false; setActing(false); setGhost(null) }
  }, [step, started]) // eslint-disable-line react-hooks/exhaustive-deps

  const mode = status.template_ready ? 'pay' : 'enroll'

  return (
    <div className={`ws wrap demo ${story ? 'is-story' : ''}`} lang={lang}>
      <div className="ws-head">
        <div>
          <span className="chip sim"><T k="simulated" /></span>
          <h1>{storyCase ? tx(STORIES[storyCase].title) : tx({ en: 'Try the demo wallet', vi: 'Tự thử ví demo' })}</h1>
          <p className="muted">{story
            ? tx({ en: 'Static walkthrough with example decisions; nothing is sent. Live scoring runs in the phone app.', vi: 'Minh hoạ tĩnh với quyết định mẫu, không gửi dữ liệu. Chấm điểm thật chạy trên app điện thoại.' })
            : tx({ en: 'Hà’s rhythm is already set. Press a case on the right to see who is holding the phone and which check Innate picks. Everything here is simulated.', vi: 'Nhịp của Hà đã được đăng ký sẵn. Bấm một trường hợp bên phải để xem ai đang cầm máy và Innate chọn cách kiểm tra nào. Mọi thứ ở đây đều là mô phỏng.' })}</p>
        </div>
        <div className="row">
          {CASES.filter((c) => c !== storyCase).map((c) => <a key={c} className="btn ghost small" href={`#/demo?story=${c}`}>{tx(STORIES[c].title)}</a>)}
          {story && <a className="btn ghost small" href="#/demo">{tx({ en: 'Try it myself', vi: 'Tự thử' })}</a>}
        </div>
      </div>


      <div className="demo-grid">
        <div className="demo-phone">
          <Wallet mode={mode} enrollStep={Math.min(status.enrolled_sessions + 1, DEMO_ENROLL)} busy={busy || (acting && !ghost)} outcome={outcome} ghost={ghost}
            onLayout={onLayout} onPin={() => {}} onDone={() => setOutcome(null)} viewOnly scene={story ? step : undefined} />
        </div>

        <div className="demo-side">
          {error && <p className="callout strong" role="alert">{tx(error)}</p>}
          {story ? (
            <StoryPanel storyCase={storyCase!} step={step} goto={goto} playing={playing} setPlaying={setPlaying} muted={muted} toggleMute={toggleMute}
              hold={acting} started={started} onExit={() => { window.location.hash = '#/demo?choose=1' }} onDone={() => setEnded(true)}>
              <StoryDetail act={STEPS[step].act} outcome={outcome} enrolled={status.enrolled_sessions} sample={seq.owner} busy={acting} paying={!!ghost?.pay} onNext={() => goto(step + 1)} />
            </StoryPanel>
          ) : <>
          <section className="box" aria-live="polite">
            <div className="box-head">
              <h2>{tx({ en: 'Innate decision', vi: 'Quyết định của Innate' })}</h2>
              {outcome && <span className={`status ${outcome.action === 'allow' ? 'matched' : outcome.action === 'step_up' ? 'sent' : 'discrepancy'}`}>{t(`act_${outcome.action}`)}</span>}
            </div>
            {outcome ? (
              <>
                <Scores o={outcome} />
                {outcome.reasons.length > 0 && <ul className="pills reasons">{outcome.reasons.map((r) => <li key={r}>{reasonText(r, lang)}</li>)}</ul>}
                <p className="pretty">{tx(outcome.why)}</p>
                <p className="muted mini mono">session {outcome.session_id}</p>
              </>
            ) : (
              <p className="muted">{status.template_ready
                ? tx({ en: 'Press a case to see how Innate scores it.', vi: 'Bấm một trường hợp để xem Innate chấm điểm thế nào.' })
                : tx({ en: `Rhythm ${status.enrolled_sessions}/${DEMO_ENROLL}. Type the PIN on the wallet as you normally would.`, vi: `Đặt nhịp ${status.enrolled_sessions}/${DEMO_ENROLL}. Gõ PIN trên ví như bình thường.` })}</p>
            )}
          </section>

          {(
            <section className="box">
              <div className="box-head"><h2>{tx({ en: 'Who is holding the phone?', vi: 'Ai đang cầm máy?' })}</h2><span className="chip sim"><T k="simulated" /></span></div>
              <p className="muted">{tx({ en: 'The wallet opens with a face scan. If it fails three times the app asks for the PIN, and Innate scores that one entry. The score then stays with the session: a transfer asks for no PIN, it adds the context the app sends. Static demo: the decisions are illustrative and no VNPT service is called.', vi: 'Ví mở bằng khuôn mặt. Quét ba lần không được thì app hỏi PIN, và Innate chấm đúng lần nhập đó. Điểm đi theo phiên: lúc chuyển tiền không hỏi PIN nữa mà cộng thêm bối cảnh do app gửi. Bản demo tĩnh: quyết định là ví dụ minh hoạ, chưa gọi dịch vụ VNPT nào.' })}</p>
              <p style={{ marginTop: 12 }}><b>{tx({ en: 'The owner', vi: 'Chủ ví' })}</b></p>
              <p className="muted mini">{tx({ en: 'Hà’s face scan fails, she types her PIN as always, then pays her mum. Expected: in, one OTP, sent.', vi: 'Hà quét mặt không được, gõ PIN như mọi ngày rồi chuyển cho mẹ. Kỳ vọng: vào ví, một mã OTP, tiền đi.' })}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost small" onClick={ownerTry} disabled={busy || !!ghost || !status.template_ready}>{tx({ en: 'Hà signs in and pays', vi: 'Hà đăng nhập và chuyển tiền' })}</button>
              </div>
              <p style={{ marginTop: 16 }}><b>{tx({ en: 'Case 1 · Android hijacked remotely', vi: 'Trường hợp 1 · Android bị chiếm từ xa' })}</b></p>
              <p className="muted mini">{tx({ en: 'Hà signs in with her face, then malware fills in a transfer by itself. Expected: the app reports remote control, so hold and pass to staff.', vi: 'Hà vào ví bằng khuôn mặt, rồi mã độc tự điền lệnh chuyển. Kỳ vọng: app báo máy bị điều khiển, tạm giữ và chuyển nhân viên.' })}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn small" onClick={botAttack} disabled={busy || !!ghost}>{tx({ en: 'Malware sends money', vi: 'Mã độc chuyển tiền' })}</button>
              </div>
              <p style={{ marginTop: 16 }}><b>{tx({ en: 'Case 2 · Phone stolen', vi: 'Trường hợp 2 · Bị trộm điện thoại' })}</b></p>
              <p className="muted mini">{tx({ en: 'The thief’s face fails, so he signs in with the PIN he saw. Expected: not the owner’s rhythm, a question the owner chose, no match, staff. The guided case also shows what happens if he had got in.', vi: 'Kẻ trộm quét mặt không được nên nhập PIN đã nhìn lén. Kỳ vọng: không đúng nhịp chủ ví, bị hỏi câu chủ ví đã tự chọn, không khớp, gặp nhân viên. Câu chuyện có hướng dẫn cho xem thêm: giả sử hắn vào được thì sao.' })}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost small" onClick={friendTry} disabled={busy || !!ghost || !status.template_ready}>{tx({ en: 'Thief who knows the PIN', vi: 'Kẻ trộm biết PIN thử' })}</button>
              </div>
              <p style={{ marginTop: 16 }}><b>{tx(STORIES.coached.title)}</b></p>
              <p className="muted mini">{tx({ en: 'Hà herself sends the money while a fake officer is on the phone. Expected: the right person under pressure, so the assistant asks.', vi: 'Chính Hà chuyển tiền trong lúc “công an” giả đang gọi. Kỳ vọng: đúng người nhưng bị dẫn dắt, trợ lý hỏi vài câu.' })}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost small" onClick={coachedPay} disabled={busy || !!ghost || !status.template_ready}>{tx({ en: 'Hà on a scam call', vi: 'Hà đang bị gọi lừa' })}</button>
              </div>
            </section>
          )}

          <section className="box">
            <div className="box-head">
              <h2>{tx({ en: 'Account', vi: 'Tài khoản' })}</h2>
              {<button className="btn ghost small" onClick={resetUser} disabled={busy}>{tx({ en: 'Start over', vi: 'Làm lại từ đầu' })}</button>}
            </div>
            <p className="muted mono mini">{userId}</p>
            <p className="muted">{status.template_ready
              ? tx({ en: 'Rhythm enrolled and locked.', vi: 'Đã đăng ký nhịp và khoá mẫu chuẩn.' })
              : tx({ en: `Rhythm ${status.enrolled_sessions}/${DEMO_ENROLL}`, vi: `Đã đặt nhịp ${status.enrolled_sessions}/${DEMO_ENROLL}` })}</p>
            {attempts.length > 0 && (
              <div className="table-scroll" style={{ marginTop: 12 }}>
                <table className="mini">
                  <thead><tr><th>{tx({ en: 'Who', vi: 'Ai' })}</th><th className="n">{tx({ en: 'Amount', vi: 'Số tiền' })}</th><th>{tx({ en: 'Decision', vi: 'Quyết định' })}</th></tr></thead>
                  <tbody>{attempts.map((a) => (
                    <tr key={a.id}><td>{tx(a.who)}</td><td className="n">{a.ctx === LOGIN ? tx({ en: 'login', vi: 'đăng nhập' }) : money(a.ctx.amount)}</td><td>{t(`act_${a.score.action}`)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
          </>}
        </div>
      </div>

      {story && !started && (
        <StoryStart storyCase={storyCase!} onStart={(auto) => {
          unlock(); setStarted(true); setStep(0); setPlaying(auto)
        }} onClose={() => {
          // closed without choosing = not now: go back to the page they came from (the landing when the story was opened directly)
          if (navHistory.count > 0) window.history.back()
          else window.location.hash = '#/'
        }} />
      )}
      {story && ended && (() => {
        const other = CASES[(CASES.indexOf(storyCase!) + 1) % CASES.length]
        return (
          <div className="modal-c story-start" onClick={(e) => { if (e.target === e.currentTarget) setEnded(false) }}>
            <div className="modal start-card" role="dialog" aria-modal="true" aria-labelledby="end-title">
              <h2 id="end-title">{tx({ en: 'Want to see the next case?', vi: 'Bạn có muốn xem trường hợp tiếp theo?' })}</h2>
              <p className="muted">{STORIES[other].title[lang]}</p>
              <div className="row">
                <a className="btn" autoFocus href={`#/demo?story=${other}`}>{tx({ en: 'Yes, watch it', vi: 'Có, xem tiếp' })}</a>
                <button className="btn ghost" onClick={() => setEnded(false)}>{tx({ en: 'No, thanks', vi: 'Không, cảm ơn' })}</button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

/** The score from the door and the risk at this moment. Signing in by face leaves no PIN score, and the demo says so instead of showing a number. */
function Scores({ o }: { o: DemoScore }) {
  const { t, lang, pct } = useT()
  return (
    <div className="meters">
      {o.pin ? <>
        <Meter label={t('humanScore')} v={o.human_score} text={pct(o.human_score)} />
        <Meter label={t('ownerMatch')} v={o.owner_match ?? 0} text={pct(o.owner_match)} />
      </> : <p className="muted mini">{lang === 'en' ? 'Signed in by face: no PIN score, only the context.' : 'Vào bằng khuôn mặt: không có điểm PIN, chỉ có bối cảnh.'}</p>}
      <Meter label={t('riskScore')} v={o.risk_score} text={pct(o.risk_score)} danger />
    </div>
  )
}

function Meter({ label, v, text, danger }: { label: string; v: number; text: string; danger?: boolean }) {
  return (
    <div className={`meter ${danger ? 'danger' : ''}`}>
      <span className="meter-label">{label}</span>
      <span className="meter-track"><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></span>
      <b className="meter-val">{text}</b>
    </div>
  )
}

const NEXT: Record<CheckKind, L> = {
  enter: { en: 'She is in. The score travels with the session to the transfer.', vi: 'Vào ví. Điểm đi theo phiên tới lúc chuyển tiền.' },
  question: { en: 'A question the owner chose (VNPT SmartBot, simulated); Innate checks the answer and the rhythm. Both right: in, marked “once suspected”. One right: copy a sentence. Neither: staff.', vi: 'Hỏi câu chủ ví đã tự chọn (VNPT SmartBot, mô phỏng), Innate xét đáp án và nhịp gõ. Đúng cả hai thì vào, mang dấu “từng bị nghi”. Đúng một thì chép thêm một câu. Sai cả hai thì gặp nhân viên.' },
  otp: { en: 'The wallet’s own OTP, then the money goes. No PIN is asked again.', vi: 'Mã OTP sẵn có của ví, rồi tiền đi. Không hỏi lại PIN.' },
  face: { en: 'Face check (VNPT eKYC, simulated): a live person, face not covered, compared with the owner’s registered photo. No match: held for staff.', vi: 'Quét khuôn mặt (VNPT eKYC, mô phỏng): người thật, không che mặt, rồi so với ảnh chủ ví đã đăng ký. Không khớp thì giữ lại cho nhân viên.' },
  dialogue: { en: 'The assistant asks (VNPT SmartBot, read aloud by SmartVoice, simulated). Fixed rules read the answers: two warning signs hold the money. The AI never decides.', vi: 'Trợ lý hỏi (VNPT SmartBot, SmartVoice đọc câu hỏi, mô phỏng). Luật cố định xét câu trả lời: hai dấu hiệu đáng ngờ thì giữ tiền. AI không tự quyết định.' },
  staff: { en: 'The transfer is held and a case opens for bank staff, who contact Hà another way.', vi: 'Lệnh được giữ lại và mở hồ sơ cho nhân viên ngân hàng, họ liên hệ Hà qua kênh khác.' },
}
const STATUS: Record<Score['action'], string> = { allow: 'matched', step_up: 'sent', hold: 'discrepancy' }

/** What Innate sees or does on this story step, in one frame of the same height on every step. */
function StoryDetail({ act, outcome, enrolled, sample, busy, paying, onNext }: { act: Act; paying: boolean; outcome: DemoScore | null; enrolled: number; sample: SessionIn; busy: boolean; onNext: () => void }) {
  const { t, lang } = useT()
  const [denied, setDenied] = useState(false) // malware step: Hà tapped Deny (this block is remounted on every step)
  const tx = (x: L) => x[lang]
  const head = (h: L, tag?: ReactNode) => <div className="sp-dhead"><h3>{tx(h)}</h3>{tag}</div>
  const note = (x: L) => <p className="sp-note">{tx(x)}</p>
  if (act === 'sdk') {
    const tap = sample.pin_taps[0]
    const facts: [L, string][] = [
      [{ en: 'Key', vi: 'Phím' }, String(tap.key)],
      [{ en: 'Pressed at', vi: 'Nhấn lúc' }, `${Math.round(tap.t_down)} ms`],
      [{ en: 'Released at', vi: 'Nhả lúc' }, `${Math.round(tap.t_up)} ms`],
      [{ en: 'Held for', vi: 'Giữ trong' }, `${Math.round(tap.t_up - tap.t_down)} ms`],
      [{ en: 'Finger at', vi: 'Ngón tay chạm' }, `x ${Math.round(tap.x)} · y ${Math.round(tap.y)}`],
      [{ en: 'Key centre', vi: 'Tâm phím' }, `x ${Math.round(tap.key_cx)} · y ${Math.round(tap.key_cy)}`],
    ]
    return <>
      {head({ en: 'One tap, as sent to the API', vi: 'Một cú chạm gửi lên API' }, <span className="chip">SessionIn</span>)}
      <dl className="sp-facts">{facts.map(([k, v]) => <div key={k.en}><dt>{tx(k)}</dt><dd>{v}</dd></div>)}</dl>
      {note({ en: 'Times in milliseconds, positions in screen pixels. Swipes and the time on each screen are sent too.', vi: 'Thời gian tính bằng mili giây, vị trí bằng pixel màn hình. Kèm các lần vuốt và thời gian dừng ở mỗi màn hình.' })}
    </>
  }
  if (act === 'enroll') {
    const done = enrolled >= DEMO_ENROLL
    return <>
      {head({ en: 'Rhythm set-up', vi: 'Đặt nhịp' }, <span className={`status ${done ? 'matched' : 'sent'}`}>{enrolled}/{DEMO_ENROLL}</span>)}
      <div className="sp-dots" aria-label={`${enrolled}/${DEMO_ENROLL}`}>{Array.from({ length: DEMO_ENROLL }, (_, i) => <i key={i} className={i < enrolled ? 'on' : ''} />)}</div>
      <ul className="sp-learn">
        <li>{tx({ en: 'How long each key is held', vi: 'Giữ mỗi phím bao lâu' })}</li>
        <li>{tx({ en: 'The gaps between keys', vi: 'Nghỉ bao lâu giữa hai phím' })}</li>
        <li>{tx({ en: 'Where the finger lands', vi: 'Ngón tay chạm lệch về đâu' })}</li>
      </ul>
      {note(done
        ? { en: 'The rhythm is locked. The wallet also keeps the face photo Hà agreed to register, for when Innate is unsure.', vi: 'Mẫu nhịp đã khoá. Ví cũng giữ ảnh khuôn mặt Hà đã đồng ý đăng ký, dùng khi Innate chưa chắc.' }
        : { en: 'Each entry is one sample of Hà’s rhythm.', vi: 'Mỗi lần gõ là một mẫu nhịp của Hà.' })}
    </>
  }
  if (act === 'owner' || act === 'login' || act === 'bot' || act === 'friend' || act === 'coached') {
    if (!outcome) return <>
      {head({ en: 'Innate decision', vi: 'Quyết định của Innate' })}
      <p className="sp-wait">{busy ? act === 'login' || (act === 'owner' && !paying) ? tx({ en: 'The face scan fails, so the app asks for the PIN. Innate scores that entry.', vi: 'Quét mặt không được nên app hỏi PIN. Innate chấm lần nhập đó.' }) : tx({ en: 'The transfer is being filled in. No PIN here: the score of the session meets the context.', vi: 'Đang nhập lệnh chuyển. Không hỏi PIN: điểm của phiên được cộng với bối cảnh.' }) : ''}</p>
    </>
    return <>
      {head({ en: 'Innate decision', vi: 'Quyết định của Innate' }, <span className={`status ${STATUS[outcome.action]}`}>{t(`act_${outcome.action}`)}</span>)}
      <Scores o={outcome} />
      {outcome.reasons.length > 0 && <ul className="pills reasons">{outcome.reasons.map((r) => <li key={r}>{reasonText(r, lang)}</li>)}</ul>}
      <p className="sp-next"><b>{tx({ en: 'Then: ', vi: 'Tiếp theo: ' })}</b>{tx(NEXT[outcome.check])}</p>
    </>
  }
  if (act === 'malware-setup') {
    return <>
      {head({ en: 'The fake app asks', vi: 'Ứng dụng giả xin quyền' }, <span className="chip sim"><T k="simulated" /></span>)}
      <div className="perm">
        <b>{tx({ en: 'Allow “Public Services ID” to control your device?', vi: 'Cho phép “Dịch vụ công ID” điều khiển thiết bị?' })}</b>
        <ul>
          <li>{tx({ en: 'View and control screen', vi: 'Xem và điều khiển màn hình' })}</li>
          <li>{tx({ en: 'View and perform actions', vi: 'Xem và thực hiện thao tác' })}</li>
        </ul>
        <div className="row">
          <button type="button" className="btn ghost small" aria-pressed={denied} onClick={() => { play('click'); setDenied(true) }}>{tx({ en: 'Deny', vi: 'Từ chối' })}</button>
          <button type="button" className="btn small" onClick={() => { play('click'); onNext() }}>{tx({ en: 'Allow', vi: 'Cho phép' })}</button>
        </div>
      </div>
      {note(denied
        ? { en: 'Denied: the malware cannot tap for Hà. In this story she tapped Allow: press it to see what happens next.', vi: 'Từ chối thì mã độc không bấm thay Hà được. Trong câu chuyện này Hà đã bấm Cho phép: bấm thử để xem chuyện gì xảy ra.' }
        : { en: 'Banking malware such as RedHook and Gigabud uses this permission to tap on the victim’s behalf.', vi: 'Mã độc ngân hàng như RedHook, Gigabud dùng quyền này để bấm thay nạn nhân.' })}
    </>
  }
  if (act === 'steal') {
    return <>
      {head({ en: 'What Bảo has', vi: 'Bảo có gì' })}
      <ul className="sp-rows">
        <li><span className="status matched">{tx({ en: 'Has', vi: 'Có' })}</span>{tx({ en: 'Hà’s phone and her PIN (he watched her type it)', vi: 'điện thoại và mã PIN của Hà (nhìn Hà gõ)' })}</li>
        <li><span className="status discrepancy">{tx({ en: 'Lacks', vi: 'Không có' })}</span>{tx({ en: 'her touch rhythm: hold times, key gaps, where her finger lands', vi: 'nhịp chạm của Hà: thời gian giữ phím, khoảng nghỉ, chỗ ngón tay chạm' })}</li>
        <li><span className="status discrepancy">{tx({ en: 'Lacks', vi: 'Không có' })}</span>{tx({ en: 'Hà’s face', vi: 'khuôn mặt của Hà' })}</li>
      </ul>
      {note({ en: 'Innate scores the PIN once, at sign-in. The transfer asks for no PIN; it uses that score.', vi: 'Innate chấm PIN một lần, lúc đăng nhập. Lúc chuyển tiền không hỏi PIN nữa mà dùng lại điểm đó.' })}
    </>
  }
  if (act === 'call') {
    return <>
      {head({ en: 'What the usual checks see', vi: 'Các lớp kiểm tra thường thấy gì' })}
      <ul className="sp-rows">
        <li><span className="status matched">{tx({ en: 'Right', vi: 'Đúng' })}</span>{tx({ en: 'phone, PIN and face: it really is Hà', vi: 'điện thoại, mã PIN và khuôn mặt: đúng là Hà' })}</li>
        <li><span className="status matched">{tx({ en: 'Right', vi: 'Đúng' })}</span>{tx({ en: 'touch rhythm: her own hand types', vi: 'nhịp chạm: chính tay Hà gõ' })}</li>
        <li><span className="status discrepancy">{tx({ en: 'Odd', vi: 'Lạ' })}</span>{tx({ en: 'a call in progress, a new recipient, a large amount', vi: 'đang có cuộc gọi, người nhận mới, số tiền lớn' })}</li>
      </ul>
      {note({ en: 'The call and the recipient are signals from the bank app, not from the touch rhythm.', vi: 'Cuộc gọi và người nhận là tín hiệu từ ứng dụng ngân hàng, không phải từ nhịp chạm.' })}
    </>
  }
  if (act === 'policy') {
    return <>
      {head({ en: 'One check per cause', vi: 'Mỗi nguyên nhân một cách kiểm tra' }, <span className="chip">{persona('lananh').name}</span>)}
      <ul className="sp-rows">
        <li><span className="status matched">{t('act_allow')}</span>{tx({ en: 'clean sign-in, usual transfer: the wallet’s OTP', vi: 'vào đúng nhịp, giao dịch quen: chỉ mã OTP của ví' })}</li>
        <li><span className="status sent">{t('act_step_up')}</span>{tx({ en: 'maybe someone else: a self-chosen question at sign-in, a face check at the transfer', vi: 'nghi người khác: hỏi câu tự chọn lúc đăng nhập, quét mặt lúc chuyển' })}</li>
        <li><span className="status sent">{t('act_step_up')}</span>{tx({ en: 'maybe under pressure: the assistant asks', vi: 'nghi bị dẫn dắt: trợ lý hỏi vài câu' })}</li>
        <li><span className="status discrepancy">{t('act_hold')}</span>{tx({ en: 'maybe a machine: stopped, staff contact the owner', vi: 'nghi là máy: dừng lại, nhân viên liên hệ chủ ví' })}</li>
      </ul>
      {note({ en: 'Innate recommends, the wallet decides. Thresholds can be set per wallet.', vi: 'Innate đề xuất, ví quyết định. Ngưỡng chỉnh được theo từng ví.' })}
    </>
  }
  return null
}
