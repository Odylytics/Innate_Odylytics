import { describe, expect, it } from 'vitest'
import { Recorder } from './capture'

const el = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 60, height: 60 }) } as unknown as Element
const ev = { pointerId: 1, clientX: 30, clientY: 30, width: 20, height: 20 } as PointerEvent

describe('Recorder PIN taps', () => {
  it('drops a tap that never became a digit, so taps and digits stay the same', () => {
    const r = new Recorder()
    const tap = (k: string) => { r.keyDown(ev, k, el); r.keyUp(ev) }
    tap('1'); r.keepTap(0)
    tap('9') // finger slid off the key: no click
    tap('2'); r.keepTap(1)
    r.keyDown(ev, '8', el); r.cancelKey(ev) // the browser cancelled the press
    tap('3'); r.keepTap(2)
    expect(r.taps.map((t) => t.key).join('')).toBe('123')
  })
})
