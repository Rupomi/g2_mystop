import { describe, expect, it } from 'vitest'
import { asSettings, phoneAlert, testText } from './alert'

describe('phone tone (F-28)', () => {
  it('is off unless stored settings say otherwise (R-12)', () => {
    expect(asSettings(null)).toEqual({ tone: false })
    expect(asSettings({ tone: 1 })).toEqual({ tone: false })
    // Settings from before vibration was dropped keep their tone and lose the rest.
    expect(asSettings({ vibrate: true, tone: true })).toEqual({ tone: true })
  })

  it('does nothing when switched off, and never throws where the phone offers nothing', async () => {
    expect(await phoneAlert('alarm', { tone: false })).toBe('off')
    // Under test there is no page: the tone reports that instead of failing.
    expect(await phoneAlert('alarm', { tone: true })).toBe('unsupported')
  })

  it('says in words what the test did, whether it came late and whether the page was hidden', () => {
    expect(testText('played', 300, true)).toBe('Tone played · on time · page hidden.')
    expect(testText('blocked', 14_200, false)).toBe('Tone blocked (tap the page first) · 14 s late · page on screen.')
  })
})
