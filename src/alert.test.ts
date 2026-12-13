import { describe, expect, it } from 'vitest'
import { asSettings, LINK_GRACE, linkLost, linkOf, phoneAlert, rideNotice, testText, toneNotice } from './alert'

describe('phone tone (F-28)', () => {
  it('shows a ride notice only when the phone is silent or the last tone failed', () => {
    expect(toneNotice({ tone: false }, 'blocked')).toBe('silent')
    expect(toneNotice({ tone: true }, 'blocked')).toBe('blocked')
    expect(toneNotice({ tone: true }, 'unsupported')).toBe('unsupported')
    expect(toneNotice({ tone: true }, 'played')).toBe('ok')
    expect(toneNotice({ tone: true }, undefined)).toBe('ok')
  })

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

describe('glasses link (B3)', () => {
  it('reads the host state as connected, disconnected or unknown', () => {
    expect(linkOf('connected', 'unknown')).toBe('connected')
    expect(linkOf('disconnected', 'connected')).toBe('disconnected')
    expect(linkOf('connectionFailed', 'unknown')).toBe('disconnected')
    // "connecting" after a known state means the link is down; before one it says nothing.
    expect(linkOf('connecting', 'connected')).toBe('disconnected')
    expect(linkOf('connecting', 'unknown')).toBe('unknown')
    expect(linkOf('none', 'connected')).toBe('connected')
    expect(linkOf(undefined, 'unknown')).toBe('unknown')
  })

  it('counts as lost only after 10 s without a link, so a flicker shows nothing', () => {
    expect(linkLost({ link: 'disconnected', since: 1000 }, 1000 + LINK_GRACE - 1)).toBe(false)
    expect(linkLost({ link: 'disconnected', since: 1000 }, 1000 + LINK_GRACE)).toBe(true)
    expect(linkLost({ link: 'unknown', since: 0 }, 1e9)).toBe(false)
    expect(linkLost({ link: 'connected', since: 0 }, 1e9)).toBe(false)
  })

  it('gives one notice from the tone and the link', () => {
    expect(rideNotice({ tone: false }, undefined, true)).toBe('lost-silent')
    expect(rideNotice({ tone: true }, 'blocked', true)).toBe('lost-blocked')
    expect(rideNotice({ tone: true }, 'unsupported', true)).toBe('lost-unsupported')
    expect(rideNotice({ tone: true }, 'played', true)).toBe('lost')
    expect(rideNotice({ tone: false }, undefined, false)).toBe('silent')
    expect(rideNotice({ tone: true }, 'blocked', false)).toBe('blocked')
    expect(rideNotice({ tone: true }, 'unsupported', false)).toBe('unsupported')
    expect(rideNotice({ tone: true }, 'played', false)).toBe('ok')
  })
})
