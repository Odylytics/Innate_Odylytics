import { describe, expect, it } from 'vitest'
import { entryRedirect } from './entry'

describe('phone-first entry', () => {
  it('sends a phone on the bare address to the chooser', () => {
    expect(entryRedirect('', true)).toBe('#/start')
    expect(entryRedirect('#', true)).toBe('#/start')
  })
  it('leaves explicit routes alone on a phone', () => {
    for (const h of ['#/', '#/demo', '#/collect', '#/collect?dev=1', '#/ops', '#/start', '#how']) expect(entryRedirect(h, true)).toBeNull()
  })
  it('does nothing on a laptop', () => {
    expect(entryRedirect('', false)).toBeNull()
    expect(entryRedirect('#', false)).toBeNull()
  })
})
