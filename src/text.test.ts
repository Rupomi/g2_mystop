import { getTextWidth } from '@evenrealities/pretext'
import { describe, expect, it } from 'vitest'
import { columns, fit, line, LINE_PX, named, setCity, shortStop } from './text'

describe('shortStop (U-02)', () => {
  it('shortens the usual words and drops brackets', () => {
    expect(shortStop('Hauptbahnhof/ZOB')).toBe('Hbf/ZOB')
    expect(shortStop('Wunstorfer Straße')).toBe('Wunstorfer Str.')
    expect(shortStop('Messe/Ost (EXPO-Plaza)')).toBe('Messe/Ost')
  })

  it('drops the town of the current area', () => {
    setCity('Hannover')
    expect(shortStop('Hannover Kröpcke')).toBe('Kröpcke')
    expect(shortStop('Hannover Hauptbahnhof')).toBe('Hbf')
  })
})

describe('lines fit the band', () => {
  const long = 'Kinderkrankenhaus Auf der Bult über Braunschweiger Platz'

  it('cuts with an ellipsis and never runs over', () => {
    for (const s of [fit(long), named('Get off next: ', long), named('From ', long, ' · 20:10'), line('Bus 700', '20:10', long)]) {
      expect(getTextWidth(s)).toBeLessThanOrEqual(LINE_PX)
      expect(s).toContain('…')
    }
  })

  it('keeps the fixed texts of the ride whole', () => {
    for (const s of ['No live data – check yourself', 'Cancelled – check yourself', 'Check the departures yourself', 'Looking for the next one…', 'Quick ride · pick a stop', 'Press: yes · Swipe: no', '12 hints · 10 inputs · 120 min']) {
      expect(fit(s)).toBe(s)
    }
  })

  it('puts the time of a details row in the same column', () => {
    const a = columns('Kröpcke', '20:14')
    const b = columns(long, '20:16')
    expect(a.endsWith('20:14')).toBe(true)
    expect(Math.abs(getTextWidth(a.slice(0, -5)) - getTextWidth(b.slice(0, -5)))).toBeLessThanOrEqual(getTextWidth(' ') + 16)
  })
})
