import type { GlassesLink, RideNotice } from './alert'
import type { PlanResult } from './app'
import type { Departure, Trip } from './model'
import { exitAt, type Phase, type Progress, type Receipt, type Ride } from './ride'
import { hhmm, minsUntil, trackLong } from './text'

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
  const next = r.legs[progress.leg + 1]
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
      const detail = p.k === 'warn' ? `Get off next, arrives ${arrival}` : `Arrives ${arrival}${next ? `, then ${next.trip.line}` : ''}`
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

export interface RouteLabel {
  text: string
  /** The stop it stands under, counted from boarding; `you` is the start of the walk. */
  at: number | 'you'
  strong: boolean
}

export interface RouteLine {
  /** The stops of the current leg from boarding to getting off; the last one is the exit. */
  stops: string[]
  /** A walk leads to the first stop, and nothing is travelled yet. */
  walking: boolean
  /** Where the rider is, in stops from boarding; a half is between two stops. Null on the walk. */
  position: number | null
  /** Up to three names under the line, from left to right. */
  labels: RouteLabel[]
}

/** A name of 12 px takes about this much per letter, and the line is this long on a 390 px phone. */
const LABEL_LETTER = 7
const LABEL_GAP = 16
const LINE_WIDTH = 326

/** The line at the top of the ride screen: the current leg, the rider on it and the names under it. */
export function routeLine(r: Ride, p: Phase, progress: Progress): RouteLine {
  const l = r.legs[progress.leg]
  const stops = l.trip.calls.slice(l.boardIdx, l.exitIdx + 1).map(c => c.stop.name)
  const exit = stops.length - 1
  const walking = p.k === 'access' && !!r.walkMin
  // "Get off now" comes after the stop before the exit: the rider is between the two, and the exit stays in sight.
  const position = walking ? null : p.k === 'alarm' ? exit - 0.5 : exit - progress.toExit
  const here = position !== null && Number.isInteger(position) && position < exit ? position : null

  const labels: RouteLabel[] = []
  if (walking) labels.push({ text: 'You', at: 'you', strong: false })
  if (here === null || here === 0) labels.push({ text: stops[0], at: 0, strong: here === 0 })
  else {
    // Up to the middle the name of the position starts at its mark, beyond it the name ends there.
    const reach = (here / exit) * LINE_WIDTH - (here / exit > 0.5 ? stops[here].length * LABEL_LETTER : 0)
    if (stops[0].length * LABEL_LETTER + LABEL_GAP <= reach) labels.push({ text: stops[0], at: 0, strong: false })
    labels.push({ text: stops[here], at: here, strong: true })
  }
  if (exit > 0) labels.push({ text: stops[exit], at: exit, strong: true })
  return { stops, walking, position, labels }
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

/** B3: the line in the head of the ride screen. Only a known connection is said. */
export const glassesLine = (link: GlassesLink) => (link === 'connected' ? 'Glasses connected' : null)

/** When the times of the current leg were last fetched, for the line under the timeline. */
export const updatedLine = (r: Ride, leg: number) => `Updated ${hhmm(r.fetchedAt[leg] ?? r.startedAt)}`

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
  if (visit === 'first') return ['how', 'quick', 'favorites', 'settings']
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
export const PRIVACY_TEXT = 'Your location goes to Transitous only when you open the app, search, look up departures or start a ride, rounded to about 10 m. Near your stop it is compared on this phone and not sent.'
export const SOURCES_TEXT = { before: 'Timetables and live times come from ', link: 'Transitous and its sources', after: '. Stop data © OpenStreetMap contributors.' }
export const LIABILITY_TEXT = 'Hints come without guarantee. Announcements on site take priority.'

export const toneTestNote = (test: null | 'waiting' | string) =>
  test === 'waiting' ? 'Lock the phone now. Three beeps should come in 10 s.' : test ? `Last test: ${test}` : 'Lock the phone after the tap. Three beeps mean it works.'
