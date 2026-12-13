import { getTextWidth } from '@evenrealities/pretext'
import { describe, expect, it } from 'vitest'
import { band, bufferLine, wayLine } from './band'
import type { AccessStatus } from './phoneview'
import { rideState, type Ride } from './ride'
import { LINE_PX } from './text'

const min = 60_000
const start = new Date(2026, 11, 14, 7, 49).getTime()
const arrival = start + 4 * min

function ride(mode = 'BUS'): Ride {
  const calls = ['Start', 'Goetheplatz', 'Steintor'].map((name, i) => ({
    stop: { id: name, name, lat: 0, lon: 0 }, arr: start + i * 2 * min, dep: start + i * 2 * min,
  }))
  const trip = { tripId: '1', line: '700', mode, realtime: true, headsign: 'Steintor', calls }
  return { legs: [{ kind: 'ride', trip, boardIdx: 0, exitIdx: 2 }], dest: 'Work', startedAt: start, fetchedAt: [start], confirmed: [] }
}

function display(r: Ride, t = start, notice = '', tone = false, rate = 1) {
  const v = rideState(r, t)
  const result = band(r, v, t, { notice, tone, rate })
  for (const line of result.lines) expect(getTextWidth(line)).toBeLessThanOrEqual(LINE_PX)
  if (v.phase.k === 'ride' || v.phase.k === 'warn' && r.legs[0].trip.mode === 'BUS') {
    expect(result.lines.join('')).not.toContain('·')
  }
  return result
}

describe('ride band', () => {
  it('keeps the early hint unchanged', () => {
    const r = ride()
    r.early = true
    expect(display(r)).toEqual({ lines: ['2 stops to go', 'Then off at Steintor'], bright: 'mid', frame: 0 })
  })

  it('says running late during a position hold and keeps rail wording', () => {
    const r = ride('TRAM')
    r.fetchedAt[0] = arrival - min
    expect(display(r, arrival - min).lines).toEqual(['Get off next: Steintor', 'Arrives 07:53'])
    r.pos = { t: arrival, leg: 0, d: 400, hold: true }
    expect(display(r, arrival).lines[1]).toBe('Running late')
    r.legs[0].trip.mode = 'BUS'
    expect(display(r, arrival).lines[1]).toBe('Press stop, running late')
  })

  it('asks for a stop on buses and keeps the connection on its own line', () => {
    const t = arrival - 2 * min
    for (const mode of ['BUS', 'COACH', 'TROLLEYBUS']) {
      const r = ride(mode)
      r.fetchedAt[0] = t
      const next = ride('TRAM').legs[0]
      next.trip.line = 'Tram 4'
      const board = next.trip.calls[0]
      board.dep = arrival + 5 * min
      r.legs.push(next)
      expect(display(r, t)).toEqual({
        lines: ['Get off next: Steintor', 'Press stop, arrives 07:53', 'Then Tram 4'], bright: 'hi', frame: 1,
      })
      Object.assign(board, { schedTrack: '1', track: '2', schedDep: arrival + 2 * min })
      expect(display(r, t).lines[2]).toBe('Tram 4 Pl. 2 +3 min')
      r.legs[0].trip.cancelled = true
      expect(display(r, t).lines[1]).toBe('Cancelled – check yourself')
    }
  })

  it('omits a rounded zero even if a ride view is still displayed', () => {
    const r = ride()
    const result = band(r, rideState(r, start), arrival - 20_000, { notice: '', tone: false })
    expect(result.lines[1]).toBe('Arrives 07:53')
  })

  it('marks uncertain data and keeps the arrival above disruption text', () => {
    const r = ride()
    r.legs[0].trip.realtime = false
    expect(display(r).lines[0]).toBe('~ 2 stops to Steintor')
    r.legs[0].trip.realtime = true
    r.fetchedAt[0] -= 6 * min
    expect(display(r, start, 'Notice').lines).toEqual(['~ 2 stops to Steintor', 'Arrives 07:53, in 4 min', 'No live data – check yourself'])
    r.legs[0].trip.cancelled = true
    expect(display(r).lines[2]).toBe('Cancelled – check yourself')
    r.legs[0].trip.calls[2].stop.name = 'Kinderkrankenhaus Auf der Bult über Braunschweiger Platz'
    expect(display(r).lines[0]).toMatch(/…$/)
  })

  it('counts down to the live arrival, leaving room for a notice', () => {
    const r = ride()
    expect(display(r, start, 'Diversion')).toEqual({
      lines: ['2 stops to Steintor', 'Arrives 07:53, in 4 min', 'Diversion'], bright: 'lo', frame: 0,
    })
    r.legs[0].trip.calls[2].arr = arrival + 2 * min
    expect(display(r, start + min).lines[1]).toBe('Arrives 07:55, in 5 min')
  })
})

describe('get off now', () => {
  const from = arrival - 45_000
  const live = () => {
    const r = ride()
    r.fetchedAt[0] = from
    return r
  }
  const frames = (r: Ride, t0: number, seconds: number, rate = 1) =>
    Array.from({ length: seconds }, (_, s) => display(r, t0 + s * 1000 * rate, '', false, rate).frame).join('')

  it('pulses for 8 s as it appears, then the frame stands (A2)', () => {
    const r = live()
    expect(display(r, from)).toEqual({ lines: ['Get off now', 'Steintor'], bright: 'hi', frame: 3 })
    expect(frames(r, from, 12)).toBe('313131313333')
    expect(display(r, arrival - 1).frame).toBe(3)
  })

  it('pulses 4 s more at the arrival', () => {
    expect(frames(live(), arrival, 7)).toBe('3131333')
  })

  it('pulses in real seconds when the clock runs fast', () => {
    // At 6× the arrival comes 7.5 real seconds after the alarm began, so only the first pulse is measured.
    expect(frames(live(), from, 7, 6)).toBe('3131313')
  })

  it('names the press that ends it only while the phone beeps along (A4)', () => {
    const r = live()
    expect(display(r, from, '', true).lines).toEqual(['Get off now', 'Steintor', 'Press: got it'])
    expect(display(r, from).lines).toHaveLength(2)
  })

  it('says soon on the timetable alone, with a thin frame that stands (C6)', () => {
    const r = live()
    r.legs[0].trip.realtime = false
    expect(display(r, from)).toEqual({ lines: ['~ Soon: Steintor', 'Arrives 07:53'], bright: 'hi', frame: 1 })
    expect(frames(r, from, 4)).toBe('1111')
    expect(display(r, from, '', true).lines[2]).toBe('Press: got it')
    r.legs[0].trip.calls[2].stop.name = 'Kinderkrankenhaus Auf der Bult über Braunschweiger Platz'
    expect(display(r, from).lines[0]).toMatch(/^~ Soon: .*…$/)
  })

  it('turns to get off now once the position is close, and pulses from then', () => {
    const r = live()
    r.legs[0].trip.realtime = false
    r.near = [{ t: from + 20_000, eta: arrival + 10_000 }]
    expect(display(r, from + 20_000)).toEqual({ lines: ['Get off now', 'Steintor'], bright: 'hi', frame: 3 })
    expect(frames(r, from + 20_000, 10)).toBe('3131313133')
  })

  it('keeps the mark for live times that went old during the alarm', () => {
    const r = live()
    r.fetchedAt[0] = from - 80_000
    expect(display(r, from + 30_000).lines[0]).toBe('~ Get off now')
  })
})

describe('buffer on the glasses (D2)', () => {
  const status = (buffer: number, state: AccessStatus['state'], approx = false): AccessStatus =>
    ({ walk: 5, departs: 5 + buffer, buffer, leaves: 'Bus leaves', approx, late: 0, state, say: '' })

  it('shows the clock and the buffer', () => {
    expect(bufferLine(status(3, 'ok'), start)).toBe('07:49 · Buffer 3 min')
    expect(bufferLine(status(0, 'tight'), start)).toBe('07:49 · Buffer 0 min, hurry')
  })

  it('says how far behind the plan the rider is', () => {
    expect(bufferLine(status(-2, 'late'), start)).toBe('07:49 · 2 min too late')
  })

  it('marks a buffer from the timetable alone and fits the band', () => {
    const l = bufferLine(status(12, 'ok', true), start)
    expect(l).toBe('07:49 · Buffer ~12 min')
    expect(getTextWidth(l)).toBeLessThanOrEqual(LINE_PX)
  })

  it('keeps a quiet alert while there is time to spare', () => {
    expect(wayLine(status(6, 'ok'), 'Lift out of service', start)).toBe('Lift out of service')
    expect(wayLine(status(6, 'ok'), '', start)).toBe('07:49 · Buffer 6 min')
    expect(wayLine(status(1, 'tight'), 'Lift out of service', start)).toBe('07:49 · Buffer 1 min, hurry')
    expect(wayLine(status(-1, 'late'), 'Lift out of service', start)).toBe('07:49 · 1 min too late')
    expect(wayLine(null, 'Lift out of service', start)).toBe('Lift out of service')
  })
})
