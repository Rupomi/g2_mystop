import { describe, expect, it } from 'vitest'
import type { Call, RideLeg, Trip } from './model'
import { alertMatters, brightNotice, hintKey, legAlerts, markSeen, NOTICE_BRIGHT, noticesOf, progressOf, skipExit, trackChange } from './ride'
import { ALARM_HOLD, ALARM_LEAD, alarmSince, completed, countsAsInput, END_AFTER, exitAt, heldBack, hintOf, hintText, isReceipt, isRide, mergeTrip, missed, nearRadius, noteHint, notePosition, phaseOf, pollDelay, POS_MAX_AGE, positionLeg, posUsable, receiptLine, receiptOf, replaceFrom, rideState, type Ride } from './ride'

const MIN = 60_000
const T0 = Date.parse('2026-12-14T07:00:00Z')

/** Stops every 2 min, starting at `start`. */
function trip(id: string, line: string, names: string[], start: number): Trip {
  const calls: Call[] = names.map((n, k) => ({ stop: { id: `${id}-${n}`, name: n, lat: 0, lon: 0 }, arr: start + k * 2 * MIN, dep: start + k * 2 * MIN }))
  return { tripId: id, line, headsign: names[names.length - 1], mode: 'BUS', realtime: true, calls }
}
const leg = (t: Trip, b = 0, e = t.calls.length - 1): RideLeg => ({ kind: 'ride', trip: t, boardIdx: b, exitIdx: e })

const A = trip('a', '10', ['S0', 'S1', 'S2', 'S3', 'S4', 'S5'], T0 + 5 * MIN) // arrives S5 at T0+15
const B = trip('b', 'U2', ['X0', 'X1', 'X2'], T0 + 19 * MIN) // departs X0 at T0+19

const ride = (legs: RideLeg[], extra: Partial<Ride> = {}): Ride => ({ legs, dest: 'Work', startedAt: T0, fetchedAt: legs.map(() => T0), confirmed: [], ...extra })

describe('phaseOf', () => {
  const r = ride([leg(A)])

  it('access phase before departure shows stop and fixed time', () => {
    const p = phaseOf(r, T0)
    expect(p).toMatchObject({ k: 'access', stop: 'S0', time: T0 + 5 * MIN, line: '10' })
  })

  it('counts remaining stops from the last departed call', () => {
    expect(phaseOf(r, T0 + 5 * MIN)).toMatchObject({ k: 'ride', remaining: 5, exit: 'S5' })
    expect(phaseOf(r, T0 + 8 * MIN)).toMatchObject({ k: 'ride', remaining: 4 })
  })

  it('warns with one stop to go', () => {
    expect(phaseOf(r, T0 + 13 * MIN)).toMatchObject({ k: 'warn', exit: 'S5' })
  })

  it('alarms 45 s before arrival and holds 60 s after', () => {
    const arr = T0 + 15 * MIN
    expect(phaseOf(r, arr - ALARM_LEAD - 1).k).toBe('warn')
    expect(phaseOf(r, arr - ALARM_LEAD).k).toBe('alarm')
    expect(phaseOf(r, arr + ALARM_HOLD - 1).k).toBe('alarm')
    expect(phaseOf(r, arr + ALARM_HOLD).k).toBe('arrived')
    expect(phaseOf(r, arr + END_AFTER).k).toBe('ended')
  })

  it('keeps the warning until live departure from the preceding stop, including confirmation', () => {
    const short = structuredClone(A)
    const arr = T0 + 15 * MIN
    short.calls[4].schedDep = arr - 2 * MIN
    short.calls[4].dep = arr - 40_000
    const r = ride([leg(short)])
    expect(phaseOf(r, arr - 45_000).k).toBe('warn')
    expect(phaseOf(r, arr - 40_000).k).toBe('alarm')
    r.confirmed.push(0)
    expect(phaseOf(r, arr - 40_001).k).toBe('warn')
    expect(phaseOf(r, arr - 40_000).k).toBe('arrived')
  })

  it('allows at least 20 s on a short hop, but never alarms before boarding', () => {
    const short = structuredClone(A)
    const arr = T0 + 15 * MIN
    short.calls[4].dep = arr - 10_000
    expect(phaseOf(ride([leg(short)]), arr - 20_001).k).toBe('warn')
    expect(phaseOf(ride([leg(short)]), arr - 20_000).k).toBe('alarm')
    const single = ride([leg(short, 4)])
    expect(phaseOf(single, arr - 10_001).k).toBe('access')
    expect(completed(single, arr - 10_001)).toBe(false)
    expect(phaseOf(single, arr - 10_000).k).toBe('alarm')
  })

  it('a confirmed alarm ends at once', () => {
    const arr = T0 + 15 * MIN
    expect(phaseOf(ride([leg(A)], { confirmed: [0] }), arr - 30_000).k).toBe('arrived')
  })

  it('delays move warning and alarm (F-24)', () => {
    const late = structuredClone(A)
    for (const c of late.calls.slice(3)) { c.arr! += 3 * MIN; c.dep! += 3 * MIN }
    const p = phaseOf(ride([leg(late)]), T0 + 15 * MIN)
    expect(p.k).toBe('ride')
    expect(phaseOf(ride([leg(late)]), T0 + 18 * MIN - ALARM_LEAD).k).toBe('alarm')
  })

  it('shows the transfer card after the first alarm and runs the second leg', () => {
    const r2 = ride([leg(A), leg(B)])
    expect(phaseOf(r2, T0 + 15 * MIN + ALARM_HOLD)).toMatchObject({ k: 'transfer', line: 'U2', stop: 'X0', bright: true, tight: false })
    expect(phaseOf(r2, T0 + 18 * MIN + 30_000)).toMatchObject({ k: 'transfer', bright: false })
    expect(phaseOf(r2, T0 + 19 * MIN)).toMatchObject({ k: 'ride', leg: 1, remaining: 2 })
    expect(phaseOf(r2, T0 + 21 * MIN)).toMatchObject({ k: 'warn', leg: 1, exit: 'X2' })
  })

  it('early warning two stops ahead only when switched on (F-27)', () => {
    expect(phaseOf(ride([leg(A)]), T0 + 11 * MIN).k).toBe('ride')
    expect(phaseOf(ride([leg(A)], { early: true }), T0 + 11 * MIN)).toMatchObject({ k: 'early', exit: 'S5' })
  })

  it('flags tight connections under 3 min', () => {
    const C = trip('c', 'U2', ['X0', 'X1'], T0 + 17 * MIN)
    expect(phaseOf(ride([leg(A), leg(C)]), T0 + 15 * MIN + ALARM_HOLD)).toMatchObject({ k: 'transfer', tight: true })
  })
})

describe('progressOf', () => {
  const progress = (r: Ride, t: number) => progressOf(r, rideState(r, t), t)

  it('counts a transfer once and keeps the delay of the arriving leg', () => {
    const first = structuredClone(A)
    first.calls[5].schedArr = T0 + 13 * MIN
    first.calls[4].schedArr = T0 + 13 * MIN - 59_999
    const second = trip('b', 'U2', ['S5', 'X1', 'X2'], T0 + 19 * MIN)
    const r = ride([leg(first, 3), leg(second)])
    const before = progress(r, T0 + 13 * MIN)
    expect(before).toMatchObject({ leg: 0, toEnd: 3, toExit: 1, exitArrives: T0 + 15 * MIN, arrives: T0 + 23 * MIN })
    expect(before.stops.map(s => s.name)).toEqual(['S3', 'S4', 'S5', 'X1', 'X2'])
    expect(before.stops[1].lateMin).toBe(0)
    expect(before.stops[2]).toMatchObject({ state: 'exit', lateMin: 2, leg: 0 })
    // The planned time lets the phone show the old time next to the new one.
    expect(before.stops[2].planned).toBe(T0 + 13 * MIN)
    expect(before.stops[3].planned).toBe(before.stops[3].time)
    expect(progress(r, T0 + 17 * MIN)).toMatchObject({ leg: 1, toExit: 2, toEnd: 2 })
    expect(progress(r, T0 + 21 * MIN).stops[3].state).toBe('here')
  })

  it('marks the current stop, counts down and follows the position-adjusted arrival through the receipt', () => {
    const r = ride([leg(A)])
    const mid = progress(r, T0 + 11 * MIN)
    expect(mid.stops.map(s => s.state)).toEqual(['passed', 'passed', 'passed', 'here', 'ahead', 'exit'])
    expect(mid).toMatchObject({ toExit: 2, toEnd: 2 })
    expect(progress({ ...r, early: true }, T0 + 11 * MIN)).toEqual(mid)
    expect(progress(r, T0 + 13 * MIN).toExit).toBe(1)
    const eta = T0 + 16 * MIN
    r.near = [{ t: eta - MIN, eta }]
    expect(progress(r, eta - 1)).toMatchObject({ toExit: 1, arrives: eta, exitArrives: eta })
    expect(progress(r, eta).toExit).toBe(0)
    expect(progress(r, eta + MIN)).toMatchObject({ toEnd: 0, toExit: 0, arrives: eta })
  })

  it('before boarding includes only the selected stops and no travelled part on the walk', () => {
    const r = ride([leg(A, 2, 4)], { walkMin: 2 })
    expect(progress(r, T0)).toEqual({
      leg: 0, toExit: 2, toEnd: 2, arrives: T0 + 13 * MIN, exitArrives: T0 + 13 * MIN,
      stops: [
        { leg: 0, name: 'S2', state: 'ahead', time: T0 + 9 * MIN, planned: T0 + 9 * MIN, lateMin: 0 },
        { leg: 0, name: 'S3', state: 'ahead', time: T0 + 11 * MIN, planned: T0 + 11 * MIN, lateMin: 0 },
        { leg: 0, name: 'S4', state: 'exit', time: T0 + 13 * MIN, planned: T0 + 13 * MIN, lateMin: 0 },
      ],
    })
  })
})

describe('rideState', () => {
  it('marks stale data after 90 s and no data after 5 min, only while riding', () => {
    const r = ride([leg(A)])
    expect(rideState(r, T0 + 1 * MIN).stale).toBe(false) // access phase
    expect(rideState(r, T0 + 6 * MIN)).toMatchObject({ stale: true, noData: true })
    expect(rideState(ride([leg(A)], { fetchedAt: [T0 + 5 * MIN] }), T0 + 6 * MIN)).toMatchObject({ stale: false, noData: false })
  })
})

describe('pollDelay', () => {
  it('polls every 30 s, 15 s near the exit, backs off on errors', () => {
    const r = ride([leg(A)])
    expect(pollDelay(rideState(r, T0 + 5 * MIN), 0)).toBe(30_000)
    expect(pollDelay(rideState(r, T0 + 11 * MIN), 0)).toBe(15_000)
    expect(pollDelay(rideState(r, T0 + 5 * MIN), 1)).toBe(30_000)
    expect(pollDelay(rideState(r, T0 + 5 * MIN), 5)).toBe(120_000)
  })
})

describe('mergeTrip', () => {
  it('finds boarding and exit again in the full trip', () => {
    const part = leg(trip('a', '10', ['S2', 'S3', 'S4'], T0))
    part.trip.calls.forEach(c => (c.stop.id = `a-${c.stop.name}`))
    const full = trip('a', '10', ['S0', 'S1', 'S2', 'S3', 'S4', 'S5'], T0)
    const m = mergeTrip(part, full)
    expect([m.boardIdx, m.exitIdx]).toEqual([2, 4])
    expect(m.trip.calls).toHaveLength(6)
  })
})

describe('missed connection (F-26)', () => {
  const late = structuredClone(A)
  for (const c of late.calls.slice(3)) { c.arr! += 5 * MIN; c.dep! += 5 * MIN } // arrives S5 at T0+20, B left at T0+19

  it('is missed when the first vehicle arrives after the second leaves, or the second is cancelled', () => {
    expect(missed(ride([leg(A), leg(B)]), 1)).toBe(false)
    expect(missed(ride([leg(late), leg(B)]), 1)).toBe(true)
    const gone = structuredClone(B)
    gone.calls[0].cancelled = true
    expect(missed(ride([leg(A), leg(gone)]), 1)).toBe(true)
    expect(missed(ride([leg(A)]), 0)).toBe(false)
  })

  it('shows the missed card after getting off instead of riding a leg that is gone', () => {
    const r = ride([leg(late), leg(B)])
    expect(phaseOf(r, T0 + 20 * MIN - ALARM_LEAD).k).toBe('alarm')
    expect(phaseOf(r, T0 + 20 * MIN + ALARM_HOLD)).toMatchObject({ k: 'missed', leg: 1, line: 'U2', stop: 'S5' })
    expect(phaseOf(r, T0 + 30 * MIN - 1).k).toBe('missed') // 10 min after getting off
    expect(phaseOf(r, T0 + 30 * MIN).k).toBe('ended')
  })

  it('a new connection replaces the missed leg and is marked on the transfer card', () => {
    const next = trip('b2', 'U2', ['X0', 'X1', 'X2'], T0 + 29 * MIN)
    const r = replaceFrom(ride([leg(late), leg(B)], { confirmed: [0, 1] }), 1, [leg(next)], T0 + 20 * MIN)
    expect(r.legs.map(l => l.trip.tripId)).toEqual(['a', 'b2'])
    expect(r.confirmed).toEqual([0])
    expect(r.fetchedAt).toHaveLength(2)
    expect(phaseOf(r, T0 + 21 * MIN)).toMatchObject({ k: 'transfer', leg: 1, alt: true, time: T0 + 29 * MIN, from: 'S5', stop: 'X0' })
    expect(phaseOf(r, T0 + 29 * MIN)).toMatchObject({ k: 'ride', leg: 1 })
  })

  it('an ordinary change is not marked as a replacement', () => {
    expect(phaseOf(ride([leg(A), leg(B)]), T0 + 16 * MIN)).toMatchObject({ k: 'transfer', alt: false })
  })
})

describe('uncertain data (U-07, D-07)', () => {
  it('marks a trip without live times while riding, not before departure', () => {
    const r = ride([leg({ ...A, realtime: false })], { fetchedAt: [T0 + 6 * MIN] })
    expect(rideState(r, T0 + 1 * MIN).timetable).toBe(false)
    expect(rideState(r, T0 + 6 * MIN)).toMatchObject({ timetable: true, stale: false })
    expect(rideState(ride([leg(A)], { fetchedAt: [T0 + 6 * MIN] }), T0 + 6 * MIN).timetable).toBe(false)
  })

  it('reports a cancelled trip, boarding stop or exit stop', () => {
    expect(rideState(ride([leg(A)]), T0).cancelled).toBe(false)
    expect(rideState(ride([leg({ ...A, cancelled: true })]), T0).cancelled).toBe(true)
    const skipped = structuredClone(A)
    skipped.calls[5].cancelled = true
    expect(rideState(ride([leg(skipped)]), T0 + 8 * MIN).cancelled).toBe(true)
    const other = structuredClone(A)
    other.calls[2].cancelled = true // a stop the rider only passes
    expect(rideState(ride([leg(other)]), T0 + 8 * MIN).cancelled).toBe(false)
  })

  it('treats a cancelled connecting trip as a missed connection (F-26)', () => {
    expect(missed(ride([leg(A), leg({ ...B, cancelled: true })]), 1)).toBe(true)
  })
})

describe('pollDelay before departure (D-12)', () => {
  it('polls less often while the departure is far off', () => {
    const far = ride([leg(trip('f', '10', ['S0', 'S1'], T0 + 30 * MIN))])
    expect(pollDelay(rideState(far, T0), 0, T0)).toBe(120_000)
    expect(pollDelay(rideState(far, T0 + 22 * MIN), 0, T0 + 22 * MIN)).toBe(60_000)
    expect(pollDelay(rideState(far, T0 + 28 * MIN), 0, T0 + 28 * MIN)).toBe(30_000)
  })

  it('does the same while waiting for a connection', () => {
    const late = trip('l', 'U2', ['X0', 'X1', 'X2'], T0 + 40 * MIN)
    const r = ride([leg(A), leg(late)])
    const t = T0 + 15 * MIN + ALARM_HOLD
    expect(rideState(r, t).phase.k).toBe('transfer')
    expect(pollDelay(rideState(r, t), 0, t)).toBe(120_000)
  })
})

describe('mergeTrip without a match', () => {
  it('hands back the same leg, so the caller knows nothing was updated', () => {
    const l = leg(A)
    expect(mergeTrip(l, trip('z', '99', ['Q0', 'Q1'], T0))).toBe(l)
  })
})

describe('isRide (R-12)', () => {
  it('accepts a ride as it is stored', () => {
    expect(isRide(JSON.parse(JSON.stringify(ride([leg(A), leg(B)]))))).toBe(true)
  })

  it('rejects broken data instead of letting it crash the ride view', () => {
    expect(isRide(null)).toBe(false)
    expect(isRide({ legs: [], confirmed: [], fetchedAt: [], startedAt: T0 })).toBe(false)
    expect(isRide({ legs: [{}], confirmed: [], fetchedAt: [], startedAt: T0 })).toBe(false)
    expect(isRide({ ...ride([leg(A)]), legs: [{ ...leg(A), exitIdx: 99 }] })).toBe(false)
    expect(isRide({ ...ride([leg(A)]), legs: [{ ...leg(A), boardIdx: 3, exitIdx: 3 }] })).toBe(false)
    expect(isRide({ ...ride([leg(A)]), confirmed: undefined })).toBe(false)
  })
})

describe('receipt (A-01, A-03)', () => {
  /**
   * Runs the ride second by second, as the app's tick does, and logs the hints. `prev` has no
   * default on purpose: undefined means "restarted", and a default would turn it into null.
   */
  function run(r: Ride, from: number, to: number, prev: string | null | undefined) {
    for (let t = from; t <= to; t += 1000) {
      // The poll keeps the live times fresh; without it the alarm would be "Soon" (C6).
      r.fetchedAt = r.legs.map(() => t)
      prev = noteHint(r, rideState(r, t), t, prev).key
    }
    return prev
  }

  it('the quiet states are no hints', () => {
    const r = ride([leg(A), leg(B)])
    for (const t of [T0, T0 + 6 * MIN, T0 + 18 * MIN + 30_000, T0 + 23 * MIN + ALARM_HOLD]) expect(hintOf(r, rideState(r, t))).toBeNull()
  })

  it('a direct ride gives two hints: get off next, get off now', () => {
    const r = ride([leg(A)])
    run(r, T0, T0 + 17 * MIN, null)
    expect(r.hints!.map(h => h.k)).toEqual(['warn', 'alarm'])
    expect(r.hints![0]).toMatchObject({ leg: 0, what: 'S5', t: T0 + 13 * MIN })
    const rc = receiptOf(r)
    expect(rc).toMatchObject({ dest: 'Work', min: 10, inputs: 0, stop: 'S5', lines: ['10'] })
    expect(receiptLine(rc)).toBe('2 hints · 0 inputs · 10 min')
    expect(rc.hints.map(hintText)).toEqual(['Get off next · S5', 'Get off now · S5'])
  })

  it('a ride with one change: three hints for the first leg, two for the last (A-03)', () => {
    const r = ride([leg(A), leg(B)])
    run(r, T0, T0 + 25 * MIN, null)
    expect(r.hints!.map(h => `${h.k}:${h.leg}`)).toEqual(['warn:0', 'alarm:0', 'transfer:1', 'warn:1', 'alarm:1'])
    expect(r.hints![2].what).toBe('U2')
  })

  it('the early warning is one more hint per leg when it is switched on (F-27)', () => {
    const r = ride([leg(A)], { early: true })
    run(r, T0, T0 + 17 * MIN, null)
    expect(r.hints!.map(h => h.k)).toEqual(['early', 'warn', 'alarm'])
  })

  it('a hint that comes back after a delay counts again, the same hint after a restart does not', () => {
    const r = ride([leg(structuredClone(A))])
    const key = run(r, T0, T0 + 13 * MIN + 5000, null)
    expect(key).toBe('warn:0')
    run(r, T0 + 13 * MIN + 6000, T0 + 13 * MIN + 20_000, undefined) // app restarted during the warning
    expect(r.hints).toHaveLength(1)
    for (const c of r.legs[0].trip.calls.slice(4)) { c.arr! += 4 * MIN; c.dep! += 4 * MIN } // S4 leaves 4 min later
    const quiet = run(r, T0 + 13 * MIN + 21_000, T0 + 14 * MIN, 'warn:0')
    expect(quiet).toBeNull()
    run(r, T0 + 14 * MIN, T0 + 18 * MIN, quiet)
    expect(r.hints!.map(h => h.k)).toEqual(['warn', 'warn'])
  })

  it('counts a singular right and survives storage', () => {
    const r = ride([leg(A)], { inputs: 1, hints: [{ k: 'alarm', leg: 0, t: T0, what: 'S5' }] })
    expect(receiptLine(receiptOf(r))).toBe('1 hint · 1 input · 10 min')
    expect(isReceipt(JSON.parse(JSON.stringify(receiptOf(r))))).toBe(true)
    expect(isReceipt({ dest: 'Work', hints: 'none' })).toBe(false)
    expect(isReceipt(null)).toBe(false)
    expect(receiptOf({ ...r, hints: 'x' as never, inputs: undefined }).hints).toEqual([])
  })

  it('only a ride that reached the destination is completed', () => {
    const r = ride([leg(A)])
    expect(completed(r, T0 + 10 * MIN)).toBe(false)
    expect(completed(r, T0 + 15 * MIN)).toBe(true)
    const late = structuredClone(A)
    for (const c of late.calls.slice(3)) { c.arr! += 5 * MIN; c.dep! += 5 * MIN }
    expect(completed(ride([leg(late), leg(B)]), T0 + 40 * MIN)).toBe(false)
  })
})

describe('position cross-check (D-08)', () => {
  const SEC = 1000
  const STEP = 0.0054 // degrees of latitude: stops 600 m apart
  /** Like `trip`, with the stops on a straight line, `gap` × 600 m apart. */
  function geoTrip(id: string, n: number, start: number, realtime: boolean, gap = 1): Trip {
    const t = trip(id, '170', Array.from({ length: n }, (_, k) => `P${k}`), start)
    t.calls.forEach((c, k) => { c.stop.lat = 52 + k * STEP * gap; c.stop.lon = 9.7 })
    return { ...t, realtime }
  }
  /** A position `x` stops along the line (2.5 = halfway between P2 and P3). */
  const at = (x: number, gap = 1) => ({ lat: 52 + x * STEP * gap, lon: 9.7 })
  /** Where a vehicle running `lag` behind the times of `G` is at `t`. */
  const lagging = (t: number, lag: number) => at(Math.max(0, Math.min(5, (t - lag - (T0 + 5 * MIN)) / (2 * MIN))))

  const G = geoTrip('g', 6, T0 + 5 * MIN, false) // P0 at T0+5 … P5 at T0+15, no live times
  const arr = T0 + 15 * MIN

  it('"close" is 300 m, more for a fast vehicle, 1.5 km at most', () => {
    expect(nearRadius(leg(G))).toBe(300) // 600 m in 2 min
    const fast = geoTrip('f', 3, T0, true, 10) // 6 km in 2 min = 50 m/s
    expect(nearRadius(leg(fast))).toBe(1500)
    const train = geoTrip('s', 3, T0, true, 4) // 2.4 km in 2 min = 20 m/s
    expect(nearRadius(leg(train))).toBeCloseTo(900, -1)
  })

  it('is left out where a position cannot tell the stops apart', () => {
    expect(posUsable(leg(G))).toBe(true)
    expect(posUsable(leg(geoTrip('h', 2, T0, false, 0.6)))).toBe(false) // one hop of 360 m
    expect(posUsable(leg(A))).toBe(false) // stops without coordinates
    expect(positionLeg(ride([leg(A)]), T0 + 13 * MIN)).toBe(-1)
  })

  it('checks only on board over the last two stops', () => {
    const r = ride([leg(G)])
    expect(positionLeg(r, T0)).toBe(-1) // before departure
    expect(positionLeg(r, T0 + 10 * MIN)).toBe(-1) // three stops to go
    expect(positionLeg(r, T0 + 11 * MIN)).toBe(0)
    expect(positionLeg(r, arr - 10 * SEC)).toBe(0)
    expect(notePosition(r, T0 + 10 * MIN, at(4.9))).toBe(false)
    expect(r.near).toBeUndefined()
  })

  it('a late vehicle without live times: the count is held back, the alarm waits until it is close', () => {
    const r = ride([leg(G)])
    const lag = 3 * MIN
    const seen: string[] = []
    for (let t = T0 + 11 * MIN; t <= T0 + 21 * MIN; t += 10 * SEC) {
      notePosition(r, t, lagging(t, lag))
      const p = phaseOf(r, t)
      const k = p.k === 'ride' ? `ride ${p.remaining}` : p.k
      if (seen[seen.length - 1] !== k) seen.push(k)
      // The timetable alone would say "get off now" from 14:15 on; the vehicle is there at 18:00.
      if (t < T0 + 17 * MIN) expect(p.k).not.toBe('alarm')
    }
    expect(seen).toEqual(['ride 4', 'ride 3', 'ride 2', 'warn', 'alarm', 'arrived', 'ended'])
    // Close to the stop (300 m = halfway down the last 600 m, at 17:00) the alarm starts. The
    // 300 m left take a minute at the planned 5 m/s, which is when the vehicle really arrives.
    expect(r.near![0]!.t).toBe(T0 + 17 * MIN)
    expect(Math.abs(exitAt(r, 0) - (T0 + 18 * MIN))).toBeLessThan(SEC)
    expect(phaseOf(r, T0 + 18 * MIN + 30 * SEC).k).toBe('alarm')
    expect(phaseOf(r, T0 + 19 * MIN + SEC).k).toBe('arrived')
    expect(rideState(r, T0 + 17 * MIN).byPos).toBe(true)
  })

  it('holds only as long as checks come in: 25 s without one and the timetable counts again', () => {
    const r = ride([leg(G)])
    const t = arr - 20 * SEC
    expect(notePosition(r, t, at(2.5))).toBe(true)
    expect(r.pos).toMatchObject({ leg: 0, hold: true })
    expect(r.pos!.d).toBeCloseTo(1500, -1) // 2.5 stops of 600 m
    expect(heldBack(r, 0, t)).toBe(2)
    expect(phaseOf(r, t)).toMatchObject({ k: 'ride', remaining: 3 })
    const progress = progressOf(r, rideState(r, t), t)
    expect(progress).toMatchObject({ toExit: 3, toEnd: 3, exitArrives: t + 70_000 })
    expect(progress.stops[2]).toMatchObject({ name: 'P2', state: 'here' })
    expect(phaseOf(r, t + POS_MAX_AGE - 1).k).toBe('ride')
    expect(heldBack(r, 0, t + POS_MAX_AGE + 1)).toBeNull()
    expect(phaseOf(r, t + POS_MAX_AGE + 1).k).toBe('alarm')
  })

  it('live times are trusted: a far position does not hold the alarm', () => {
    const r = ride([leg({ ...G, realtime: true })], { fetchedAt: [arr - MIN] })
    expect(notePosition(r, arr - 30 * SEC, at(2.5))).toBe(false)
    expect(r.pos!.hold).toBe(false)
    expect(phaseOf(r, arr - 30 * SEC).k).toBe('alarm')
    // Stale for more than 90 s, they are not.
    const old = ride([leg({ ...G, realtime: true })], { fetchedAt: [T0] })
    expect(notePosition(old, arr - 30 * SEC, at(2.5))).toBe(true)
    expect(phaseOf(old, arr - 30 * SEC).k).toBe('ride')
  })

  it('a short GPS estimate cannot turn a normal hop into a short one before departure', () => {
    const r = ride([leg(G)])
    const t = T0 + 12 * MIN
    notePosition(r, t, at(4.6)) // ETA in 48 s, previous departure in 60 s
    expect(exitAt(r, 0)).toBe(arr)
    expect(phaseOf(r, t + 59 * SEC).k).toBe('warn')
    expect(phaseOf(r, t + 60 * SEC).k).toBe('alarm')
  })

  it('remembers proximity before departure but waits to alarm until the previous stop is left', () => {
    const r = ride([leg({ ...G, realtime: true })], { fetchedAt: [T0 + 11 * MIN] })
    const t = T0 + 13 * MIN - 10 * SEC
    expect(phaseOf(r, t)).toMatchObject({ k: 'ride', remaining: 2 })
    expect(notePosition(r, t, at(4.6))).toBe(true) // 240 m before the stop
    expect(phaseOf(r, t)).toMatchObject({ k: 'warn', exit: 'P5' })
    expect(completed(r, t)).toBe(false)
    expect(phaseOf(r, t + 10 * SEC).k).toBe('alarm')
    expect(notePosition(r, t + 10 * SEC, at(4.9))).toBe(false) // seen once is enough
    const eta = r.near![0]!.eta // 240 m at 5 m/s: 48 s
    expect(r.near![0]!.t).toBe(t)
    expect(Math.abs(eta - (t + 48 * SEC))).toBeLessThan(SEC)
    expect(phaseOf(r, eta + ALARM_HOLD - 1).k).toBe('alarm')
    expect(phaseOf(r, eta + ALARM_HOLD).k).toBe('arrived')
    expect(phaseOf({ ...r, confirmed: [0] }, t + 11 * SEC).k).toBe('arrived')
    expect(completed(r, t + 10 * SEC)).toBe(true)
    expect(receiptOf(r).end).toBe(eta)
  })

  it('a connection counts as missed once the position shows the rider cannot reach it', () => {
    const next = trip('n', 'U2', ['X0', 'X1', 'X2'], arr + 2 * MIN)
    const r = ride([leg(G), leg(next)])
    expect(missed(r, 1)).toBe(false)
    notePosition(r, arr + 30 * SEC, at(3)) // 1200 m away, 90 s before the U2 leaves
    expect(missed(r, 1)).toBe(false) // could still arrive 45 s later, 45 s before it leaves
    notePosition(r, arr + 50 * SEC, at(3.3))
    expect(missed(r, 1)).toBe(true) // earliest arrival now 25 s before it leaves
  })

  it('a replaced leg starts without the old position marks', () => {
    const next = trip('n', 'U2', ['X0', 'X1', 'X2'], arr + 20 * MIN)
    const r = ride([leg(G), leg(B)], { near: [{ t: T0, eta: T0 + MIN }, { t: T0 + MIN, eta: T0 + 2 * MIN }], pos: { leg: 1, d: 900, t: T0, hold: true } })
    const fresh = replaceFrom(r, 1, [leg(next)], T0)
    expect(fresh.near).toEqual([{ t: T0, eta: T0 + MIN }])
    expect(fresh.pos).toBeUndefined()
  })
})

// ───────── F-29: platform changes, alerts, a skipped stop ─────────


describe('notices (F-29)', () => {
  it('an alert counts only while in force, not as information, and a lift only for a wheelchair', () => {
    const now = T0
    expect(alertMatters({ head: 'Diversion', effect: 'DETOUR' }, now)).toBe(true)
    expect(alertMatters({ head: 'New timetable', severity: 'INFO' }, now)).toBe(false)
    expect(alertMatters({ head: 'Extra trains', effect: 'ADDITIONAL_SERVICE' }, now)).toBe(false)
    expect(alertMatters({ head: 'Later', when: [[now + MIN, now + 2 * MIN]] }, now)).toBe(false)
    expect(alertMatters({ head: 'Now', when: [[now - MIN, now + MIN]] }, now)).toBe(true)
    expect(alertMatters({ head: 'Lift', effect: 'ACCESSIBILITY_ISSUE' }, now)).toBe(false)
    expect(alertMatters({ head: 'Lift', effect: 'ACCESSIBILITY_ISSUE' }, now, true)).toBe(true)
  })

  it('takes alerts of the trip and of the stops still ahead, once each', () => {
    const t = structuredClone(A)
    t.alerts = [{ head: 'Diversion after S2' }]
    t.calls[1].alerts = [{ head: 'S1 closed' }]
    t.calls[4].alerts = [{ head: 'Diversion after S2' }, { head: 'S4 moved' }]
    const r = ride([leg(t)])
    expect(legAlerts(r, 0, T0).map(a => a.head)).toEqual(['Diversion after S2', 'S1 closed', 'S4 moved'])
    // Past S1 its alert no longer matters.
    expect(legAlerts(r, 0, T0 + 8 * MIN).map(a => a.head)).toEqual(['Diversion after S2', 'S4 moved'])
  })

  it('a platform change is a notice before boarding, bright for a minute after it was first shown', () => {
    const t = structuredClone(B)
    Object.assign(t.calls[0], { track: '7', schedTrack: '4' })
    const r = ride([leg(A), leg(t)])
    expect(trackChange(r.legs[1])).toEqual({ now: '7', was: '4' })
    const now = T0 + 17 * MIN // transfer phase
    const ns = noticesOf(r, rideState(r, now), now)
    expect(ns.map(n => n.key)).toEqual(['track:1:7'])
    expect(brightNotice(r, ns, now)?.k).toBe('track')
    expect(markSeen(r, ns[0], now)).toBe(true)
    expect(markSeen(r, ns[0], now + 5000)).toBe(false)
    expect(brightNotice(r, ns, now + NOTICE_BRIGHT - 1)?.k).toBe('track')
    expect(brightNotice(r, ns, now + NOTICE_BRIGHT)).toBeNull()
    // Hidden by a swipe: not bright any more.
    expect(brightNotice({ ...r, seen: undefined, hidden: ['track:1:7'] }, ns, now)).toBeNull()
  })

  it('no notice while getting off matters more', () => {
    const t = structuredClone(A)
    t.alerts = [{ head: 'Diversion' }]
    const r = ride([leg(t)])
    const now = T0 + 13 * MIN // warn
    expect(rideState(r, now).phase.k).toBe('warn')
    expect(noticesOf(r, rideState(r, now), now)).toEqual([])
  })

  it('a bright notice is the hint of the moment, and two alerts are two hints', () => {
    const t = structuredClone(A)
    t.alerts = [{ head: 'Diversion' }, { head: 'Crowded' }]
    const r = ride([leg(t)])
    const now = T0 + 6 * MIN
    const v = rideState(r, now)
    const [n1, n2] = noticesOf(r, v, now)
    expect(hintOf(r, v, n1)).toEqual({ k: 'alert', leg: 0, what: 'Diversion' })
    expect(hintKey(hintOf(r, v, n1))).not.toBe(hintKey(hintOf(r, v, n2)))
    expect(hintText({ k: 'alert', leg: 0, t: now, what: 'Diversion' })).toBe('Notice · Diversion')
  })

  it('a skipped last stop moves getting off to the stop before it (only the last leg)', () => {
    const t = structuredClone(A)
    t.calls[5].cancelled = true
    const r = ride([leg(t)])
    expect(skipExit(r)).toBe(true)
    expect(r.legs[0].exitIdx).toBe(4)
    expect(r.skipped).toEqual({ leg: 0, stop: 'S5' })
    expect(rideState(r, T0 + 6 * MIN).cancelled).toBe(false)
    expect(noticesOf(r, rideState(r, T0 + 6 * MIN), T0 + 6 * MIN)[0]).toMatchObject({ k: 'skipped', what: 'S5' })
    // Nothing to do the second time, and not when the whole trip is cancelled.
    expect(skipExit(r)).toBe(false)
    const c = structuredClone(A)
    c.cancelled = true
    c.calls[5].cancelled = true
    expect(skipExit(ride([leg(c)]))).toBe(false)
  })
})

describe('an alarm on the timetable alone (C6) and since when it stands (A2)', () => {
  const arr = T0 + 15 * MIN
  const from = arr - ALARM_LEAD
  const fresh = (extra: Partial<Ride> = {}) => ride([leg(structuredClone(A))], { fetchedAt: [from - 30_000], ...extra })

  it('is a hard alarm with live times, from 45 s before arrival', () => {
    const r = fresh()
    expect(rideState(r, from).soon).toBe(false)
    expect(alarmSince(r, 0)).toBe(from)
    expect(hintOf(r, rideState(r, from))).toEqual({ k: 'alarm', leg: 0, what: 'S5' })
  })

  it('says soon without live times, and only during the alarm', () => {
    const r = fresh()
    r.legs[0].trip.realtime = false
    expect(rideState(r, from - 1).soon).toBe(false)
    expect(rideState(r, from).soon).toBe(true)
    expect(hintOf(r, rideState(r, from))).toEqual({ k: 'soon', leg: 0, what: 'S5' })
    expect(hintText({ k: 'soon', leg: 0, t: from, what: 'S5' })).toBe('Soon: S5')
  })

  it('says soon when the data was older than 90 s as the alarm began, not when it ages during it', () => {
    expect(rideState(fresh({ fetchedAt: [from - 91_000] }), from).soon).toBe(true)
    const r = fresh({ fetchedAt: [from - 80_000] })
    expect(rideState(r, from + 30_000)).toMatchObject({ stale: true, soon: false })
  })

  it('turns hard once the position is close, and counts from then', () => {
    const r = fresh()
    r.legs[0].trip.realtime = false
    let key = noteHint(r, rideState(r, from), from, null).key
    r.near = [{ t: from + 20_000, eta: arr + 10_000 }]
    const v = rideState(r, from + 20_000)
    expect(v).toMatchObject({ soon: false, phase: { k: 'alarm' } })
    expect(alarmSince(r, 0)).toBe(from + 20_000)
    key = noteHint(r, v, from + 20_000, key).key
    expect(r.hints!.map(h => h.k)).toEqual(['soon', 'alarm'])
    expect(key).toBe('alarm:0')
  })

  it('does not count the confirming press as an input', () => {
    const alarm = phaseOf(fresh(), from)
    expect(countsAsInput(alarm, 'tap')).toBe(false)
    expect(countsAsInput(alarm, 'down')).toBe(true)
    expect(countsAsInput(phaseOf(fresh(), from - 1), 'tap')).toBe(true)
    expect(countsAsInput({ k: 'arrived', dest: 'Work' }, 'tap')).toBe(false)
  })
})
