import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Glyph, T } from './ui'
import Avatar from './Avatar'
import { useT } from './i18n'
import { play } from './sound'
import { STORIES, castOf, persona, stepsOf, type PersonaId, type StoryCase, type StoryStep } from './story'

const START_SUB = { remote: 'startRemoteSub', stolen: 'startStolenSub', coached: 'startCoachedSub' } as const
const READ = 3.5 // seconds a decision stays on screen after the wallet's action ends

const firstStepOf = (steps: StoryStep[], id: PersonaId) => {
  const own = steps.findIndex((s) => s.who === id)
  return own >= 0 ? own : steps.findIndex((s) => s.also.includes(id))
}

/** Story panel, docked next to the phone (it covers nothing): cast, the steps as a clickable progress line with short names,
 *  the speaker's line, a detail block for this step (`children`, same height on every step) and the transport controls. */
export function StoryPanel({ storyCase, step, goto, playing, setPlaying, muted, toggleMute, hold, started = true, onExit, onDone, children }: {
  storyCase: StoryCase; step: number; goto: (n: number) => void; playing: boolean; setPlaying: (p: boolean) => void
  muted: boolean; toggleMute: () => void; hold: boolean; started?: boolean; onExit: () => void; onDone: () => void; children?: ReactNode
}) {
  const { t, lang } = useT()
  const STEPS = stepsOf(storyCase)
  const s = STEPS[step]
  const who = persona(s.who)
  // Progress belongs to a step, so a stale value never ends the next step early. t = seconds played on this step (real time);
  // act = the last t at which the wallet was still acting (`hold`: typing the PIN, scoring), 0 if it never acted.
  // The bar keeps moving while the wallet acts; the step ends at its own length, or READ seconds after the action ended,
  // whichever is later, so a decision is always on screen long enough to read.
  const [prog, setProg] = useState({ step, t: 0, act: 0 })
  const cur = prog.step === step ? prog : { step, t: 0, act: 0 }
  const elapsed = cur.t
  const end = Math.max(s.seconds, hold ? elapsed + READ : cur.act > 0 ? cur.act + READ : 0)
  const last = step === STEPS.length - 1
  const holdRef = useRef(hold)
  holdRef.current = hold
  const doneRef = useRef(onDone) // a ref, so a new callback each render does not end the case again
  doneRef.current = onDone

  useEffect(() => {
    if (!playing) return
    let before = performance.now()
    const id = window.setInterval(() => {
      // real elapsed time, capped so a tab coming back from the background does not skip steps
      const now = performance.now(), dt = Math.min((now - before) / 1000, 0.5)
      before = now
      setProg((p) => { const q = p.step === step ? p : { step, t: 0, act: 0 }; const t = q.t + dt; return { step, t, act: holdRef.current ? t : q.act } })
    }, 100)
    return () => window.clearInterval(id)
  }, [playing, step])
  useEffect(() => {
    if (hold || elapsed < end) return
    if (last) { if (playing) { setPlaying(false); doneRef.current() } }
    else goto(step + 1)
  }, [elapsed, end, hold, last, step, goto, setPlaying, playing])

  // ← / → step, K or P toggles play, M toggles sound
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return
      if (e.key === 'ArrowRight' && !last) goto(step + 1)
      else if (e.key === 'ArrowLeft' && step > 0) goto(step - 1)
      else if (e.key === 'k' || e.key === 'p') setPlaying(!playing)
      else if (e.key === 'm') toggleMute()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, last, goto, playing, setPlaying, toggleMute])

  const click = (fn: () => void) => () => { play('click'); fn() }

  return (
    <section className="box story-panel" role="region" aria-label={t('storyLabel')}>
      <div className="sp-top">
        <div className="story-cast">
          {castOf(storyCase).map((p) => {
            const n = firstStepOf(STEPS, p.id)
            const state = p.id === s.who ? 'speaking' : s.also.includes(p.id) ? 'mentioned' : ''
            return (
              <button key={p.id} className={`cast-btn ${state}`} title={`${p.name} · ${p.role[lang]}`} aria-label={`${p.name}, ${p.role[lang]}`}
                aria-current={state === 'speaking'} disabled={n < 0} onClick={click(() => goto(n))}>
                <Avatar p={p} size={30} />
              </button>
            )
          })}
        </div>
        <span className="sp-count">{lang === 'en' ? 'Step' : 'Bước'} {step + 1}/{STEPS.length}</span>
      </div>

      <ol className="sp-steps" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }}>
        {STEPS.map((x, i) => (
          <li key={i}>
            <button className={`sp-step ${i < step ? 'done' : i === step ? 'now' : ''}`} aria-label={`${i + 1}. ${x.title[lang]}`} aria-current={i === step ? 'step' : undefined} onClick={click(() => goto(i))}>
              <span className="sp-bar"><i style={{ width: `${i < step ? 100 : i > step ? 0 : Math.min(100, (elapsed / end) * 100)}%` }} /></span>
              <span className="sp-label">{x.short[lang]}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="sp-line" key={step}>
        <Avatar p={who} size={44} className="speaker" />
        <div>
          <span className="sp-who">{who.name} · {who.role[lang]}</span>
          <h2>{s.title[lang]}</h2>
          <TypeText text={s.body[lang]} seconds={s.seconds} run={started} />
        </div>
      </div>

      <div className="sp-detail" key={`d${step}`}>{children}</div>

      <div className="sp-controls">
        <button className="btn ghost small" onClick={click(onExit)}><T k="exit" /></button>
        <div className="row">
          <button className="btn ghost small" onClick={click(toggleMute)} aria-pressed={!muted}>{muted ? t('soundOff') : t('soundOn')}</button>
          <button className="btn ghost small" onClick={click(() => goto(step - 1))} disabled={step === 0}><T k="back" /></button>
          <button className="btn small" onClick={click(() => (last && !playing && elapsed >= end ? goto(0) : setPlaying(!playing)))}>
            {playing ? t('pause') : last && elapsed >= end ? t('replay') : t('play')}
          </button>
          <button className="btn ghost small" onClick={click(() => (last ? onDone() : goto(step + 1)))}>{last ? t('finish') : t('next')}</button>
        </div>
      </div>
    </section>
  )
}

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Splits text into user-perceived characters (Vietnamese letters with marks stay whole). */
const graphemes = (text: string) => {
  const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (x) => x.segment) : Array.from(text)
}

/** The step's text types itself out once, so the eye knows where to read: about 50 characters a second, with a short pause
 *  after each sentence and comma, and always done by 55% of the step. The whole text is laid out from the first frame (the
 *  part not typed yet is transparent), so nothing reflows while it types. Screen readers get the full text at once;
 *  with reduced motion the text is simply there. It waits while `run` is false (the start card still covers the panel). */
function TypeText({ text, seconds, run }: { text: string; seconds: number; run: boolean }) {
  const { parts, at } = useMemo(() => {
    const parts = graphemes(text)
    // time weight of each character: a full stop or colon holds like 6 characters, a comma like 3
    const w = parts.map((ch, i) => (i > 0 && /[.:!?]/.test(parts[i - 1]) && ch === ' ' ? 6 : i > 0 && /[,;]/.test(parts[i - 1]) && ch === ' ' ? 3 : 1))
    const total = w.reduce((a, b) => a + b, 0)
    let sum = 0
    return { parts, at: w.map((x) => (sum += x) / total) } // at[i] = fraction of the typing time at which character i appears
  }, [text])
  const [n, setN] = useState(() => (reducedMotion() ? parts.length : 0))
  useEffect(() => {
    if (reducedMotion()) { setN(parts.length); return }
    if (!run) { setN(0); return }
    const DELAY = 300, dur = Math.min(parts.length / 50, seconds * 0.55) * 1000
    const t0 = performance.now()
    let raf = 0, i = 0
    setN(0)
    const tick = (now: number) => {
      const k = (now - t0 - DELAY) / dur
      while (i < parts.length && at[i] <= k) i++
      setN(i)
      if (i < parts.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [parts, at, seconds, run])
  const typing = n < parts.length
  return (
    <p className="sp-type">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        <span className={typing ? 'tw-on' : undefined}>{parts.slice(0, n).join('')}</span>
        {typing && <span className="tw-rest">{parts.slice(n).join('')}</span>}
      </span>
    </p>
  )
}

/** Start gate: browsers only allow sound after a click, and it introduces the cast.
 *  It never traps the visitor: the X, Escape or a click outside closes it (`onClose`). */
export function StoryStart({ storyCase, onStart, onClose }: { storyCase: StoryCase; onStart: (auto: boolean) => void; onClose: () => void }) {
  const { lang } = useT()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-c story-start" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal start-card" role="dialog" aria-modal="true" aria-labelledby="start-title">
        <button type="button" className="icon-btn start-x" onClick={onClose} aria-label={lang === 'en' ? 'Close' : 'Đóng'} title={lang === 'en' ? 'Close' : 'Đóng'}>
          <Glyph name="close" />
        </button>
        <span className="chip sim"><T k="fictional" /></span>
        <h2 id="start-title">{STORIES[storyCase].title[lang]}</h2>
        <p className="muted"><T k={START_SUB[storyCase]} /></p>
        <ul className="start-cast">
          {castOf(storyCase).map((p) => (
            <li key={p.id}><Avatar p={p} size={44} /><span><b>{p.name}</b><span>{p.role[lang]}</span></span></li>
          ))}
        </ul>
        <div className="row">
          <button className="btn" autoFocus onClick={() => onStart(true)}><T k="playAuto" /></button>
          <button className="btn ghost" onClick={() => onStart(false)}><T k="playSteps" /></button>
        </div>
        <p className="muted mini"><T k="avatarCredit" /></p>
      </div>
    </div>
  )
}
