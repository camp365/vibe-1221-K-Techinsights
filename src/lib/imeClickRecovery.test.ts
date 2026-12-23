import { describe, expect, it } from 'vitest'
import { isStartButtonHit, shouldRecoverImeSubmit } from './imeClickRecovery.ts'

describe('IME click recovery', () => {
  it('treats the start button and its children as the same hit target', () => {
    const button = {
      contains: (node: unknown) => node === label,
    } as unknown as Element
    const label = {} as Element
    expect(isStartButtonHit(button, button)).toBe(true)
    expect(isStartButtonHit(label, button)).toBe(true)
    expect(isStartButtonHit({} as Element, button)).toBe(false)
    expect(isStartButtonHit(null, button)).toBe(false)
  })

  it('recovers only a pointer hit on the start button', () => {
    expect(shouldRecoverImeSubmit({
      alreadySubmitted: false, pointerModality: true, hitStartButton: true,
    })).toBe(true)
    expect(shouldRecoverImeSubmit({
      alreadySubmitted: true, pointerModality: true, hitStartButton: true,
    })).toBe(false)
    expect(shouldRecoverImeSubmit({
      alreadySubmitted: false, pointerModality: false, hitStartButton: true,
    })).toBe(false)
    expect(shouldRecoverImeSubmit({
      alreadySubmitted: false, pointerModality: true, hitStartButton: false,
    })).toBe(false)
  })
})
