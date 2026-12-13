import { describe, expect, it } from 'vitest'
import type { Journey, RideLeg, Trip } from './model'
import {
  accessStatus, AT_STOP_M, canSaveDest, connectionSteps, journeyOptions, laterFrom, leaveText, MY_LOCATION, PRIVACY_TEXT, routeField, shownJourney, stopsDigest, stopsFold, titleName, titleSize, tripBar, tripItems, walkLeft, walkToChange, walkToStop,
} from './phoneview'
import { progressOf, rideState, type Ride } from './ride'

// Paket 4 (specs/paket-4-unterwegs-klar.md): what the phone shows, as data.

const MIN = 60_000
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 14, h, m, s).getTime()
const stop = (name: string) => ({ id: name, name, lat: 0, lon: 0 })

/** A trip calling at `names` from `t0`, one stop every `gap` minutes. */
function trip(id: string, line: string, mode: string, names: string[], t0: number, gap = 2, realtime = true): Trip {
  return {
    tripId: id, line, mode, realtime, headsign: names[names.length - 1],
    calls: names.map((name, i) => ({ stop: stop(name), arr: t0 + i * gap * MIN, dep: t0 + i * gap * MIN, schedArr: t0 + i * gap * MIN, schedDep: t0 + i * gap * MIN, track: '1' })),
  }
}
const leg = (t: Trip, boardIdx = 0, exitIdx = t.calls.length - 1): RideLeg => ({ kind: 'ride', trip: t, boardIdx, exitIdx })

const SIX = ['Steintor', 'Kröpcke', 'Aegidientorplatz', 'Marienstraße', 'Braunschweiger Platz', 'Freundallee', 'Messe/Ost']

/** Walk 2 min, a bus, a change of `change` min, Line 6. */
function journey(dep: number, o: { bus?: string; change?: number; realtime?: boolean } = {}): Journey {
  const bus = trip(`b${dep}`, o.bus ?? 'Bus 170', 'BUS', ['Am Küchengarten', 'Goetheplatz', 'Steintor'], dep, 2, o.realtime ?? true)
  const atHub = dep + 4 * MIN
  const six = trip(`s${dep}`, 'Line 6', 'SUBWAY', SIX, atHub + (o.change ?? 6) * MIN)
  return {
    legs: [
      { kind: 'walk', from: 'Start', to: 'Am Küchengarten', start: dep - 2 * MIN, end: dep },
      leg(bus),
      { kind: 'walk', from: 'Steintor', to: 'Steintor', start: atHub, end: atHub + (o.change ?? 6) * MIN },
      leg(six),
    ],
    start: dep - 2 * MIN, end: six.calls[six.calls.length - 1].arr!, transfers: 1,
  }
}

const direct = (dep: number, gap = 3): Journey => {
  const bus = trip(`d${dep}`, 'Bus 700', 'BUS', ['Am Küchengarten', 'Goetheplatz', 'Steintor', 'Hauptbahnhof'], dep, gap)
  return { legs: [leg(bus)], start: dep, end: bus.calls[3].arr!, transfers: 0 }
}

describe('D1 journeyOptions', () => {
  it('compares connections by departure, arrival, duration, lines, changes and walk', () => {
    const { rows, selected } = journeyOptions([journey(at(7, 50)), journey(at(7, 45))], at(7, 40))
    expect(rows.map(r => r.index)).toEqual([1, 0])
    expect(rows[0]).toMatchObject({
      dep: at(7, 43), arr: at(7, 55 + 12), min: 24, walkFirst: 2, changes: 1, walk: 8, reachable: true,
      lines: [{ line: 'Bus 170', mode: 'BUS' }, { line: 'Line 6', mode: 'SUBWAY' }],
      meta: 'Leave in 3 min, 1 change, 8 min walk',
    })
    expect(selected).toBe(1)
  })

  it('says when to leave at the 1 and 15 minute bounds', () => {
    const now = at(7, 40)
    expect(leaveText(now, now)).toBe('Leave now')
    expect(leaveText(now + MIN, now)).toBe('Leave now')
    expect(leaveText(now + 2 * MIN, now)).toBe('Leave in 2 min')
    expect(leaveText(now + 14 * MIN, now)).toBe('Leave in 14 min')
    expect(leaveText(at(7, 55), now)).toBe('Leave at 07:55')
    expect(journeyOptions([direct(at(7, 40, 30))], now).rows[0]).toMatchObject({ meta: 'Leave now, direct', now: true })
  })

  it('dims a connection past its time to leave and picks the first one that can be reached', () => {
    const { rows, selected } = journeyOptions([journey(at(7, 41)), journey(at(7, 46))], at(7, 41))
    // Leave at 07:39 for the first: two minutes ago.
    expect(rows[0]).toMatchObject({ reachable: false, meta: 'Too late to reach', now: false })
    expect(selected).toBe(1)
    expect(journeyOptions([journey(at(7, 41))], at(7, 41)).selected).toBe(-1)
  })

  it('keeps the rider\'s choice while it can be reached', () => {
    const js = [journey(at(7, 45)), journey(at(7, 50)), journey(at(7, 55))]
    expect(journeyOptions(js, at(7, 40), 2).selected).toBe(2)
    expect(journeyOptions(js, at(7, 40), 7).selected).toBe(0)
  })

  it('with the wheelchair setting lists a ride without room last and does not preselect it (F-36)', () => {
    const full = journey(at(7, 45))
    ;(full.legs[1] as RideLeg).trip.wheelchair = false
    const js = [full, journey(at(7, 50))]
    const { rows, selected } = journeyOptions(js, at(7, 40), undefined, true)
    expect(rows.map(r => r.index)).toEqual([1, 0])
    expect(selected).toBe(1)
    expect(rows[1].meta).toContain('no wheelchair space')
    // The rider's own pick stays.
    expect(journeyOptions(js, at(7, 40), 0, true).selected).toBe(0)
    // Without the setting the departure order stands.
    expect(journeyOptions(js, at(7, 40)).selected).toBe(0)
  })

  it('starts the connection that is shown as picked, or none once it is gone', () => {
    const js = [journey(at(7, 45)), journey(at(7, 50))]
    expect(shownJourney(js, at(7, 40), 0)).toBe(js[0])
    // Leave time 07:43, more than a minute ago: not quietly the next one.
    expect(shownJourney(js, at(7, 45), 0)).toBeNull()
    expect(shownJourney(js, at(7, 40), undefined)).toBeNull()
  })

  it('asks for later connections from the last departure, never from the past', () => {
    const js = [journey(at(7, 45)), journey(at(7, 50))]
    expect(laterFrom(js, at(7, 40))).toBe(js[1].start + MIN)
    expect(laterFrom(js, at(8, 10))).toBe(at(8, 10))
  })

  it('tags a connection only when it alone leads, and never the first', () => {
    // The second is faster through a short change: "Fastest".
    const tagged = journeyOptions([journey(at(7, 45)), journey(at(7, 50), { change: 2 }), journey(at(7, 55))], at(7, 40)).rows
    expect(tagged.map(r => r.tag)).toEqual([undefined, 'Fastest', undefined])
    // The first leads: no tag at all.
    expect(journeyOptions([journey(at(7, 45), { change: 2 }), journey(at(7, 50))], at(7, 40)).rows.map(r => r.tag)).toEqual([undefined, undefined])
    // Equal: no tag.
    expect(journeyOptions([journey(at(7, 45)), journey(at(7, 50))], at(7, 40)).rows.map(r => r.tag)).toEqual([undefined, undefined])
    // A later direct bus leads in all three ways: one tag only, the first that applies.
    expect(journeyOptions([journey(at(7, 45)), direct(at(7, 52))], at(7, 40)).rows.map(r => r.tag)).toEqual([undefined, 'Fastest'])
    // A slow direct bus: no change and no walk.
    expect(journeyOptions([journey(at(7, 45)), direct(at(7, 52), 12)], at(7, 40)).rows.map(r => r.tag)).toEqual([undefined, 'Fewest changes'])
  })

  it('lists the steps with "~" for the timetable alone, the stops of each ride and the arrival', () => {
    const steps = connectionSteps(journey(at(7, 45), { realtime: false }))
    expect(steps.map(s => [s.kind, s.title, s.meta, s.approx])).toEqual([
      ['walk', 'Walk to Am Küchengarten', '2 min walk', false],
      ['ride', 'Bus 170 to Steintor', 'Bay 1', true],
      ['walk', 'Change at Steintor', '6 min walk', false],
      ['ride', 'Line 6 to Messe/Ost', 'Platform 1', false],
      ['exit', 'Messe/Ost', 'Get off here', false],
    ])
    expect(steps[3].stops?.length).toBe(6)
    expect(stopsFold(steps[3].stops!, steps[3].time)).toBe('6 stops, 12 min')
  })

  it('keeps the new rows free of "·"', () => {
    const js = [journey(at(7, 45)), journey(at(7, 50), { change: 2 }), direct(at(7, 52))]
    expect(JSON.stringify([journeyOptions(js, at(7, 40)), js.map(j => connectionSteps(j, true))])).not.toContain('·')
  })
})

/** A ride on journey(07:45): walk from 07:43, bus 07:45–07:49, Line 6 07:55–08:07. */
function rideOf(j: Journey, t: number, extra: Partial<Ride> = {}): Ride {
  const legs = j.legs.filter((l): l is RideLeg => l.kind === 'ride')
  return { legs, dest: 'Messe', startedAt: j.start, fetchedAt: legs.map(() => t), confirmed: [], walkMin: 2, ...extra }
}

describe('D2 accessStatus', () => {
  const status = (t: number, walk: number, extra: Partial<Ride> = {}) => {
    const r = rideOf(journey(at(7, 45)), t, extra)
    return accessStatus(r, rideState(r, t).phase, t, walk)
  }

  it('says ok, tight or late at the bounds 2 and 0 min', () => {
    expect(status(at(7, 41), 2)).toMatchObject({ walk: 2, departs: 4, buffer: 2, state: 'ok', say: 'You will make it.', leaves: 'Bus leaves', next: undefined })
    expect(status(at(7, 42), 2)).toMatchObject({ buffer: 1, state: 'tight', say: "Hurry, it's tight." })
    expect(status(at(7, 43), 2)).toMatchObject({ buffer: 0, state: 'tight' })
    expect(status(at(7, 44), 2)).toMatchObject({ buffer: -1, state: 'late', say: 'You will not make it.', next: 'End the ride to pick a later one.' })
  })

  it('counts the delay into the buffer and says it', () => {
    const r = rideOf(journey(at(7, 45)), at(7, 44))
    const b = r.legs[0].trip.calls[0]
    b.dep = at(7, 47)
    r.legs[0].trip.calls.forEach((c, i) => { if (i) { c.arr! += 2 * MIN; c.dep! += 2 * MIN } })
    expect(accessStatus(r, rideState(r, at(7, 44)).phase, at(7, 44), 2)).toMatchObject({ departs: 3, buffer: 1, late: 2, state: 'tight', approx: false })
  })

  it('marks a departure from the timetable alone', () => {
    const r = rideOf(journey(at(7, 45), { realtime: false }), at(7, 41))
    expect(accessStatus(r, rideState(r, at(7, 41)).phase, at(7, 41), 1)).toMatchObject({ approx: true, late: 0 })
  })

  it('applies on the way to a change, and to nothing on board', () => {
    const r = rideOf(journey(at(7, 45)), at(7, 50))
    expect(accessStatus(r, rideState(r, at(7, 50)).phase, at(7, 50), 1)).toMatchObject({ leaves: 'Train leaves', departs: 5, buffer: 4, state: 'ok' })
    expect(accessStatus(r, rideState(r, at(7, 46)).phase, at(7, 46), 0)).toBeNull()
  })

  it('walks from the position when there is one, else from the plan, never below 0', () => {
    const moves = [{ say: 'a', m: 100, pts: [] }, { say: 'b', m: 50, pts: [] }] as never
    expect(walkLeft({ moves, at: { i: 0, left: 40, off: 0 }, plannedMin: 5, since: 0, now: 0 })).toBe(2) // 90 m
    expect(walkLeft({ moves, at: { i: 1, left: 0, off: 0 }, plannedMin: 5, since: 0, now: 0 })).toBe(0)
    expect(walkLeft({ moves: null, at: null, plannedMin: 3, since: at(7, 40), now: at(7, 41, 30) })).toBe(2)
    expect(walkLeft({ moves: null, at: null, plannedMin: 3, since: at(7, 40), now: at(7, 50) })).toBe(0)
  })
})

describe('D2 walk left to the first stop and to a change', () => {
  const moves = [{ say: 'a', m: 100, pts: [] }, { say: 'b', m: 50, pts: [] }] as never
  const base = { moves: null, at: null, distM: null, plannedMin: 5, startedAt: at(7, 40), boardAt: at(7, 45), now: at(7, 40) }

  it('goes along the steps while the position is on the way', () => {
    expect(walkToStop({ ...base, moves, at: { i: 0, left: 40, off: 20 }, distM: 500 })).toBe(2) // 90 m along the way
  })

  it('goes by the distance to the stop without steps, or when the rider left the way', () => {
    expect(walkToStop({ ...base, distM: 300 })).toBe(6) // 300 m × 1.3 / 72
    expect(walkToStop({ ...base, moves, at: { i: 0, left: 40, off: 400 }, distM: 300 })).toBe(6)
  })

  it('is 0 at the stop, so the rider waiting there is not told the bus is lost', () => {
    expect(walkToStop({ ...base, distM: AT_STOP_M })).toBe(0)
    expect(walkToStop({ ...base, distM: 5, now: at(7, 44, 50) })).toBe(0)
  })

  it('without a position counts the planned walk down from the start of the ride (spec D2)', () => {
    expect(walkToStop(base)).toBe(5)
    expect(walkToStop({ ...base, now: at(7, 43) })).toBe(2)
    expect(walkToStop({ ...base, now: at(7, 50) })).toBe(0)
  })

  it('without a position does not count down before it is time to leave', () => {
    // Started 30 min ahead ("Later"): the whole walk is still to do until 07:40.
    const early = { ...base, startedAt: at(7, 15) }
    expect(walkToStop({ ...early, now: at(7, 30) })).toBe(5)
    expect(walkToStop({ ...early, now: at(7, 42) })).toBe(3)
  })

  it('takes the planned walk while the rider is nowhere near a chosen start (F-08)', () => {
    const chosen = { ...base, startDistM: 300 }
    expect(walkToStop({ ...chosen, distM: 10_000 })).toBe(5)
    expect(walkToStop({ ...chosen, moves, at: { i: 0, left: 40, off: 9000 }, distM: 10_000 })).toBe(5)
    // At the chosen start, or between it and the stop, the position counts.
    expect(walkToStop({ ...chosen, distM: 310 })).toBe(6)
    // Planned from the location, a long way is a long way.
    expect(walkToStop({ ...base, distM: 10_000 })).toBe(181)
  })

  it('takes the planned minutes of a change, else its steps, else nothing', () => {
    const t = { since: at(7, 49), now: at(7, 50) }
    expect(walkToChange({ ...t, moves: null, plannedMin: 4 })).toBe(3)
    expect(walkToChange({ ...t, moves, plannedMin: null })).toBe(2) // 150 m = 3 min, 1 gone
    expect(walkToChange({ ...t, moves: null, plannedMin: null })).toBe(0)
  })
})

describe('code that every WebView parses', () => {
  // A lookbehind is a syntax error in Safari before 16.4: the whole page would not load. The build
  // (target es2020) passes regular expressions through as they are.
  const sources = import.meta.glob<string>(['./**/*.ts', '!./**/*.test.ts'], { query: '?raw', import: 'default', eager: true })

  it('has no lookbehind in a regular expression', () => {
    const hits = Object.entries(sources).filter(([, src]) => /\(\?<[=!]/.test(src)).map(([f]) => f)
    expect(hits).toEqual([])
  })
})

describe('D3 tripBar', () => {
  const bar = (t: number) => {
    const r = rideOf(journey(at(7, 45)), t)
    const v = rideState(r, t)
    return tripBar(r, v, progressOf(r, v, t), t)
  }

  it('splits the whole trip by duration, with the change as a part of its own', () => {
    const b = bar(at(7, 42))
    expect(b.parts.map(p => p.kind)).toEqual(['walk', 'ride', 'walk', 'ride'])
    expect(b.parts.reduce((n, p) => n + p.share, 0)).toBeCloseTo(1)
    // 2 + 4 + 6 + 12 = 24 min
    expect(b.parts.map(p => Math.round(p.share * 24))).toEqual([2, 4, 6, 12])
  })

  it('fills up to now in every phase, and says now and next', () => {
    expect(bar(at(7, 42))).toMatchObject({ at: 0, now: 'Walk to Am Küchengarten', next: 'Bus 170 at 07:45, Bay 1', left: 25 })
    expect(bar(at(7, 47))).toMatchObject({ now: 'Bus 170 to Steintor', next: 'Change to Line 6, 07:55, Platform 1' })
    expect(bar(at(7, 47)).parts.map(p => p.done)).toEqual([1, 0.5, 0, 0])
    expect(bar(at(7, 52))).toMatchObject({ now: 'Change at Steintor', next: 'Line 6 → Messe/Ost at 07:55, Platform 1' })
    expect(bar(at(8, 0))).toMatchObject({ now: 'Line 6 to Messe/Ost', next: 'Get off at Messe/Ost, 08:07', left: 7 })
    expect(bar(at(8, 0)).at).toBeCloseTo(17 / 24)
  })

  it('has one part for a ride without walk or change', () => {
    const r: Ride = { legs: [leg(trip('x', 'Bus 700', 'BUS', ['A', 'B', 'C'], at(7, 45)))], dest: 'C', startedAt: at(7, 44), fetchedAt: [at(7, 44)], confirmed: [] }
    const v = rideState(r, at(7, 46))
    expect(tripBar(r, v, progressOf(r, v, at(7, 46)), at(7, 46)).parts).toEqual([{ kind: 'ride', share: 1, done: 0.25 }])
  })
})

describe('D7 stopsDigest', () => {
  const six = leg(trip('6', 'Line 6', 'SUBWAY', SIX, at(7, 55)))

  it('folds many stops before boarding, with the time to the exit', () => {
    expect(stopsDigest(six, null, at(7, 50))).toMatchObject({ next: null, fold: { count: 5, min: 12, text: '5 more stops, 12 min' } })
  })

  it('names the next stop on board and folds the rest', () => {
    const d = stopsDigest(six, 1, at(7, 57))
    expect(d.next).toEqual({ name: 'Aegidientorplatz', time: at(7, 59) })
    expect(d.rest.map(s => s.name)).toEqual(['Marienstraße', 'Braunschweiger Platz', 'Freundallee'])
    expect(d.fold?.text).toBe('3 more stops, 10 min')
  })

  it('shows one stop as itself and none at all near the end', () => {
    expect(stopsDigest(six, 4, at(8, 4))).toMatchObject({ next: { name: 'Freundallee' }, rest: [], fold: null })
    expect(stopsDigest(six, 3, at(8, 2))).toMatchObject({ next: { name: 'Braunschweiger Platz' }, rest: [{ name: 'Freundallee' }], fold: null })
    expect(stopsDigest(six, 5, at(8, 6))).toEqual({ next: null, rest: [], fold: null })
  })

  it('lists the trip with done legs in one line and a change once', () => {
    const r = rideOf(journey(at(7, 45)), at(7, 42))
    const items = (t: number) => {
      const v = rideState(r, t)
      return tripItems(r, v, progressOf(r, v, t), t)
    }
    expect(items(at(7, 42)).map(i => i.k)).toEqual(['you', 'stop', 'mid', 'stop', 'fold', 'exit'])
    expect(items(at(7, 42))[3]).toMatchObject({ name: 'Steintor', meta: 'Change to Line 6 at 07:55' })
    expect(items(at(7, 52))).toMatchObject([{ k: 'done', text: 'Walk, Bus 170' }, { k: 'stop', name: 'Steintor', meta: 'Change to Line 6' }, { k: 'fold' }, { k: 'exit' }])
    expect(items(at(7, 58))[0]).toEqual({ k: 'done', text: 'Walk, Bus 170, change at Steintor' })
    expect(JSON.stringify([items(at(7, 42)), items(at(7, 58))])).not.toContain('·')
  })
})

describe('D6 routeField', () => {
  const base = { chosen: null, denied: false, near: 'Am Küchengarten', hasFix: true, fallback: null, dest: null }

  it('starts from the location, near a stop', () => {
    expect(routeField(base)).toEqual({ from: { title: 'Your location', hint: 'Near Am Küchengarten', state: 'location', clear: false }, to: { title: 'Where to?', empty: true }, swap: false })
    expect(routeField({ ...base, dest: { name: 'Messe' } }).swap).toBe(true)
    expect(routeField({ ...base, dest: { name: 'Messe' }, hasFix: false }).swap).toBe(false)
  })

  it('says a start is missing without location, or names the fixed one', () => {
    expect(routeField({ ...base, denied: true, dest: { name: 'Messe' } })).toMatchObject({ from: { title: 'Choose a start', hint: 'Location is off', state: 'missing' }, swap: false })
    expect(routeField({ ...base, denied: true, fallback: { name: 'Leinaustraße', kind: 'fixed' } }).from).toMatchObject({ title: 'Leinaustraße', state: 'fallback' })
  })

  it('names a chosen start, which can be dropped', () => {
    expect(routeField({ ...base, chosen: { name: 'Steintor' }, dest: { name: 'Messe' } })).toMatchObject({ from: { title: 'Steintor', state: 'chosen', clear: true }, swap: true })
  })
})

describe('location texts', () => {
  const base = { chosen: null, denied: false, near: undefined, hasFix: true, fallback: null, dest: null }

  it('does not say it is still looking once there is a position', () => {
    expect(routeField(base).from.hint).toBe('Current position')
    expect(routeField({ ...base, hasFix: false }).from.hint).toBe('Finding your location…')
  })

  it('does not offer the position of the moment as a favorite', () => {
    expect(canSaveDest({ name: MY_LOCATION })).toBe(false)
    expect(canSaveDest({ name: 'Messe' })).toBe(true)
    expect(canSaveDest(null)).toBe(false)
  })

  it('names the walk to the first stop in the privacy text', () => {
    expect(PRIVACY_TEXT).toContain('walk to your first stop')
  })
})

describe('D8 titles', () => {
  it('picks a size by length and the longest word', () => {
    expect(titleSize('Messe/Ost')).toBe('xl')
    expect(titleSize('Steintor')).toBe('xl')
    expect(titleSize('Mergenthaler Weg')).toBe('l')
    expect(titleSize('Kinderkrankenhaus')).toBe('m') // one word of 17
    expect(titleSize('Hannover-Mergenthaler Weg')).toBe('m')
    expect(titleSize('Messe/Ost (EXPO-Plaza)')).toBe('l')
  })

  it('drops the town in front of a stop in that town', () => {
    expect(titleName('Hannover-Mergenthaler Weg', 'Hannover')).toBe('Mergenthaler Weg')
    expect(titleName('Hannover Kröpcke', 'Hannover')).toBe('Kröpcke')
    expect(titleName('Hannoversch Münden', 'Hannover')).toBe('Hannoversch Münden')
    expect(titleName('Steintor', undefined)).toBe('Steintor')
  })
})
