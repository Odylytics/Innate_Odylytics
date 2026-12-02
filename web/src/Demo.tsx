import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { explanationText, reasonText, type Score, type SessionIn, type UserStatus } from './api'
import { DEMO_ENROLL, simEnroll, simScore, type SimWho } from './demoSim'
import { navHistory, store } from './App'
import type { Recorder } from './capture'
import { useT } from './i18n'
import { isMuted, play, setMuted, unlock } from './sound'
import { STORIES, stepsOf, persona, type Act, type PersonaId, type StoryCase } from './story'
import { StoryPanel, StoryStart } from './StoryBar'
import { FRIEND, OWNER, botSession, humanSession, rng, withAccount, type Layout } from './synth'
import { T, Tx } from './ui'
import Wallet, { DEMO_PIN, type Account, type Ghost, type PayCtx } from './Wallet'

type L = { en: string; vi: string }
interface Attempt { id: string; who: L; ctx: PayCtx; score: Score; at: Date }

// Used until the wallet has measured its keys; offsets are relative to the key, so scores do not depend on it.
const DEFAULT_LAYOUT: Layout = Object.fromEntries(
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((k, i) => [k, { cx: 70 + (i % 3) * 96, cy: 420 + Math.floor(i / 3) * 64, w: 88, h: 56 }]),
)
const STORY_SEED = 2 // fixed seed so the synthetic taps replay the same way every run
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms))
const newId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`

const WHO: Record<'you' | 'owner' | 'friend' | 'bot', L> = {
  you: { en: 'You', vi: 'Bạn' },
  owner: { en: 'Hà (owner)', vi: 'Hà (chủ ví)' },
  friend: { en: 'Bảo (knows the PIN)', vi: 'Bảo (biết PIN)' },
  bot: { en: 'Malware', vi: 'Mã độc' },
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
  const [outcome, setOutcome] = useState<Score | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [ghost, setGhost] = useState<Ghost | null>(null)
  const layout = useRef<Layout | null>(null)
  const onLayout = useCallback((l: Layout) => { layout.current = l }, [])
  const statusRef = useRef(status)
  statusRef.current = status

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
  async function scoreWith(_s: SessionIn, ctx: PayCtx, who: L, ok = () => true) {
    await sleep(300)
    if (!ok()) return null
    const key = (Object.keys(WHO) as SimWho[]).find((k) => WHO[k] === who) ?? 'you'
    const sc = simScore(key, ctx.recipient_is_new)
    setOutcome(sc)
    setAttempts((a) => [{ id: sc.session_id, who, ctx, score: sc, at: new Date() }, ...a].slice(0, 12))
    play(sc.action === 'allow' ? 'focus' : 'duplicate')
    return sc
  }
  async function guarded(fn: () => Promise<unknown>) {
    setBusy(true); setError(null)
    try { await fn() } catch (e) { fail(e) } finally { setBusy(false) }
  }

  // your own taps on the wallet
  const onPin = (rec: Recorder, ctx: PayCtx) => guarded(async () => {
    const s = rec.payload(userId)
    if (statusRef.current.template_ready) await scoreWith(s, ctx, WHO.you)
    else await enrollWith(s)
  })

  // replay a synthetic session on the wallet keys, then send it
  const ghostId = useRef(0)
  async function replay(s: SessionIn, label: L, pay?: PayCtx & { id: string; account?: Account }) {
    setOutcome(null)
    setGhost({ id: ++ghostId.current, taps: s.pin_taps, label, pay: pay && { recipient: pay.id, amount: pay.amount, account: pay.account } })
    const taps = s.pin_taps
    const a = pay?.account  // same lead time as the wallet's ghost playback
    const lead = !a ? 0 : a.typing ? a.typing.reduce((x, y) => x + y, 500) + 900 : 1900
    await sleep(lead + taps[taps.length - 1].t_up - taps[0].t_down + 250)
  }
  const lay = () => layout.current ?? DEFAULT_LAYOUT

  const botAttack = () => guarded(async () => {
    const ctx = { id: 'new', recipient: tx({ en: 'New recipient', vi: 'Người nhận mới' }), recipient_is_new: true, amount: 20_000_000 }
    // malware writes the mule account straight into the field (no keys), then taps the PIN
    const { session: s } = withAccount(botSession(userId, DEMO_PIN, lay()), 'set_text', 13)
    await replay(s, { en: 'Malware fills the account and taps the PIN…', vi: 'Mã độc điền thẳng số tài khoản rồi bấm PIN…' },
      { ...ctx, account: { bank: 'vcb', acct: '0071000123456' } })
    await scoreWith(s, ctx, WHO.bot)
    setGhost(null)
  })
  const friendTry = () => guarded(async () => {
    const ctx = { id: 'new', recipient: tx({ en: 'New recipient', vi: 'Người nhận mới' }), recipient_is_new: true, amount: 2_000_000 }
    // another person types their own account number by hand, then the PIN they saw
    const g = rng(Date.now() % 100000)
    const { session: s, typing } = withAccount(humanSession(userId, DEMO_PIN, lay(), FRIEND, g), 'typed', 14, g)
    await replay(s, { en: 'Someone else types an account and the PIN…', vi: 'Người khác gõ số tài khoản rồi gõ PIN…' },
      { ...ctx, account: { bank: 'bidv', acct: '21510000887766', typing } })
    await scoreWith(s, ctx, WHO.friend)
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
      bot: botSession(userId, DEMO_PIN, l),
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
      if (show) await replay(seq.enroll[i], { en: `Hà sets her rhythm · ${i + 1}/${DEMO_ENROLL}`, vi: `Hà đặt nhịp · ${i + 1}/${DEMO_ENROLL}` })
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
    const transfer = (s: SessionIn, ctx: PayCtx & { id: string }, who: L) => run(async () => {
      await sleep(400)
      if (!alive) return
      await replay(s, who, ctx)
      if (alive) await scoreWith(s, ctx, who, ok)
    })
    const me = { id: 'me', recipient: tx({ en: 'Mum', vi: 'Mẹ' }), recipient_is_new: false, amount: 500_000 }
    const stranger = (amount: number) => ({ id: 'new', recipient: tx({ en: 'New recipient', vi: 'Người nhận mới' }), recipient_is_new: true, amount })
    if (act === 'enroll') run(() => ensureEnrolled(true, ok))
    else if (act === 'owner') transfer(seq.owner, me, WHO.owner)
    else if (act === 'bot') transfer(seq.bot, stranger(20_000_000), WHO.bot)
    else if (act === 'friend') transfer(seq.friend, stranger(2_000_000), WHO.friend)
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
            : tx({ en: 'Hà’s rhythm is already set. Press a case on the right and watch malware, or someone who knows her PIN, try to send money from her wallet.', vi: 'Nhịp của Hà đã được đăng ký sẵn. Bấm một trường hợp bên phải để xem mã độc, hoặc người biết PIN của Hà, thử chuyển tiền từ ví của Hà.' })}</p>
        </div>
        <div className="row">
          {storyCase ? <>
            <a className="btn ghost small" href={`#/demo?story=${storyCase === 'remote' ? 'stolen' : 'remote'}`}>{tx(STORIES[storyCase === 'remote' ? 'stolen' : 'remote'].title)}</a>
            <a className="btn ghost small" href="#/demo">{tx({ en: 'Try it myself', vi: 'Tự thử' })}</a>
          </> : <>
            <a className="btn ghost small" href="#/demo?story=remote">{tx(STORIES.remote.title)}</a>
            <a className="btn ghost small" href="#/demo?story=stolen">{tx(STORIES.stolen.title)}</a>
          </>}
        </div>
      </div>


      <div className="demo-grid">
        <div className="demo-phone">
          <Wallet mode={mode} enrollStep={Math.min(status.enrolled_sessions + 1, DEMO_ENROLL)} busy={busy || (acting && !ghost)} outcome={outcome} ghost={ghost}
            onLayout={onLayout} onPin={onPin} onDone={() => setOutcome(null)} viewOnly scene={story ? step : undefined} />
        </div>

        <div className="demo-side">
          {error && <p className="callout strong" role="alert">{tx(error)}</p>}
          {story ? (
            <StoryPanel storyCase={storyCase!} step={step} goto={goto} playing={playing} setPlaying={setPlaying} muted={muted} toggleMute={toggleMute}
              hold={acting} started={started} onExit={() => { window.location.hash = '#/demo?choose=1' }} onDone={() => setEnded(true)}>
              <StoryDetail act={STEPS[step].act} outcome={outcome} enrolled={status.enrolled_sessions} attempts={attempts} sample={seq.owner} busy={acting} onNext={() => goto(step + 1)} />
            </StoryPanel>
          ) : <>
          <section className="box" aria-live="polite">
            <div className="box-head">
              <h2>{tx({ en: 'Innate decision', vi: 'Quyết định của Innate' })}</h2>
              {outcome && <span className={`status ${outcome.action === 'allow' ? 'matched' : outcome.action === 'step_up' ? 'sent' : 'discrepancy'}`}>{t(`act_${outcome.action}`)}</span>}
            </div>
            {outcome ? (
              <>
                <div className="meters">
                  <Meter label={t('humanScore')} v={outcome.human_score} text={pct(outcome.human_score)} />
                  <Meter label={t('ownerMatch')} v={outcome.owner_match ?? 0} text={pct(outcome.owner_match)} />
                  <Meter label={t('riskScore')} v={outcome.risk_score} text={pct(outcome.risk_score)} danger />
                </div>
                {outcome.reasons.length > 0 && <ul className="pills reasons">{outcome.reasons.map((r) => <li key={r}>{reasonText(r, lang)}</li>)}</ul>}
                <p className="pretty">{explanationText(outcome, lang)}</p>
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
              <div className="box-head"><h2>{tx({ en: 'Two cases to try', vi: 'Hai trường hợp để thử' })}</h2><span className="chip sim"><T k="simulated" /></span></div>
              <p className="muted">{tx({ en: 'The PIN is recorded when the wallet unlocks and never blocks; Innate scores at the transfer confirmation. Static demo: the decisions are illustrative, not scored. Real attacks run from attacker/ (adb) against the API.', vi: 'PIN được ghi lúc mở ví và không chặn; Innate chấm điểm ở bước xác nhận chuyển tiền. Bản demo tĩnh: quyết định là ví dụ minh hoạ, không chấm thật. Tấn công thật chạy bằng attacker/ (adb) vào API.' })}</p>
              <p style={{ marginTop: 12 }}><b>{tx({ en: 'Case 1 · Android hijacked remotely', vi: 'Trường hợp 1 · Android bị chiếm từ xa' })}</b></p>
              <p className="muted mini">{tx({ en: 'Accessibility malware fills the account and taps the PIN by itself. Expected: machine, hold.', vi: 'Mã độc Trợ năng tự điền số tài khoản và bấm PIN. Kỳ vọng: máy, tạm hoãn.' })}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn small" onClick={botAttack} disabled={busy || !!ghost}>{tx({ en: 'Malware taps the PIN', vi: 'Mã độc bấm PIN' })}</button>
              </div>
              <p style={{ marginTop: 16 }}><b>{tx({ en: 'Case 2 · Phone stolen', vi: 'Trường hợp 2 · Bị trộm điện thoại' })}</b></p>
              <p className="muted mini">{tx({ en: 'A thief who knows the PIN types it, then transfers by hand. Expected: a human but not the owner, type a sentence.', vi: 'Kẻ trộm biết PIN gõ PIN rồi tự chuyển tiền. Kỳ vọng: người thật nhưng không phải chủ, gõ một câu.' })}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost small" onClick={friendTry} disabled={busy || !!ghost || !status.template_ready}>{tx({ en: 'Thief who knows the PIN', vi: 'Kẻ trộm biết PIN thử' })}</button>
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
                    <tr key={a.id}><td>{tx(a.who)}</td><td className="n">{money(a.ctx.amount)}</td><td>{t(`act_${a.score.action}`)}</td></tr>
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
        const other: StoryCase = storyCase === 'remote' ? 'stolen' : 'remote'
        return (
          <div className="modal-c story-start" onClick={(e) => { if (e.target === e.currentTarget) setEnded(false) }}>
            <div className="modal start-card" role="dialog" aria-modal="true" aria-labelledby="end-title">
              <h2 id="end-title">{tx({ en: 'Want to see the other case?', vi: 'Bạn có muốn xem trường hợp còn lại?' })}</h2>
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

function Meter({ label, v, text, danger }: { label: string; v: number; text: string; danger?: boolean }) {
  return (
    <div className={`meter ${danger ? 'danger' : ''}`}>
      <span className="meter-label">{label}</span>
      <span className="meter-track"><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></span>
      <b className="meter-val">{text}</b>
    </div>
  )
}

const NEXT: Record<Score['action'], L> = {
  allow: { en: 'The money goes at once.', vi: 'Tiền đi ngay.' },
  step_up: { en: 'The app shows one sentence to copy and compares how it is typed with the owner’s. A miss locks transfers and emails the owner a code.', vi: 'App đưa một câu để gõ lại và so cách gõ với chủ ví. Không khớp là ví khoá chuyển tiền và gửi mã về email chủ ví.' },
  hold: { en: 'The wallet locks transfers and emails the owner an unlock code.', vi: 'Ví khoá chuyển tiền và gửi mã mở khoá về email của chủ ví.' },
}
const STATUS: Record<Score['action'], string> = { allow: 'matched', step_up: 'sent', hold: 'discrepancy' }

/** What Innate sees or does on this story step, in one frame of the same height on every step. */
function StoryDetail({ act, outcome, enrolled, attempts, sample, busy, onNext }: { act: Act; outcome: Score | null; enrolled: number; attempts: Attempt[]; sample: SessionIn; busy: boolean; onNext: () => void }) {
  const { t, lang, pct } = useT()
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
        ? { en: 'The rhythm is locked. Next in the app: Hà copies 3 short sentences so Innate learns how she types.', vi: 'Mẫu nhịp đã khoá. Bước tiếp trong app: Hà chép 3 câu ngắn để Innate học cách Hà gõ.' }
        : { en: 'Each entry is one sample of Hà’s rhythm.', vi: 'Mỗi lần gõ là một mẫu nhịp của Hà.' })}
    </>
  }
  if (act === 'owner' || act === 'bot' || act === 'friend') {
    if (!outcome) return <>
      {head({ en: 'Innate decision', vi: 'Quyết định của Innate' })}
      <p className="sp-wait">{busy ? tx({ en: 'Typing the PIN… Innate scores at the transfer confirmation.', vi: 'Đang gõ PIN… Innate chấm điểm ở bước xác nhận chuyển tiền.' }) : ''}</p>
    </>
    return <>
      {head({ en: 'Innate decision', vi: 'Quyết định của Innate' }, <span className={`status ${STATUS[outcome.action]}`}>{t(`act_${outcome.action}`)}</span>)}
      <div className="meters">
        <Meter label={t('humanScore')} v={outcome.human_score} text={pct(outcome.human_score)} />
        <Meter label={t('ownerMatch')} v={outcome.owner_match ?? 0} text={pct(outcome.owner_match)} />
        <Meter label={t('riskScore')} v={outcome.risk_score} text={pct(outcome.risk_score)} danger />
      </div>
      {outcome.reasons.length > 0 && <ul className="pills reasons">{outcome.reasons.map((r) => <li key={r}>{reasonText(r, lang)}</li>)}</ul>}
      <p className="sp-next"><b>{tx({ en: 'Then: ', vi: 'Tiếp theo: ' })}</b>{tx(NEXT[outcome.action])}</p>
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
        <li><span className="status discrepancy">{tx({ en: 'Lacks', vi: 'Không có' })}</span>{tx({ en: 'the way Hà types a sentence', vi: 'cách Hà gõ một câu' })}</li>
      </ul>
      {note({ en: 'Innate decides when the transfer is confirmed.', vi: 'Innate quyết định ở bước xác nhận chuyển tiền.' })}
    </>
  }
  if (act === 'policy') {
    return <>
      {head({ en: 'Three outcomes', vi: 'Ba kết quả' }, <span className="chip">{persona('lananh').name}</span>)}
      <ul className="sp-rows">
        <li><span className="status matched">{t('act_allow')}</span>{tx({ en: 'matches the owner: the money goes at once', vi: 'khớp chủ ví: tiền đi ngay' })}</li>
        <li><span className="status sent">{t('act_step_up')}</span>{tx({ en: 'a real person who is not the owner: copy a sentence; a miss locks', vi: 'người thật nhưng không phải chủ: gõ lại một câu; không khớp là khoá' })}</li>
        <li><span className="status discrepancy">{t('act_hold')}</span>{tx({ en: 'looks like a machine: transfers lock, a code goes to the owner’s email', vi: 'giống máy: khoá chuyển tiền, gửi mã về email chủ ví' })}</li>
      </ul>
      {note({ en: 'Innate recommends, the wallet decides. Thresholds can be set per wallet.', vi: 'Innate đề xuất, ví quyết định. Ngưỡng chỉnh được theo từng ví.' })}
    </>
  }
  return null
}
