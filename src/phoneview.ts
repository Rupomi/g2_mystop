import type { GlassesLink, RideNotice } from './alert'
import type { PlanResult } from './app'
import { boardTime, exitTime, noWheelchair, rideLegs, type Call, type Departure, type Journey, type RideLeg, type Trip } from './model'
import { exitAt, trackChange, type Phase, type Progress, type Receipt, type Ride, type RideView } from './ride'
import { hhmm, isBus, minsUntil, trackLong } from './text'
import type { Move, WalkAt } from './walk'

// What each phone screen shows, as data. phone.ts and spurt/ turn it into markup, so a
// change of look touches only them and a change of wording or counting only this module.

// ───────── ride ─────────

/** A rounded countdown can change halfway through a clock minute. */
export function liveMinute(r: Ride, p: Phase, now: number) {
  switch (p.k) {
    case 'access':
    case 'transfer': return minsUntil(p.time, now)
    case 'ride':
    case 'early':
    case 'warn': return minsUntil(exitAt(r, p.leg), now)
    case 'alarm': return now >= p.time
  }
}

export interface LiveText {
  /** What happens next, in words. The destination is not in it: it is the title of the screen. */
  title: string
  /** Minutes until the vehicle leaves, then until the rider gets off; null where no count applies. */
  minutes: number | null
  /** "Get off now": the title takes the place and the size of the minutes. */
  alarm: boolean
  /** C6: "Get off soon", the alarm on the timetable alone: the same size without the signal colour. */
  soon?: true
  detail: string
}

/** The texts at the top of the ride screen; null once there is nothing live to say. */
export function liveText(r: Ride, p: Phase, progress: Progress, now: number, replanning: boolean, soon = false): LiveText | null {
  const l = r.legs[progress.leg]
  const arrival = hhmm(progress.exitArrives)
  switch (p.k) {
    case 'access': {
      const track = trackLong(p.track, l.trip.mode)
      const detail = r.walkMin ? [`Walk ${r.walkMin} min to ${p.stop}`, track].filter(Boolean).join(', ') : `From ${track ?? p.stop}`
      return { title: `${p.line} leaves at ${hhmm(p.time)}`, minutes: minsUntil(p.time, now), alarm: false, detail }
    }
    case 'ride':
    case 'early':
    case 'warn': {
      const title = `${progress.toExit} stop${progress.toExit === 1 ? '' : 's'} to go`
      // D2: the next stop beside the count; the arrival stands in the head (D3).
      const coming = p.k === 'warn' ? undefined : p.next[0]
      const detail = p.k === 'warn' ? `Get off next, arrives ${arrival}` : coming && coming !== l.trip.calls[l.exitIdx] ? `Next stop: ${coming.stop.name}` : `Get off next, arrives ${arrival}`
      return { title, minutes: minsUntil(exitAt(r, p.leg), now), alarm: false, detail }
    }
    case 'alarm': return soon
      ? { title: 'Get off soon', minutes: null, alarm: true, soon: true, detail: `Arrives ${arrival}` }
      : { title: 'Get off now', minutes: null, alarm: true, detail: `Arrives ${arrival}` }
    case 'transfer': {
      const from = [p.stop, trackLong(p.track, l.trip.mode)].filter(Boolean).join(', ')
      const detail = p.alt ? `Missed, next from ${from}` : p.tight ? `Tight connection from ${from}` : `From ${from}`
      return { title: `${p.line} → ${p.headsign}`, minutes: minsUntil(p.time, now), alarm: false, detail }
    }
    case 'missed': return { title: 'Connection missed', minutes: null, alarm: false, detail: replanning ? 'Looking for the next one…' : 'Check on the phone' }
    default: return null
  }
}

export interface RideNoticeText {
  title: string
  text: string
  /** What the one button says; null where a tap cannot help. */
  button: string | null
  /** What the button does: turn the tone on, or let the page play sound. */
  action: 'tone' | 'allow' | null
  tone: 'warning' | 'danger'
}

const TONE_TEXT = {
  silent: { title: 'Phone stays silent', text: 'Only the glasses will show “Get off”.', button: 'Turn on tone', action: 'tone' },
  blocked: { title: 'Tone blocked', text: 'Tap once so the phone may beep.', button: 'Allow tone', action: 'allow' },
  unsupported: { title: "This phone can't beep here", text: '', button: null, action: null },
} as const

/**
 * The one message of the ride screen about the alarm reaching the rider: the phone will not
 * beep (C2), or the glasses are disconnected (B3). Null when both work.
 */
export function rideNoticeText(notice: RideNotice): RideNoticeText | null {
  if (notice === 'ok') return null
  if (notice === 'silent' || notice === 'blocked' || notice === 'unsupported') return { ...TONE_TEXT[notice], tone: 'warning' }
  const gone = { title: 'Glasses disconnected', text: 'Your stop alert will not show.', tone: 'danger' } as const
  if (notice === 'lost') return { ...gone, text: 'The phone beeps instead.', button: null, action: null }
  const { button, action } = TONE_TEXT[notice === 'lost-silent' ? 'silent' : notice === 'lost-blocked' ? 'blocked' : 'unsupported']
  return { ...gone, button, action }
}

/**
 * B3, D4, D9: the small line beside "End ride": whether the glasses are on, and the time of the
 * last live update of the current leg. A lost connection is said by its own message instead.
 */
export function headStatus(link: GlassesLink, r: Ride, leg: number): string {
  const live = `live ${hhmm(r.fetchedAt[leg] ?? r.startedAt)}`
  return link === 'connected' ? `Glasses on, ${live}` : live.charAt(0).toUpperCase() + live.slice(1)
}

// ───────── departures ─────────

export interface DepartureRow {
  /** Place in the list the rows came from: what a tap refers to. */
  index: number
  line: string
  headsign: string
  mode: string
  stop: string
  stopId: string
  walkM: number | undefined
  time: number
  track: string | undefined
  minutes: number
  /** Live time, as opposed to the timetable only. */
  live: boolean
  wheelchair: boolean | undefined
}

export function departureRows(deps: Departure[], now: number): DepartureRow[] {
  return deps.map((d, index) => ({
    index, line: d.line, headsign: d.headsign, mode: d.mode, stop: d.stop.name, stopId: d.stop.id, walkM: d.walkM,
    time: d.dep, track: d.track, minutes: minsUntil(d.dep, now), live: d.realtime, wheelchair: d.wheelchair,
  }))
}

export interface DepartureGroup {
  stop: string
  walkM: number | undefined
  rows: DepartureRow[]
}

/** Rows by stop. A stop comes where its first row came, and its rows keep their order. */
export function byStop(rows: DepartureRow[]): DepartureGroup[] {
  const groups = new Map<string, DepartureGroup>()
  for (const row of rows) {
    const group = groups.get(row.stopId)
    if (group) group.rows.push(row)
    else groups.set(row.stopId, { stop: row.stop, walkM: row.walkM, rows: [row] })
  }
  return [...groups.values()]
}

export interface DepartureLine {
  /** Place in the list the departures came from: what a tap refers to. */
  index: number
  line: string
  mode: string
  headsign: string
  /** Departure and bay, "07:47, Bay 1". */
  detail: string
  minutes: number
  /** The time comes from the timetable alone: shown with "~" before the minutes. */
  timetable: boolean
}

export interface DepartureList {
  groups: { stop: string; walk: string | undefined; rows: DepartureLine[] }[]
  /** What "~" means, when a row carries it. */
  legend: string | undefined
}

/**
 * B1: the departures under their stop. Stops by the walk to them, then by their first
 * departure; inside a stop by departure.
 */
export function departureList(deps: Departure[], now: number, o: { walkMin: (m: number) => number; wheelchair: boolean }): DepartureList {
  const first = (g: DepartureGroup) => Math.min(...g.rows.map(r => r.time))
  const groups = byStop(departureRows(deps, now)).sort((a, b) => (a.walkM ?? 0) - (b.walkM ?? 0) || first(a) - first(b))
  const room = (w: boolean | undefined) => (!o.wheelchair || w === undefined ? undefined : w ? 'wheelchair space' : 'no wheelchair space')
  const list = groups.map(g => ({
    stop: g.stop,
    walk: g.walkM ? `${o.walkMin(g.walkM)} min walk` : undefined,
    rows: [...g.rows].sort((a, b) => a.time - b.time).map(r => ({
      index: r.index, line: r.line, mode: r.mode, headsign: r.headsign,
      detail: [hhmm(r.time), trackLong(r.track, r.mode), room(r.wheelchair)].filter(Boolean).join(', '),
      minutes: r.minutes, timetable: !r.live,
    })),
  }))
  return { groups: list, legend: list.some(g => g.rows.some(r => r.timetable)) ? '~ timetable only' : undefined }
}

// ───────── choosing the exit ─────────

export interface ExitChoices {
  from: { name: string; time: number; track: string | undefined }
  /** `index` counts from the first stop after boarding; `count` is the stops ridden to get there. */
  stops: { index: number; name: string; time: number; count: number }[]
}

export function exitChoices(trip: Trip, board: number): ExitChoices {
  const from = trip.calls[board]
  return {
    from: { name: from.stop.name, time: from.dep ?? from.arr ?? 0, track: from.track },
    stops: trip.calls.slice(board + 1).map((c, index) => ({ index, name: c.stop.name, time: c.arr ?? c.dep ?? 0, count: index + 1 })),
  }
}

/** B5: the stops as a line, the same as the ride later. The first row is where the rider boards. */
export interface ExitList {
  from: { time: number; name: string; detail: string }
  stops: { index: number; time: number; name: string; detail: string }[]
}

export function exitList(trip: Trip, board: number): ExitList {
  const c = exitChoices(trip, board)
  return {
    from: { time: c.from.time, name: c.from.name, detail: ['You board here', trackLong(c.from.track, trip.mode)].filter(Boolean).join(', ') },
    stops: c.stops.map(s => ({ index: s.index, time: s.time, name: s.name, detail: `${s.count} stop${s.count === 1 ? '' : 's'}` })),
  }
}

// ───────── starting a planned connection ─────────

/** The bar "Start ride" under a connection: ready, or off with the reason (B9: the same on a favorite's page). */
export function startBar(p: PlanResult | 'loading' | 'error' | null): { ready: boolean; hint: string } {
  if (p === 'loading' || !p) return { ready: false, hint: 'Finding the next connection…' }
  if (p === 'error') return { ready: false, hint: 'No connection to the timetable service' }
  switch (p.k) {
    case 'ok': return { ready: true, hint: '' }
    case 'nolocation': return { ready: false, hint: 'Turn on location or pick a start stop' }
    case 'walk': return { ready: false, hint: 'You can walk there' }
    case 'none': return { ready: false, hint: 'No connection found' }
  }
}

// ───────── start page ─────────

/** How long after getting off the start page still counts as "just arrived". Open: the design decides the span. */
export const RECENT_ARRIVAL = 10 * 60_000

/** Who opens the start page: nothing set up yet, just off a ride, or neither. */
export function homeVisit(o: { favorites: number; receipt: Receipt | null; now: number }): 'first' | 'arrived' | 'returning' {
  if (o.receipt && o.now - o.receipt.end <= RECENT_ARRIVAL) return 'arrived'
  return o.favorites || o.receipt ? 'returning' : 'first'
}

/** The settings in one line, for a row that leads to them. */
export const settingsSummary = (o: { wheelchair: boolean; tone: boolean }) =>
  `Wheelchair ${o.wheelchair ? 'on' : 'off'}, tone ${o.tone ? 'on' : 'off'}`

export type HomeSection = 'how' | 'quick' | 'favorites' | 'last' | 'settings'

/** B7: the order of the start page. A first visit sees how it works first, an arrival its ride. */
export function homeSections(visit: ReturnType<typeof homeVisit>): HomeSection[] {
  // D9: "How to ride" stays at the bottom, on a first visit too (takes back B7's "first visit: on top").
  if (visit === 'first') return ['quick', 'favorites', 'settings', 'how']
  if (visit === 'arrived') return ['last', 'quick', 'favorites', 'settings', 'how']
  return ['quick', 'favorites', 'last', 'settings', 'how']
}

/** The line under the logo, for a first visit only. */
export const homeTagline = (visit: ReturnType<typeof homeVisit>) => (visit === 'first' ? 'Tells you one stop ahead.' : undefined)

/** The last ride in one row: where and when it ended, then the lines and the minutes. */
export function lastRide(rc: Receipt): { title: string; detail: string } {
  return { title: `Arrived at ${rc.stop ?? rc.dest}, ${hhmm(rc.end)}`, detail: [...(rc.lines ?? []), `${rc.min} min`].join(', ') }
}

export const MAX_FAVORITES = 6

export interface FavoriteList {
  /** Beside the title, only when the list is full. */
  head: string | undefined
  rows: { id: string; title: string; detail: string }[]
  /** Said in place of the rows. */
  empty: string | undefined
  /** B6: "Add favorite" as the last row; without favorites it is the bar at the bottom instead. */
  addRow: boolean
  addBar: boolean
  /** Why nothing can be added. */
  full: string | undefined
}

export function favoriteList(favs: { id: string; name: string; dest: { name: string } }[]): FavoriteList {
  const full = favs.length >= MAX_FAVORITES
  return {
    head: full ? `${favs.length} of ${MAX_FAVORITES}` : undefined,
    rows: favs.map(f => ({ id: f.id, title: f.name, detail: f.dest.name })),
    empty: favs.length ? undefined : 'No favorites yet.',
    addRow: favs.length > 0 && !full,
    addBar: favs.length === 0,
    full: full ? `${MAX_FAVORITES} favorites at most. Delete one to make room.` : undefined,
  }
}

// ───────── settings page ─────────

/** The gestures on the glasses, as two columns. */
export const GESTURES: [string, string][] = [
  ['Press', 'picks the line shown'],
  ['Swipe', 'turns the page'],
  ['Long press', 'ends a ride'],
  ['Double press', 'closes the app'],
]

/** B8: follows the Privacy section of the README; change both together. */
export const PRIVACY_TEXT = 'Your location goes to Transitous only when you open the app, search, look up departures or start a ride, rounded to about 10 m. On the walk to your first stop and near your exit it is compared on this phone and not sent.'
export const SOURCES_TEXT = {
  before: 'Timetables and live times come from ', link: 'Transitous and its sources', middle: '. Stop data ',
  osm: '© OpenStreetMap contributors', osmUrl: 'https://www.openstreetmap.org/copyright', after: '.',
}
export const LIABILITY_TEXT = 'Hints come without guarantee. Announcements on site take priority.'

export const toneTestNote = (test: null | 'waiting' | string) =>
  test === 'waiting' ? 'Lock the phone now. Three beeps should come in 10 s.' : test ? `Last test: ${test}` : 'Lock the phone after the tap. Three beeps mean it works.'

// ───────── Paket 4: on the way, clearly ─────────

const MIN = 60_000
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const clamp01 = (x: number) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0)

/** The word for a vehicle in "Bus leaves" (D2). */
export function vehicleWord(mode: string): string {
  if (isBus(mode)) return 'Bus'
  if (mode === 'TRAM' || mode === 'CABLE_CAR') return 'Tram'
  if (mode === 'FERRY') return 'Ferry'
  return 'Train'
}

/** Minutes of a walk leg, at least 1. */
const walkLegMin = (start: number, end: number) => Math.max(1, Math.round((end - start) / MIN))

// ───────── D1: connections to choose from ─────────

export type JourneyTag = 'Fastest' | 'Fewest changes' | 'Least walking'

export interface JourneyOption {
  /** Place in the list the journeys came from: what a tap refers to. */
  index: number
  /** From the start of the walk (or the first departure) to the arrival. */
  dep: number
  arr: number
  min: number
  /** The walk before the first ride in minutes, 0 without one. */
  walkFirst: number
  lines: { line: string; mode: string }[]
  changes: number
  /** All walks of the connection together, in minutes. */
  walk: number
  /** When to set off: the first departure minus the walk to it. */
  leave: number
  reachable: boolean
  /** "Leave now": said in the signal colour. */
  now: boolean
  tag?: JourneyTag
  /** "Leave in 4 min, 1 change, 6 min walk" or "Too late to reach". */
  meta: string
  /** The first departure comes from the timetable alone: "~" before the time. */
  timetable: boolean
}

/** "Leave now" up to 1 min, "Leave in N min", "Leave at 07:58" from 15 min on (D1). */
export function leaveText(leave: number, now: number): string {
  const m = Math.round((leave - now) / MIN)
  if (m <= 1) return 'Leave now'
  if (m < 15) return `Leave in ${m} min`
  return `Leave at ${hhmm(leave)}`
}

/**
 * D1: the connections as rows to compare, by departure. A row more than a minute past its
 * time to leave is "Too late to reach" and cannot be picked. A tag goes to a row that alone
 * leads in its way, and never to the first. `chosen` stays picked while it can be reached;
 * else the first row that can. F-36: with the wheelchair setting, rows with a ride without
 * room come last and say so.
 */
export function journeyOptions(journeys: Journey[], now: number, chosen?: number, wheelchair = false): { rows: JourneyOption[]; selected: number } {
  const full = (i: number) => wheelchair && noWheelchair(journeys[i])
  const rows = journeys.map((j, index): JourneyOption => {
    const rides = rideLegs(j)
    const first = rides[0]
    const lead = j.legs[0]?.kind === 'walk' ? j.legs[0] : null
    const walks = j.legs.filter(l => l.kind === 'walk')
    const walk = walks.reduce((n, w) => n + (w.kind === 'walk' ? walkLegMin(w.start, w.end) : 0), 0)
    const leave = first ? boardTime(first) - (lead ? lead.end - lead.start : 0) : j.start
    const reachable = leave >= now - MIN
    const changes = Math.max(0, rides.length - 1)
    const changeText = changes ? plural(changes, 'change') : 'direct'
    const lt = leaveText(leave, now)
    const dep = first ? leave : j.start
    return {
      index, dep, arr: j.end, min: Math.max(1, Math.round((j.end - dep) / MIN)),
      walkFirst: lead ? walkLegMin(lead.start, lead.end) : 0,
      lines: rides.map(l => ({ line: l.trip.line, mode: l.trip.mode })),
      changes, walk, leave, reachable, now: reachable && lt === 'Leave now',
      meta: reachable ? [lt, changeText, walk ? `${walk} min walk` : '', full(index) ? 'no wheelchair space' : ''].filter(Boolean).join(', ') : 'Too late to reach',
      timetable: !!first && !first.trip.realtime,
    }
  }).sort((a, b) => Number(full(a.index)) - Number(full(b.index)) || a.leave - b.leave || a.arr - b.arr)

  const open = rows.filter(r => r.reachable)
  const leader = (by: (r: JourneyOption) => number) => {
    const best = Math.min(...open.map(by))
    const top = open.filter(r => by(r) === best)
    return top.length === 1 && open.length > 1 ? top[0] : null
  }
  const tags: [JourneyTag, (r: JourneyOption) => number][] = [['Fastest', r => r.min], ['Fewest changes', r => r.changes], ['Least walking', r => r.walk]]
  for (const [tag, by] of tags) {
    const r = leader(by)
    if (r && r !== rows[0] && !r.tag) r.tag = tag
  }
  const keep = rows.find(r => r.index === chosen && r.reachable)
  return { rows, selected: (keep ?? open[0])?.index ?? -1 }
}

/**
 * The connection "Start ride" starts: the one the page shows as picked. Null once it can no
 * longer be reached, so that a tap never starts another one than the rider saw.
 */
export function shownJourney(journeys: Journey[], now: number, shown: number | undefined): Journey | null {
  if (shown === undefined) return null
  return journeyOptions(journeys, now, shown).selected === shown ? (journeys[shown] ?? null) : null
}

/** D1: from when "Later connections" asks: a minute after the last one known, never the past. */
export const laterFrom = (known: { start: number }[], now: number) => Math.max(now, ...known.map(j => j.start + MIN))

export interface ConnectionStep {
  kind: 'walk' | 'ride' | 'exit'
  time: number
  /** The time comes from the timetable alone: "~" before it. */
  approx: boolean
  title: string
  meta: string
  /** A platform change, said in the warning colour. */
  warn?: string
  /** The stops a ride passes, for the fold "18 stops" (D7). */
  stops?: { name: string; time: number }[]
  /** Index of the ride leg: of the ride itself, or of the ride a walk leads to. */
  leg?: number
}

/**
 * D1, D4: the steps of the chosen connection. Walks with their minutes, rides with their
 * bay and "~" for the timetable alone, a fold with the stops, and the arrival.
 */
export function connectionSteps(j: Journey, wheelchair = false): ConnectionStep[] {
  const out: ConnectionStep[] = []
  const rides = rideLegs(j)
  rides.forEach((l, i) => {
    const before = j.legs[j.legs.indexOf(l) - 1]
    const b = l.trip.calls[l.boardIdx]
    if (before?.kind === 'walk') {
      const min = walkLegMin(before.start, before.end)
      const title = i === 0 || before.from !== before.to ? `Walk to ${b.stop.name}` : `Change at ${b.stop.name}`
      out.push({ kind: 'walk', time: before.start, approx: false, title, meta: `${min} min walk`, leg: i })
    }
    const tc = trackChange(l)
    const room = wheelchair && l.trip.wheelchair !== undefined ? (l.trip.wheelchair ? 'wheelchair space' : 'no wheelchair space') : ''
    out.push({
      kind: 'ride', time: boardTime(l), approx: !l.trip.realtime, leg: i,
      title: `${l.trip.line} to ${l.trip.calls[l.exitIdx].stop.name}`,
      meta: [i === 0 && before?.kind !== 'walk' ? `From ${b.stop.name}` : '', tc ? '' : trackLong(b.track, l.trip.mode), room].filter(Boolean).join(', '),
      warn: tc ? `${trackLong(tc.now, l.trip.mode)}, not ${tc.was}` : undefined,
      stops: l.trip.calls.slice(l.boardIdx + 1, l.exitIdx + 1).map(c => ({ name: c.stop.name, time: c.arr ?? c.dep ?? 0 })),
    })
  })
  const last = rides[rides.length - 1]
  if (last) {
    const after = j.legs[j.legs.length - 1]
    const e = last.trip.calls[last.exitIdx]
    out.push({ kind: 'exit', time: exitTime(last), approx: !last.trip.realtime, title: e.stop.name, meta: after?.kind === 'walk' && after !== j.legs[0] ? `Get off, then ${walkLegMin(after.start, after.end)} min walk` : 'Get off here' })
  }
  return out
}

/** "18 stops, 25 min": the fold of a ride in the connection (D7). */
export const stopsFold = (stops: { time: number }[], from: number) =>
  `${plural(stops.length, 'stop')}, ${Math.max(1, Math.round(((stops[stops.length - 1]?.time ?? from) - from) / MIN))} min`

// ───────── D2: live on the way ─────────

/** Walking speed for the way left (D2): 1.2 m/s. */
export const WALK_M_PER_MIN = 72

/**
 * Minutes of walking left. With a position: the metres from it along the way, rounded up.
 * Without one: the planned minutes less the time gone since the walk began, never below 0.
 */
export function walkLeft(o: { moves: Move[] | null | undefined; at: WalkAt | null; plannedMin: number; since: number; now: number }): number {
  if (o.moves?.length && o.at) {
    const m = o.at.left + o.moves.slice(o.at.i + 1).reduce((n, x) => n + x.m, 0)
    return Math.max(0, Math.ceil(m / WALK_M_PER_MIN))
  }
  return Math.max(0, Math.ceil(o.plannedMin - (o.now - o.since) / MIN))
}

/** Closer to the stop than this, the rider is there (D2). */
export const AT_STOP_M = 40
/** A position this far off the steps is no longer on the way (F-35). */
const OFF_WAY_M = 150
/** Streets are longer than the straight line to the stop. */
const DETOUR = 1.3

/** Planned from a chosen start: farther from the stop than that start plus this, the rider is elsewhere. */
const ELSEWHERE_M = 300

/**
 * D2: minutes of walking left to the first stop. Along the steps while the position is on the
 * way; else by the straight distance to the stop; without a position the planned walk, counted
 * down from the time to leave. A rider at the stop has 0 left, however late the bus comes.
 * `startDistM`: planned from a chosen start (F-08), this far from the stop. A position much
 * farther away says nothing about that walk, so the plan counts.
 */
export function walkToStop(o: {
  moves: Move[] | null | undefined; at: WalkAt | null; distM: number | null; startDistM?: number
  plannedMin: number; startedAt: number; boardAt: number; now: number
}): number {
  const elsewhere = o.startDistM !== undefined && o.distM !== null && o.distM > o.startDistM + ELSEWHERE_M
  const distM = elsewhere ? null : o.distM
  const at = elsewhere ? null : o.at
  if (distM !== null && distM <= AT_STOP_M) return 0
  if (o.moves?.length && at && at.off <= OFF_WAY_M) return walkLeft({ moves: o.moves, at, plannedMin: o.plannedMin, since: o.startedAt, now: o.now })
  if (distM !== null) return Math.ceil((distM * DETOUR) / WALK_M_PER_MIN)
  // A ride started early ("Later") has the whole walk ahead until it is time to leave.
  const since = Math.min(o.now, Math.max(o.startedAt, o.boardAt - o.plannedMin * MIN))
  return walkLeft({ moves: null, at: null, plannedMin: o.plannedMin, since, now: o.now })
}

/**
 * D2: minutes of walking left at a change, counted down from getting off. The planned minutes of
 * the walk come first (a change inside a station often has no steps), else the length of its steps.
 */
export function walkToChange(o: { moves: Move[] | null | undefined; plannedMin: number | null | undefined; since: number; now: number }): number {
  const m = o.moves?.reduce((n, x) => n + x.m, 0) ?? 0
  return walkLeft({ moves: null, at: null, plannedMin: o.plannedMin ?? Math.ceil(m / WALK_M_PER_MIN), since: o.since, now: o.now })
}

export type AccessState = 'ok' | 'tight' | 'late'

/** D2: on the way to the first stop (with a walk to it) or to a change, where the buffer counts. */
export const onWay = (r: Ride, p: Phase) => (p.k === 'access' && (!!r.walkMin || !!r.walks?.[0]?.length)) || p.k === 'transfer'

export interface AccessStatus {
  walk: number
  departs: number
  buffer: number
  /** "Bus leaves", "Tram leaves", "Train leaves". */
  leaves: string
  /** No live time: "~" before the departure. */
  approx: boolean
  /** Minutes the departure is late, 0 on time. */
  late: number
  state: AccessState
  say: string
  /** Under the sentence when it will not work out. */
  next?: string
}

/** Buffer of 2 min or more is "ok", 0 to 1 "tight", below 0 "late" (D2; open: 1 min may do for a change in the same station). */
export const BUFFER_OK = 2

/**
 * D2: on the way to the first stop (`access`) or to a change (`transfer`): walk, departure
 * and buffer, and one sentence. Null in every other phase.
 */
export function accessStatus(r: Ride, p: Phase, now: number, walk: number, replanning = false): AccessStatus | null {
  if (p.k !== 'access' && p.k !== 'transfer') return null
  const l = r.legs[p.leg]
  const b = l.trip.calls[l.boardIdx]
  const departs = minsUntil(p.time, now)
  const buffer = departs - walk
  const state: AccessState = buffer >= BUFFER_OK ? 'ok' : buffer >= 0 ? 'tight' : 'late'
  const late = b.dep && b.schedDep && l.trip.realtime ? Math.max(0, Math.round((b.dep - b.schedDep) / MIN)) : 0
  const say = state === 'ok' ? 'You will make it.' : state === 'tight' ? "Hurry, it's tight." : 'You will not make it.'
  return {
    walk, departs, buffer, leaves: `${vehicleWord(l.trip.mode)} leaves`, approx: !l.trip.realtime, late, state, say,
    next: state === 'late' ? (replanning ? 'Looking for the next one…' : 'End the ride to pick a later one.') : undefined,
  }
}

// ───────── D3: progress of the whole trip ─────────

export interface TripBar {
  /** Walks dashed, rides full; each with its share of the trip and how much of it is done. */
  parts: { kind: 'walk' | 'ride'; share: number; done: number }[]
  /** Where "now" stands, 0 to 1. */
  at: number
  now: string
  next: string | null
  arrives: number
  /** Minutes until the arrival. */
  left: number
}

const withTrack = (l: RideLeg) => {
  const t = trackLong(l.trip.calls[l.boardIdx].track, l.trip.mode)
  return t ? `, ${t}` : ''
}

/** D3: the bar over the whole trip, by duration, and "Now", "Next", arrival and time left. */
export function tripBar(r: Ride, v: RideView, progress: Progress, now: number, replanning = false): TripBar {
  const legs = r.legs
  const b0 = boardTime(legs[0])
  const start = r.walkMin ? b0 - r.walkMin * MIN : b0
  const spans: { kind: 'walk' | 'ride'; a: number; b: number }[] = []
  if (r.walkMin) spans.push({ kind: 'walk', a: start, b: b0 })
  legs.forEach((l, i) => {
    if (i > 0) spans.push({ kind: 'walk', a: exitAt(r, i - 1), b: boardTime(l) })
    spans.push({ kind: 'ride', a: boardTime(l), b: exitAt(r, i) })
  })
  const end = exitAt(r, legs.length - 1)
  const total = Math.max(1, end - start)
  const parts = spans.filter(s => s.b > s.a || s.kind === 'ride').map(s => ({ kind: s.kind, share: Math.max(0, s.b - s.a) / total, done: clamp01((now - s.a) / Math.max(1, s.b - s.a)) }))
  const sum = parts.reduce((n, x) => n + x.share, 0) || 1
  parts.forEach(x => (x.share = parts.length === 1 ? 1 : x.share / sum))

  const p = v.phase
  let nowText = ''
  let next: string | null = null
  switch (p.k) {
    case 'access': {
      const l = legs[p.leg]
      nowText = r.walkMin ? `Walk to ${p.stop}` : `Wait at ${p.stop}`
      next = `${l.trip.line} at ${hhmm(p.time)}${withTrack(l)}`
      break
    }
    case 'transfer': {
      const l = legs[p.leg]
      nowText = p.stop !== p.from ? `Walk to ${p.stop}` : `Change at ${p.stop}`
      // The direction too: at a change both may leave from the same platform.
      next = `${[l.trip.line, p.headsign].filter(Boolean).join(' → ')} at ${hhmm(p.time)}${withTrack(l)}`
      break
    }
    case 'ride':
    case 'early':
    case 'warn':
    case 'alarm': {
      const l = legs[p.leg]
      const n = legs[p.leg + 1]
      nowText = `${l.trip.line} to ${p.exit}`
      next = n ? `Change to ${n.trip.line}, ${hhmm(boardTime(n))}${withTrack(n)}` : `Get off at ${p.exit}, ${hhmm(exitAt(r, p.leg))}`
      break
    }
    case 'missed':
      nowText = `Change at ${p.stop}`
      next = replanning ? 'Looking for the next one…' : null
      break
    case 'arrived':
    case 'ended':
      nowText = `Arrived at ${r.dest}`
  }
  return { parts, at: clamp01((now - start) / total), now: nowText, next, arrives: progress.arrives, left: minsUntil(progress.arrives, now) }
}

// ───────── D7: stops folded ─────────

export interface StopLine {
  name: string
  time: number
}

export interface StopsDigest {
  /** On board: the next stop, unless that is the exit. */
  next: StopLine | null
  /** The stops after it up to the exit (not the exit itself). */
  rest: StopLine[]
  /** "13 more stops, 18 min" when two or more are left in `rest`; one is shown as itself. */
  fold: { count: number; min: number; text: string } | null
}

const stopLine = (c: Call): StopLine => ({ name: c.stop.name, time: c.arr ?? c.dep ?? 0 })

/**
 * D7: what a ride leg shows of its stops. `here` is the call the vehicle has left (or stands
 * at) when the rider is on board, null before boarding.
 */
export function stopsDigest(l: RideLeg, here: number | null, now: number): StopsDigest {
  const from = here ?? l.boardIdx
  const upcoming = l.trip.calls.slice(from + 1, l.exitIdx).map(stopLine)
  const next = here !== null ? (upcoming.shift() ?? null) : null
  const rest = upcoming
  const min = minsUntil(exitTime(l), Math.max(now, here === null ? boardTime(l) : now))
  return { next, rest, fold: rest.length >= 2 ? { count: rest.length, min, text: `${rest.length} more stops, ${min} min` } : null }
}

export type TripItem =
  /** Legs behind the rider, in one grey line with a check: "Walk, Bus 170, change at Steintor". */
  | { k: 'done'; text: string }
  /** D2: the rider, on the walk to the first stop. */
  | { k: 'you'; text: string; time: number }
  /** Boarding or change stop. */
  | { k: 'stop'; time: number; planned?: number; late: number; approx: boolean; name: string; meta: string; warn?: string; current: boolean }
  | { k: 'next'; time: number; name: string }
  | { k: 'mid'; time: number; name: string }
  | { k: 'fold'; key: string; text: string; stops: StopLine[] }
  | { k: 'exit'; time: number; planned?: number; late: number; approx: boolean; name: string; meta: string }

/** Delay of a call as on the timeline: whole minutes from 1, with the planned time. */
function lateOf(c: Call) {
  const time = c.arr ?? c.dep ?? 0
  const sched = c.arr == null ? c.schedDep : c.schedArr
  const d = time - (sched ?? time)
  return d >= MIN ? { late: Math.round(d / MIN), planned: sched } : { late: 0, planned: undefined }
}

const onBoard = (p: Phase) => p.k === 'ride' || p.k === 'early' || p.k === 'warn' || p.k === 'alarm'

/**
 * D7, D2: "Your trip" in the ride. Finished legs fold into one line; per leg the boarding stop
 * while it is ahead, the next stop, the rest folded and the exit (orange at the end). A change
 * stop is listed once, as the exit of the leg before it.
 */
export function tripItems(r: Ride, v: RideView, progress: Progress, now: number): TripItem[] {
  const p = v.phase
  const cur = progress.leg
  const boarded = onBoard(p)
  const out: TripItem[] = []
  const done: string[] = []
  if (r.walkMin && (cur > 0 || boarded)) done.push('Walk')
  for (let i = 0; i < cur; i++) {
    done.push(r.legs[i].trip.line)
    if (i + 1 < cur || boarded) done.push(`change at ${r.legs[i + 1].trip.calls[r.legs[i + 1].boardIdx].stop.name}`)
  }
  if (done.length) out.push({ k: 'done', text: done.join(', ').replace(/^./, c => c.toUpperCase()) })
  if (p.k === 'access' && r.walkMin) out.push({ k: 'you', time: now, text: `Walk ${r.walkMin} min to ${p.stop}` })

  for (let i = cur; i < r.legs.length; i++) {
    const l = r.legs[i]
    const b = l.trip.calls[l.boardIdx]
    if (i === cur && !boarded) {
      const tc = trackChange(l)
      out.push({
        k: 'stop', time: boardTime(l), ...lateOf(b), approx: !l.trip.realtime, name: b.stop.name, current: true,
        meta: i === 0 ? [`${l.trip.line}`, trackLong(tc ? tc.now : b.track, l.trip.mode)].filter(Boolean).join(' from ') : `Change to ${l.trip.line}`,
        warn: tc ? `${trackLong(tc.now, l.trip.mode)}, not ${tc.was}` : undefined,
      })
    }
    const here = i === cur && boarded ? l.exitIdx - progress.toExit : null
    const d = stopsDigest(l, here !== null ? Math.max(l.boardIdx, Math.min(here, l.exitIdx)) : null, now)
    if (d.next) out.push({ k: 'next', ...d.next })
    if (d.fold) out.push({ k: 'fold', key: `leg${i}`, text: d.fold.text, stops: d.rest })
    else d.rest.forEach(s => out.push({ k: 'mid', ...s }))
    const e = l.trip.calls[l.exitIdx]
    const n = r.legs[i + 1]
    if (!n) {
      out.push({ k: 'exit', time: exitAt(r, i), ...lateOf(e), approx: !l.trip.realtime, name: e.stop.name, meta: 'Get off here' })
      continue
    }
    const tc = trackChange(n)
    out.push({
      k: 'stop', time: exitAt(r, i), ...lateOf(e), approx: !l.trip.realtime, name: e.stop.name, current: false,
      meta: `Change to ${n.trip.line} at ${hhmm(boardTime(n))}`,
      warn: tc ? `${trackLong(tc.now, n.trip.mode)}, not ${tc.was}` : undefined,
    })
  }
  return out
}

// ───────── D6: start and destination together ─────────

export interface RouteField {
  from: { title: string; hint?: string; state: 'location' | 'chosen' | 'fallback' | 'missing'; clear: boolean }
  to: { title: string; empty: boolean }
  swap: boolean
}

/** The name of the position of the moment, as start and, after a swap, as destination. */
export const MY_LOCATION = 'Your location'

/** A destination can be saved as a favorite unless it is only where the rider stood at the swap. */
export const canSaveDest = (dest: { name: string } | null) => !!dest && dest.name !== MY_LOCATION

/**
 * D6: the field "From / To". The location is the start unless another one was chosen; without
 * location the fixed or last start stands in, else a start is missing. Swap needs a destination,
 * and a position when the location would become the destination.
 */
export function routeField(o: {
  chosen: { name: string } | null
  denied: boolean
  near?: string
  hasFix: boolean
  fallback?: { name: string; kind: 'fixed' | 'last' } | null
  dest: { name: string } | null
}): RouteField {
  const to = o.dest ? { title: o.dest.name, empty: false } : { title: 'Where to?', empty: true }
  if (o.chosen) return { from: { title: o.chosen.name, hint: 'For the next ride', state: 'chosen', clear: true }, to, swap: !!o.dest }
  const where = o.near ? `Near ${o.near}` : o.hasFix ? 'Current position' : 'Finding your location…'
  if (!o.denied) return { from: { title: MY_LOCATION, hint: where, state: 'location', clear: false }, to, swap: !!o.dest && o.hasFix }
  if (o.fallback) return { from: { title: o.fallback.name, hint: o.fallback.kind === 'fixed' ? 'Your fixed start, location is off' : 'Your last start, location is off', state: 'fallback', clear: false }, to, swap: !!o.dest }
  return { from: { title: 'Choose a start', hint: 'Location is off', state: 'missing', clear: false }, to, swap: false }
}

// ───────── D8: names and sizes ─────────

export type TitleSize = 'xl' | 'l' | 'm'

/** D8: the size of a title by its length and its longest word (a break is allowed after "-" and "/"). */
export function titleSize(name: string): TitleSize {
  // No lookbehind: Safari before 16.4 cannot parse one, and the page would not load at all.
  const longest = Math.max(0, ...name.replace(/[-/]/g, '$& ').split(/\s+/).map(w => w.length))
  if (name.length <= 12 && longest <= 10) return 'xl'
  if (name.length <= 22 && longest <= 14) return 'l'
  return 'm'
}

/** D8: a stop in the town of the ride drops the town in a title: "Hannover-Mergenthaler Weg" → "Mergenthaler Weg". */
export function titleName(name: string, city: string | undefined): string {
  if (!city) return name
  for (const sep of [' ', '-', ', ']) {
    if (name.startsWith(city + sep) && name.length > city.length + sep.length + 2) return name.slice(city.length + sep.length)
  }
  return name
}
