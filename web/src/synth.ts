import type { FieldEvent, SessionIn, Tap, TextField } from './api'

// Synthetic sessions for the guided story and the in-browser bot. Built on the real key positions of the wallet
// on screen, so the backend scores them exactly like a recorded session. Mirrors backend/tests/synth.py.
export type KeyRect = { cx: number; cy: number; w: number; h: number }
export type Layout = Record<string, KeyRect>

export interface Persona { hold: number; flight: number; dx: number; dy: number; swipeV: number; curve: number }
export const OWNER: Persona = { hold: 95, flight: 180, dx: 0.15, dy: -0.1, swipeV: 2.5, curve: 25 }
export const FRIEND: Persona = { hold: 130, flight: 320, dx: -0.12, dy: 0.14, swipeV: 1.4, curve: 8 }

/** Seeded PRNG (mulberry32) so the story gives the same session every run. */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const gauss = (mu: number, sd: number) => {
    const u = Math.max(next(), 1e-9), v = next()
    return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  return { next, gauss, uniform: (lo: number, hi: number) => lo + (hi - lo) * next() }
}
export type Rng = ReturnType<typeof rng>

const r1 = (n: number) => Math.round(n * 10) / 10

function tap(key: string, k: KeyRect, t: number, hold: number, x: number, y: number, w: number, h: number): Tap {
  return { key, t_down: r1(t), t_up: r1(t + hold), x: r1(x), y: r1(y), w, h, key_cx: k.cx, key_cy: k.cy, key_w: k.w, key_h: k.h }
}

/** A human-like PIN entry and one swipe, from a persona's habits. */
export function humanSession(userId: string, pin: string, layout: Layout, p: Persona, g: Rng, t0 = 800): SessionIn {
  const taps: Tap[] = []
  let t = t0
  for (const key of pin) {
    const k = layout[key]
    const hold = Math.max(30, g.gauss(p.hold, p.hold * 0.15))
    taps.push(tap(key, k, t, hold, k.cx + g.gauss(p.dx, 0.06) * k.w, k.cy + g.gauss(p.dy, 0.06) * k.h,
      r1(g.gauss(40, 3)), r1(g.gauss(40, 3))))
    t += hold + Math.max(20, g.gauss(p.flight, p.flight * 0.25))
  }
  const v = Math.max(0.3, g.gauss(p.swipeV, p.swipeV * 0.1))
  // a finger accelerates then slows (smoothstep), so speed is not constant: the E19 rule swipe_uniform_speed (CV < 0.3) flags constant-speed swipes as machine
  const points = Array.from({ length: 6 }, (_, i) => { const u = i / 5, e = u * u * (3 - 2 * u); return { t: i * 20, x: r1(200 + p.curve * u ** 2 + g.gauss(0, 1)), y: r1(600 - v * 100 * e + g.gauss(0, 1)) } })
  return { user_id: userId, device_id: 'story_phone', pin_taps: taps, swipes: [{ points }],
    screens: [{ name: 'pin', t_enter: 0, t_first_touch: t0 }] }
}

/** Tactic 1 malware: constant rhythm, exact key centres, fixed touch size, perfectly straight swipe. */
export function botSession(userId: string, pin: string, layout: Layout, t0 = 300): SessionIn {
  const taps = [...pin].map((key, i) => { const k = layout[key]; return tap(key, k, t0 + i * 200, 60, k.cx, k.cy, 1, 1) })
  const points = Array.from({ length: 6 }, (_, i) => ({ t: i * 20, x: 200, y: 600 - 50 * i }))
  return { user_id: userId, device_id: 'story_phone', pin_taps: taps, swipes: [{ points }],
    screens: [{ name: 'pin', t_enter: 0, t_first_touch: t0 }] }
}

/**
 * Adds a bank-account step before the PIN (the PIN confirms the transfer). 'set_text': malware writes the whole number into the field at once
 * (Accessibility ACTION_SET_TEXT, plus the amount), no key events. 'typed': a person presses each digit.
 * Only times, kinds and counts are sent, never the digits. Returns the per-digit gaps so the wallet can replay them.
 */
export function withAccount(s: SessionIn, mode: 'set_text' | 'typed', digits: number, g?: Rng): { session: SessionIn; typing?: number[] } {
  const start = 800
  let typing: number[] | undefined
  const events: FieldEvent[] = []
  if (mode === 'set_text') {
    events.push({ t: start, kind: 'set_text', n: digits })
  } else {
    typing = Array.from({ length: digits }, () => Math.max(90, g!.gauss(280, 90)))
    let t = start
    for (const dt of typing) { t += dt; events.push({ t: r1(t), kind: 'key', n: 1, cls: 'digit' }) }
  }
  const fields: TextField[] = [{ name: 'recipient', events }]
  if (mode === 'set_text') fields.push({ name: 'amount', events: [{ t: start + 40, kind: 'set_text', n: 8 }] })
  // the account first, then the PIN: every PIN time moves later by the same amount, so the rhythm does not change
  const shift = r1(Math.max(...events.map((e) => e.t)) + 900)
  const pin_taps = s.pin_taps.map((tp) => ({ ...tp, t_down: r1(tp.t_down + shift), t_up: r1(tp.t_up + shift) }))
  const screens = s.screens?.map((x) => (x.name === 'pin' ? { ...x, t_enter: x.t_enter + shift, t_first_touch: x.t_first_touch == null ? x.t_first_touch : x.t_first_touch + shift } : x))
  return { session: { ...s, pin_taps, screens, fields }, typing }
}
