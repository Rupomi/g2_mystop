import { boardTime, exitTime, type Alert, type Call, type LatLon, type RideLeg, type Trip } from './model'
import type { Move } from './walk'
import { distance } from './transitous'

// The ride state is a pure function of the clock and the last known stop times (D-04).
// Nothing is counted up by timers: after every wake-up, reload or tunnel the same call
// gives the right answer again.

export interface Ride {
  /** Ride legs in order (walks are implied between them). */
  legs: RideLeg[]
  /** Final destination as the user knows it (favorite name or stop name). */
  dest: string
  startedAt: number
  /** Last successful realtime update, per leg index (epoch ms). */
  fetchedAt: number[]
  /** Leg indices whose "get off now" alarm the user confirmed. */
  confirmed: number[]
  /** F-27: extra heads-up two stops ahead (per favorite, off by default). */
  early?: boolean
  /** Minutes on foot to the first stop (phone timeline). */
  walkMin?: number
  /** F-26: leg indices that replace a missed connection. */
  alt?: number[]
  /** F-26: how often a new connection was looked up (capped, D-13). */
  replans?: number
  /** A-03: every hint the glasses showed on this ride, in order (the receipt at arrival). */
  hints?: Hint[]
  /** A-01: presses and swipes on the glasses between the start of the ride and arrival. */
  inputs?: number
  /** D-08: per leg, when the rider first came close to the exit stop, and the arrival that gives (null = not yet). */
  near?: (Near | null)[]
  /** D-08: the last position check near the end of a leg. Only the distance is kept, never the position. */
  pos?: PosCheck
  /** F-35: the walk before each ride leg, step by step (index 0 = to the first stop). */
  walks?: (Move[] | null)[]
  /** D2: the planned minutes of the walk before each ride leg (null without one), for the buffer at a change. */
  walkMins?: (number | null)[]
  /** F-08, D2: planned from a chosen start: the metres from it to the first stop. */
  startM?: number
  /** F-34: the source's id of the connection from leg `from` on, to refresh all of it at once. */
  itin?: { id: string; from: number }
  /** F-34: refreshing the whole connection failed this often in a row (2 = off for this ride). */
  itinErr?: number
  /** F-36: planned for a wheelchair: lift and ramp alerts count. */
  wheelchair?: boolean
  /** F-29: when each notice was first shown (bright for a minute after that). */
  seen?: Record<string, number>
  /** F-29: notices the rider swiped away. */
  hidden?: string[]
  /** F-29: the exit stop of a leg was skipped by the vehicle; the ride now ends one stop earlier. */
  skipped?: { leg: number; stop: string }
}

export interface Near {
  /** When the position was first seen close to the exit stop. */
  t: number
  /** Arrival estimated from it: the distance left at the planned speed into the stop. */
  eta: number
}

export interface PosCheck {
  leg: number
  /** Metres to the exit stop of `leg`. */
  d: number
  t: number
  /** The times are uncertain and the rider is not close yet: the alarm waits (see `exitAt`). */
  hold: boolean
}

export type HintKind = 'early' | 'warn' | 'soon' | 'alarm' | 'transfer' | 'missed' | 'cancelled' | 'track' | 'alert' | 'skipped'

/** One hint as it was shown. `what` is the stop (early, warn, soon, alarm) or the line it was about. */
export interface Hint {
  k: HintKind
  leg: number
  t: number
  what: string
}

export const ALARM_LEAD = 45_000 // F-22: alarm at actual arrival − 45 s
export const MIN_ALARM_LEAD = 20_000 // C1: leave time to react even on a short hop
export const ALARM_HOLD = 60_000 // F-22: alarm holds until 60 s after arrival
export const END_AFTER = 120_000 // F-30: ride ends 2 min after arrival
export const TRANSFER_BRIGHT = 90_000 // transfer card stays bright this long, then dims
export const STALE_AFTER = 90_000 // U-07: data older than this gets "~"
export const NO_DATA_AFTER = 5 * 60_000 // D-07
export const TIGHT = 3 * 60_000 // F-25: "tight connection" below 3 min
export const MISSED_GAP = 30_000 // F-26: less than 30 s to change counts as missed
export const MISSED_HOLD = 10 * 60_000 // F-26: the missed card stays this long without a new connection
export const MAX_REPLANS = 3 // F-26: lookups per ride, so a bad day does not flood the source
export const NEAR_M = 300 // D-08: "close to the exit stop" (more for fast vehicles, see nearRadius)
export const NEAR_MAX = 1500
export const POS_MARGIN = 150 // slack for an imprecise position
export const POS_EVERY = 10_000 // D-08: one position check every 10 s over the last two stops
export const POS_MAX_AGE = 25_000 // two missed checks: the timetable alone counts again
export const POS_HOLD_MAX = 30 * 60_000 // the position holds the alarm back this long after the planned arrival at most
export const NOTICE_BRIGHT = 60_000 // F-29: a notice stays bright this long after it was first shown
export const ITIN_MAX_ERR = 2 // F-34: after this many failed refreshes in a row the ride polls trip by trip

export type Phase =
  /** Before departure: walking to the stop or waiting there (F-18). */
  | { k: 'access'; leg: number; stop: string; time: number; line: string; headsign: string; track?: string }
  /** On board, quiet (F-20). `next` = upcoming calls up to the exit, for the details view. */
  | { k: 'ride'; leg: number; remaining: number; exit: string; next: Call[] }
  /** Two stops to go, only with early warning on (F-27). */
  | { k: 'early'; leg: number; exit: string; next: Call[] }
  /** One stop to go (F-21). */
  | { k: 'warn'; leg: number; exit: string; time: number }
  /** Arriving (F-22). */
  | { k: 'alarm'; leg: number; exit: string; time: number }
  /** Between legs (F-25): next line, platform, minutes left. */
  | { k: 'transfer'; leg: number; line: string; headsign: string; stop: string; track?: string; time: number; bright: boolean; tight: boolean; alt: boolean; from: string }
  /** F-26: the connection is gone and no next one is known (yet). `stop` = where the rider is. */
  | { k: 'missed'; leg: number; line: string; stop: string }
  /** At the destination (F-30). */
  | { k: 'arrived'; dest: string }
  | { k: 'ended' }

export interface RideView {
  phase: Phase
  /** U-07: no update for 90 s. Shown with "~". */
  stale: boolean
  /** U-07: the source has no live times for this trip, so the hints follow the timetable. Shown with "~" too. */
  timetable: boolean
  /** D-07: no live data for 5 min. */
  noData: boolean
  /** D-07: the trip, or the rider's boarding or exit stop on it, is cancelled. */
  cancelled: boolean
  /** D-08: the rider's position steers this leg's alarm right now (held back, or set off close to the stop). */
  byPos: boolean
  /** C6: the alarm is up on the timetable alone, so the glasses say "Soon" and not "Get off now". */
  soon: boolean
}

const callDep = (c: Call) => c.dep ?? c.arr ?? 0
const callArr = (c: Call) => c.arr ?? c.dep ?? 0

// ───────── position cross-check (D-08) ─────────
// Over the last two stops of a leg the app compares the rider's position with the exit stop.
// Close to it, "get off now" still waits for the preceding departure. With uncertain times (no
// live data, or data older than 90 s) and a position that is not close yet, the alarm waits
// and the stop count is held back, so a late vehicle does not set it off minutes early.
// Without a position for 25 s the timetable alone counts again.

const hasPlace = (s: LatLon) => Number.isFinite(s.lat) && Number.isFinite(s.lon) && (s.lat !== 0 || s.lon !== 0)
const exitStop = (l: RideLeg) => l.trip.calls[l.exitIdx].stop

/** Planned speed into the exit stop in m/s (from the stop before it), or 0 when unknown. */
function speedIn(l: RideLeg): number {
  const prev = l.trip.calls[l.exitIdx - 1]
  const exit = l.trip.calls[l.exitIdx]
  const sec = (callArr(exit) - callDep(prev)) / 1000
  return sec > 0 && hasPlace(prev.stop) && hasPlace(exit.stop) ? distance(prev.stop, exit.stop) / sec : 0
}

/**
 * How close counts as "arriving": the distance the vehicle covers in the 45 s of the alarm
 * at its planned speed into the exit stop, at least 300 m, at most 1.5 km.
 */
export function nearRadius(l: RideLeg): number {
  return Math.min(NEAR_MAX, Math.max(NEAR_M, speedIn(l) * (ALARM_LEAD / 1000)))
}

/** Whether a position can tell this leg's exit stop from where the rider boards. */
export function posUsable(l: RideLeg): boolean {
  const a = l.trip.calls[l.boardIdx].stop
  const b = exitStop(l)
  return hasPlace(a) && hasPlace(b) && distance(a, b) > nearRadius(l) + POS_MARGIN
}

/**
 * When the rider gets off leg `i`: the arrival time of the data, unless the position knows
 * better. Close to the stop it is the arrival estimated when that was first seen. While a check holds the
 * alarm (`pos.hold`), it is at least 70 s after that check, so the alarm can start 25 s
 * after the last check that said "not close yet", and no earlier. `wait = 0` gives the
 * earliest arrival that check allows (45 s after it), for judging a connection.
 */
export function exitAt(r: Ride, i: number, wait = POS_MAX_AGE): number {
  const tt = exitTime(r.legs[i])
  const near = r.near?.[i]
  if (near) {
    // A fix while still at the preceding stop can predict arrival before departure.
    // Only the stop times can establish that the last hop really takes under 20 s.
    const departure = previousDeparture(r.legs[i])
    return near.t < departure && near.eta < departure + MIN_ALARM_LEAD ? tt : near.eta
  }
  const p = r.pos
  return p && p.leg === i && p.hold ? Math.max(tt, p.t + wait + ALARM_LEAD) : tt
}

const previousDeparture = (l: RideLeg) => callDep(l.trip.calls[l.exitIdx - 1])

/** The original trigger now starts the warning if the previous stop hasn't been left. */
function alarmTrigger(r: Ride, i: number): number {
  return Math.min(r.near?.[i]?.t ?? Infinity, exitAt(r, i) - ALARM_LEAD)
}

function alarmFrom(r: Ride, i: number): number {
  const leg = r.legs[i]
  const gate = Math.min(previousDeparture(leg), exitAt(r, i) - MIN_ALARM_LEAD)
  return Math.max(boardTime(leg), alarmTrigger(r, i), gate)
}

/** Index of the last call of the leg the vehicle has left, by the times alone. */
function leftIdx(leg: RideLeg, now: number): number {
  let last = leg.boardIdx
  for (let j = leg.boardIdx; j < leg.exitIdx; j++) if (callDep(leg.trip.calls[j]) <= now) last = j
  return last
}

/**
 * The same index when a fresh position check holds it back: a stop does not count as passed
 * while the rider is farther from the exit stop than that stop is. Null when the times stand.
 */
export function heldBack(r: Ride, i: number, now: number): number | null {
  const p = r.pos
  const leg = r.legs[i]
  if (!p || !leg || p.leg !== i || !p.hold || now - p.t > POS_MAX_AGE) return null
  const calls = leg.trip.calls
  const exit = exitStop(leg)
  const tl = leftIdx(leg, now)
  let last = tl
  while (last > leg.boardIdx && hasPlace(calls[last].stop) && p.d > distance(calls[last].stop, exit) + POS_MARGIN) last--
  return last < tl ? last : null
}

/**
 * The leg whose exit stop the position should be checked against right now, or -1: on board,
 * two stops or fewer to go by the times, and the stops far enough apart to tell.
 */
export function positionLeg(r: Ride, now: number): number {
  const p = phaseOf(r, now)
  if (p.k !== 'ride' && p.k !== 'early' && p.k !== 'warn' && p.k !== 'alarm') return -1
  const leg = r.legs[p.leg]
  return posUsable(leg) && leftIdx(leg, now) >= leg.exitIdx - 2 ? p.leg : -1
}

/**
 * Takes a position measured at `now` into the ride (only its distance to the exit stop).
 * Returns whether the ride changed in a way worth saving.
 */
export function notePosition(r: Ride, now: number, at: LatLon): boolean {
  const i = positionLeg(r, now)
  if (i < 0) return false
  const leg = r.legs[i]
  const d = Math.round(distance(at, exitStop(leg)))
  const seen = !!r.near?.[i]
  if (d <= nearRadius(leg)) {
    r.pos = { leg: i, d, t: now, hold: false }
    if (seen) return false
    // Estimate the arrival at the planned speed (15 s to 3 min, 45 s if unknown).
    const v = speedIn(leg)
    const left = v > 0 ? Math.min(180_000, Math.max(15_000, (d / v) * 1000)) : ALARM_LEAD
    const near = Array.from({ length: r.legs.length }, (_, k) => r.near?.[k] ?? null)
    near[i] = { t: now, eta: Math.round(now + left) }
    r.near = near
    return true
  }
  const uncertain = !leg.trip.realtime || now - (r.fetchedAt[i] ?? r.startedAt) > STALE_AFTER
  r.pos = { leg: i, d, t: now, hold: uncertain && !seen && now <= exitTime(leg) + POS_HOLD_MAX }
  return r.pos.hold
}

/**
 * C6: whether the alarm of leg `i` rests on the timetable alone: the trip has no live times, or
 * had none for 90 s when the alarm began, and no position was seen close to the exit stop.
 * Judged at the start of the alarm, so data that goes stale during it does not take "now" back.
 */
function alarmUnconfirmed(r: Ride, i: number): boolean {
  if (r.near?.[i]) return false
  return !r.legs[i].trip.realtime || alarmFrom(r, i) - (r.fetchedAt[i] ?? r.startedAt) > STALE_AFTER
}

/** A2: since when "Get off now" stands for leg `i`: the start of the alarm, or the position that confirmed it. */
export function alarmSince(r: Ride, i: number): number {
  return Math.max(alarmFrom(r, i), r.near?.[i]?.t ?? 0)
}

/** When the alarm of leg `i` is over: confirmed, or 60 s after arrival. */
function alarmOver(r: Ride, i: number, now: number): boolean {
  return now >= exitAt(r, i) + ALARM_HOLD || (r.confirmed.includes(i) && now >= alarmFrom(r, i))
}

export function rideState(r: Ride, now: number): RideView {
  const phase = phaseOf(r, now)
  const leg = 'leg' in phase ? phase.leg : r.legs.length - 1
  const age = now - (r.fetchedAt[leg] ?? r.startedAt)
  const live = phase.k === 'ride' || phase.k === 'early' || phase.k === 'warn' || phase.k === 'alarm'
  const l = 'leg' in phase ? r.legs[phase.leg] : undefined
  return {
    phase,
    stale: live && age > STALE_AFTER,
    timetable: live && !!l && !l.trip.realtime,
    noData: live && age > NO_DATA_AFTER,
    cancelled: !!l && phase.k !== 'missed' && legCancelled(l),
    byPos: live && (!!r.near?.[leg] || (!!r.pos && r.pos.leg === leg && r.pos.hold && now - r.pos.t <= POS_MAX_AGE)),
    soon: phase.k === 'alarm' && alarmUnconfirmed(r, phase.leg),
  }
}

export interface Progress {
  leg: number
  stops: {
    name: string
    time: number
    /** The time in the timetable; equals `time` when the source gives none. */
    planned: number
    lateMin: number
    state: 'passed' | 'here' | 'ahead' | 'exit'
    leg: number
  }[]
  toExit: number
  toEnd: number
  arrives: number
  exitArrives: number
}

/** Use the phase shown on the glasses, including any position hold, for both counts. */
export function progressOf(r: Ride, view: RideView, now: number): Progress {
  const leg = activeLeg(view, r)
  const current = r.legs[leg]
  const exitArrives = exitAt(r, leg)
  const p = view.phase
  let toExit: number
  switch (p.k) {
    case 'ride': toExit = p.remaining; break
    case 'early': toExit = 2; break
    case 'warn': toExit = 1; break
    case 'alarm': toExit = now < exitArrives ? 1 : 0; break
    case 'arrived':
    case 'ended': toExit = 0; break
    default: toExit = current.exitIdx - current.boardIdx
  }
  const here = current.exitIdx - toExit
  const walking = p.k === 'access' && !!r.walkMin
  const stops: Progress['stops'] = []
  let toEnd = toExit
  for (const [i, l] of r.legs.entries()) {
    if (i > leg) toEnd += l.exitIdx - l.boardIdx
    // The change is already listed as the preceding leg's exit.
    for (let k = l.boardIdx + (i ? 1 : 0); k <= l.exitIdx; k++) {
      const call = l.trip.calls[k]
      const state = k === l.exitIdx ? 'exit'
        : i < leg || (i === leg && k < here) ? 'passed'
        : i === leg && k === here && !walking ? 'here' : 'ahead'
      const time = callArr(call)
      const scheduled = call.arr == null ? call.schedDep : call.schedArr
      const delay = time - (scheduled ?? time)
      const lateMin = delay >= 60_000 ? Math.round(delay / 60_000) : 0
      stops.push({ leg: i, name: call.stop.name, time, planned: scheduled ?? time, lateMin, state })
    }
  }
  return { leg, stops, toExit, toEnd, arrives: exitAt(r, r.legs.length - 1), exitArrives }
}

/** D-07: the trip does not run, or skips the stop where the rider boards or gets off. */
export function legCancelled(l: RideLeg): boolean {
  return !!(l.trip.cancelled || l.trip.calls[l.boardIdx].cancelled || l.trip.calls[l.exitIdx].cancelled)
}

/**
 * F-26: whether leg `i` can no longer be reached from the leg before it: the trip or its
 * boarding call is cancelled, or the previous vehicle arrives less than 30 s before it leaves.
 */
export function missed(r: Ride, i: number): boolean {
  if (i <= 0 || i >= r.legs.length) return false
  const leg = r.legs[i]
  if (leg.trip.cancelled || leg.trip.calls[leg.boardIdx].cancelled) return true
  return boardTime(leg) - exitAt(r, i - 1, 0) < MISSED_GAP
}

export function phaseOf(r: Ride, now: number): Phase {
  for (let i = 0; i < r.legs.length; i++) {
    const leg = r.legs[i]
    if (missed(r, i)) {
      // Stays until a new connection replaces the leg, at least 10 min after getting off.
      const prev = r.legs[i - 1]
      if (now >= Math.max(exitTime(r.legs[r.legs.length - 1]) + END_AFTER, exitAt(r, i - 1) + MISSED_HOLD)) return { k: 'ended' }
      return { k: 'missed', leg: i, line: leg.trip.line, stop: prev.trip.calls[prev.exitIdx].stop.name }
    }
    if (alarmOver(r, i, now)) continue
    const calls = leg.trip.calls
    const board = calls[leg.boardIdx]
    const exitCall = calls[leg.exitIdx]
    const exitName = exitCall.stop.name
    const arr = exitAt(r, i)

    if (now < boardTime(leg)) {
      if (i > 0) {
        const prevEnd = exitAt(r, i - 1)
        return {
          k: 'transfer', leg: i, line: leg.trip.line, headsign: leg.trip.headsign, stop: board.stop.name,
          track: board.track, time: boardTime(leg),
          // Bright right after getting off, then quiet like the access phase (A-03).
          bright: now < prevEnd + ALARM_HOLD + TRANSFER_BRIGHT,
          tight: boardTime(leg) - prevEnd < TIGHT,
          alt: !!r.alt?.includes(i),
          from: r.legs[i - 1].trip.calls[r.legs[i - 1].exitIdx].stop.name,
        }
      }
      return { k: 'access', leg: i, stop: board.stop.name, time: boardTime(leg), line: leg.trip.line, headsign: leg.trip.headsign, track: board.track }
    }

    if (now >= alarmFrom(r, i)) return { k: 'alarm', leg: i, exit: exitName, time: arr }

    // Last call the vehicle has left (between boarding and exit), held back by the position (D-08).
    const last = heldBack(r, i, now) ?? leftIdx(leg, now)
    const remaining = leg.exitIdx - last
    if (remaining <= 1 || now >= alarmTrigger(r, i)) return { k: 'warn', leg: i, exit: exitName, time: arr }
    if (remaining === 2 && r.early) return { k: 'early', leg: i, exit: exitName, next: calls.slice(last + 1, leg.exitIdx + 1) }
    return { k: 'ride', leg: i, remaining, exit: exitName, next: calls.slice(last + 1, leg.exitIdx + 1) }
  }
  const lastArr = exitAt(r, r.legs.length - 1)
  if (now < lastArr + END_AFTER) return { k: 'arrived', dest: r.dest }
  return { k: 'ended' }
}

/**
 * Next poll in ms (D-05): 30 s, 15 s from 2 stops to go, exponential back-off on errors
 * up to 120 s. Between legs and before departure the coming trip is still polled so its
 * delay moves the card, but less often while the departure is far off (D-12: sparing
 * requests): every 2 min more than 10 min ahead, every minute more than 3 min ahead.
 */
export function pollDelay(v: RideView, errors: number, now?: number): number {
  if (errors > 0) return Math.min(120_000, 15_000 * 2 ** Math.min(errors, 3))
  const p = v.phase
  if (p.k === 'arrived' || p.k === 'ended') return 0
  if ((p.k === 'access' || p.k === 'transfer') && now !== undefined) {
    const wait = p.time - now
    return wait > 10 * 60_000 ? 120_000 : wait > 3 * 60_000 ? 60_000 : 30_000
  }
  if (p.k === 'warn' || p.k === 'alarm' || p.k === 'early' || (p.k === 'ride' && p.remaining <= 2)) return 15_000
  if (p.k === 'missed') return 60_000
  return 30_000
}

/**
 * Puts fresh trip data into a leg. The fresh trip may be the whole run (getTrip) while the
 * stored one is only the rider's part, so boarding and exit are found again by stop id
 * (by name as a fallback). Returns the same leg object when the fresh trip does not fit.
 */
export function mergeTrip(leg: RideLeg, fresh: Trip): RideLeg {
  const board = leg.trip.calls[leg.boardIdx].stop
  const exit = leg.trip.calls[leg.exitIdx].stop
  const same = (a: { id: string; name: string }, b: { id: string; name: string }) => a.id === b.id || a.name === b.name
  const b = fresh.calls.findIndex(c => same(c.stop, board))
  if (b < 0) return leg
  let e = -1
  for (let j = b + 1; j < fresh.calls.length; j++) if (same(fresh.calls[j].stop, exit)) { e = j; break }
  if (e < 0) return leg
  return { kind: 'ride', trip: { ...fresh, line: fresh.line || leg.trip.line }, boardIdx: b, exitIdx: e }
}

/**
 * F-26: swaps the missed leg `i` and everything after it for the rides of a new journey
 * from the same change stop to the same destination.
 */
export function replaceFrom(r: Ride, i: number, legs: RideLeg[], now: number): Ride {
  return {
    ...r,
    legs: [...r.legs.slice(0, i), ...legs],
    fetchedAt: [...r.fetchedAt.slice(0, i), ...legs.map(() => now)],
    confirmed: r.confirmed.filter(x => x < i),
    alt: [...(r.alt ?? []).filter(x => x < i), i],
    near: r.near?.slice(0, i),
    pos: r.pos && r.pos.leg < i ? r.pos : undefined,
  }
}

/** Index of the leg whose trip should be polled right now. */
export function activeLeg(v: RideView, r: Ride): number {
  return 'leg' in v.phase ? v.phase.leg : r.legs.length - 1
}

// ───────── receipt (A-01, A-03) ─────────
// The ride state above is computed, never counted. The receipt is the opposite on purpose:
// it is a log of what the glasses really showed, so a hint that never reached the display
// (app asleep) is not in it. The ride state does not read it.

/**
 * The hint the glasses show for this state, or null in the quiet states (access, stops to
 * go, the dimmed transfer line, arrived). These are the views that ask for a glance.
 */
export function hintOf(r: Ride, v: RideView, n?: Notice | null): Omit<Hint, 't'> | null {
  const p = v.phase
  // F-29: a bright notice is what the display shows, unless an alarm or a cancellation comes first.
  if (n && !v.cancelled && p.k !== 'warn' && p.k !== 'alarm' && p.k !== 'missed') return { k: n.k, leg: n.leg, what: n.what }
  switch (p.k) {
    case 'early':
    case 'warn':
      return { k: p.k, leg: p.leg, what: p.exit }
    case 'alarm':
      return { k: v.soon ? 'soon' : 'alarm', leg: p.leg, what: p.exit }
    case 'missed':
      return { k: 'missed', leg: p.leg, what: p.line }
    case 'access':
      return v.cancelled ? { k: 'cancelled', leg: p.leg, what: p.line } : null
    case 'transfer':
      if (v.cancelled) return { k: 'cancelled', leg: p.leg, what: p.line }
      return p.bright ? { k: 'transfer', leg: p.leg, what: r.legs[p.leg].trip.line } : null
    default:
      return null
  }
}

/** Two different notices on one leg are two hints (F-29); everything else is one per kind and leg. */
export const hintKey = (h: { k: HintKind; leg: number; what?: string } | null) =>
  h ? `${h.k}:${h.leg}${h.k === 'alert' || h.k === 'track' ? `:${h.what}` : ''}` : null

/**
 * Adds the hint shown at `t` to the ride's log when the display changed to it. `prev` is the
 * key of the tick before (undefined right after a restart, when the same hint may already
 * be the last one in the log). Returns the new key and whether the log grew.
 */
export function noteHint(r: Ride, v: RideView, t: number, prev: string | null | undefined, n?: Notice | null): { key: string | null; added: boolean } {
  const h = hintOf(r, v, n)
  const key = hintKey(h)
  if (!h || key === prev) return { key, added: false }
  const log = Array.isArray(r.hints) ? r.hints : []
  if (prev === undefined && hintKey(log[log.length - 1] ?? null) === key) return { key, added: false }
  r.hints = [...log, { ...h, t }]
  return { key, added: true }
}

/**
 * A-01: whether a gesture on the glasses during a ride counts as an input for the receipt.
 * The press that confirms the alarm is what the app asks for, so it does not (A4).
 */
export function countsAsInput(p: Phase, gesture: 'tap' | 'up' | 'down' | 'long'): boolean {
  return p.k !== 'arrived' && !(p.k === 'alarm' && gesture === 'tap')
}

export interface Receipt {
  dest: string
  /** Boarding and getting off (epoch ms), and the minutes between them. */
  start: number
  end: number
  min: number
  hints: Hint[]
  inputs: number
  /** The stop the rider got off at, and the lines ridden in order. Missing in receipts stored before B7. */
  stop?: string
  lines?: string[]
}

export function receiptOf(r: Ride): Receipt {
  const start = boardTime(r.legs[0])
  const end = exitAt(r, r.legs.length - 1)
  const last = r.legs[r.legs.length - 1]
  return {
    dest: r.dest, start, end,
    stop: last.trip.calls[last.exitIdx].stop.name, lines: r.legs.map(l => l.trip.line),
    min: Math.max(1, Math.round((end - start) / 60_000)),
    hints: Array.isArray(r.hints) ? r.hints : [],
    inputs: typeof r.inputs === 'number' ? r.inputs : 0,
  }
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "3 hints · 0 inputs · 23 min": the second line of "Arrived" on the glasses. */
export const receiptLine = (rc: Receipt) => `${count(rc.hints.length, 'hint')} · ${count(rc.inputs, 'input')} · ${rc.min} min`

/** A hint in words, for the phone. */
export function hintText(h: Hint): string {
  switch (h.k) {
    case 'early': return `2 stops to go · ${h.what}`
    case 'warn': return `Get off next · ${h.what}`
    case 'soon': return `Soon: ${h.what}`
    case 'alarm': return `Get off now · ${h.what}`
    case 'transfer': return `Change to ${h.what}`
    case 'missed': return `Connection missed · ${h.what}`
    case 'cancelled': return `${h.what} cancelled`
    case 'track': return `Platform change · ${h.what}`
    case 'alert': return `Notice · ${h.what}`
    case 'skipped': return `${h.what} skipped · got off before`
  }
}

/** R-12: whether stored data has the shape of a receipt. */
export function isReceipt(x: unknown): x is Receipt {
  const r = x as Receipt
  if (!r || typeof r !== 'object' || typeof r.dest !== 'string' || !Array.isArray(r.hints)) return false
  if (![r.start, r.end, r.min, r.inputs].every(n => typeof n === 'number')) return false
  return r.hints.every(h => !!h && typeof h.k === 'string' && typeof h.t === 'number' && typeof h.what === 'string')
}

/** Whether the rider got to the destination: only then a receipt is kept. */
export function completed(r: Ride, now: number): boolean {
  return now >= alarmFrom(r, r.legs.length - 1) && !r.legs.some((_, i) => missed(r, i))
}

/** Whether a stored ride is too old to resume (R-11: arrival + 10 min). */
export function expired(r: Ride, now: number): boolean {
  const last = r.legs[r.legs.length - 1]
  return !last || now > exitTime(last) + 10 * 60_000
}

/** R-12: whether stored data has the shape of a ride that `rideState` can work with. */
export function isRide(x: unknown): x is Ride {
  const r = x as Ride
  if (!r || typeof r !== 'object' || !Array.isArray(r.legs) || !r.legs.length) return false
  if (!Array.isArray(r.confirmed) || !Array.isArray(r.fetchedAt) || typeof r.startedAt !== 'number') return false
  return r.legs.every(l => {
    const calls = l?.trip?.calls
    if (!Array.isArray(calls) || typeof l.trip.tripId !== 'string') return false
    if (!Number.isInteger(l.boardIdx) || !Number.isInteger(l.exitIdx)) return false
    if (l.boardIdx < 0 || l.exitIdx <= l.boardIdx || l.exitIdx >= calls.length) return false
    return calls.every(c => typeof c?.stop?.name === 'string' && (typeof c.arr === 'number' || typeof c.dep === 'number'))
  })
}

export { callArr, callDep }

// ───────── notices: platform changes, alerts, a skipped stop (F-29) ─────────
// They come from data the app loads anyway. One notice is bright for a minute after it is
// first shown (and counts as a hint), then it stays quiet in the second line, until it no
// longer applies. A swipe hides it.

/** Effects that say nothing about getting there. */
const QUIET_EFFECTS = new Set(['NO_EFFECT', 'ADDITIONAL_SERVICE'])

/** Whether an alert concerns the rider right now: not just information, in force, and a lift only for a wheelchair. */
export function alertMatters(a: Alert, now: number, wheelchair = false): boolean {
  if (a.severity === 'INFO') return false
  if (a.effect === 'ACCESSIBILITY_ISSUE') return wheelchair
  if (a.effect && QUIET_EFFECTS.has(a.effect)) return false
  return !a.when?.length || a.when.some(([s, e]) => now >= s && now < e)
}

/** The alerts of leg `i` that matter now: the trip, and the stops from the next one the vehicle reaches to the exit. */
export function legAlerts(r: Ride, i: number, now: number): Alert[] {
  const leg = r.legs[i]
  if (!leg) return []
  const calls = leg.trip.calls
  const from = now < boardTime(leg) ? leg.boardIdx : leftIdx(leg, now) + 1
  const all = [...(leg.trip.alerts ?? []), ...calls.slice(from, leg.exitIdx + 1).flatMap(c => c.alerts ?? [])]
  const out: Alert[] = []
  for (const a of all) if (alertMatters(a, now, r.wheelchair) && !out.some(x => x.head === a.head)) out.push(a)
  return out
}

/** Platform now and in the timetable at the boarding stop of leg `i`, when they differ. */
export function trackChange(l: RideLeg | undefined): { now: string; was: string } | null {
  const c = l?.trip.calls[l.boardIdx]
  return c?.track && c.schedTrack && c.track !== c.schedTrack ? { now: c.track, was: c.schedTrack } : null
}

export type NoticeKind = 'track' | 'alert' | 'skipped'

export interface Notice {
  k: NoticeKind
  /** Stable id: what was seen or hidden. */
  key: string
  leg: number
  /** For the receipt: the line and platform, the alert's head, or the skipped stop. */
  what: string
  alert?: Alert
  track?: { now: string; was: string }
}

/** The notices for the phase on the display, most urgent first. None while getting off matters more. */
export function noticesOf(r: Ride, v: RideView, now: number): Notice[] {
  const p = v.phase
  if (p.k !== 'access' && p.k !== 'transfer' && p.k !== 'ride' && p.k !== 'early') return []
  const out: Notice[] = []
  const leg = r.legs[p.leg]
  if (r.skipped?.leg === p.leg) out.push({ k: 'skipped', key: `skip:${p.leg}`, leg: p.leg, what: r.skipped.stop })
  const tc = p.k === 'access' || p.k === 'transfer' ? trackChange(leg) : null
  if (tc) out.push({ k: 'track', key: `track:${p.leg}:${tc.now}`, leg: p.leg, what: `${leg.trip.line} · ${tc.now}`, track: tc })
  for (const a of legAlerts(r, p.leg, now)) out.push({ k: 'alert', key: `alert:${p.leg}:${a.head}`, leg: p.leg, what: a.head, alert: a })
  return out
}

/** The notice that is bright right now: not hidden, and never shown or shown less than a minute ago. */
export function brightNotice(r: Ride, ns: Notice[], now: number): Notice | null {
  return ns.find(n => !r.hidden?.includes(n.key) && (r.seen?.[n.key] === undefined || now - r.seen[n.key] < NOTICE_BRIGHT)) ?? null
}

/** Marks a notice as shown at `now` (the first time only). Returns whether the ride changed. */
export function markSeen(r: Ride, n: Notice, now: number): boolean {
  if (r.seen?.[n.key] !== undefined) return false
  r.seen = { ...(r.seen ?? {}), [n.key]: now }
  return true
}

/**
 * F-29: the vehicle skips the rider's last stop but still runs: the ride ends at the last
 * stop before it that it does serve. Only for the last leg, since a change needs its stop.
 * Returns whether the ride changed.
 */
export function skipExit(r: Ride): boolean {
  const i = r.legs.length - 1
  const leg = r.legs[i]
  const calls = leg.trip.calls
  if (leg.trip.cancelled || !calls[leg.exitIdx].cancelled || calls[leg.boardIdx].cancelled) return false
  let j = leg.exitIdx - 1
  while (j > leg.boardIdx && calls[j].cancelled) j--
  if (j <= leg.boardIdx) return false
  r.skipped = { leg: i, stop: calls[leg.exitIdx].stop.name }
  r.legs[i] = { ...leg, exitIdx: j }
  return true
}
