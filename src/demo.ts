import { now } from './clock'
import type { Alert, Call, Departure, Favorite, Journey, LatLon, Place, PlanOpts, RideLeg, Step, Stop, TransitSource, Trip } from './model'
import { distance } from './transitous'

// Simulated data source for `?demo=1`: desk test, simulator screenshots and the video
// overlay (E-01, E-04). Same network as the click mockup, in Hannover: the rider starts at the
// square Am Küchengarten in Linden, next to the city centre. Stops, stop order, minutes between stops and bays that
// Transitous returned on 12 Dec 2026. Clock and delays are simulated (6× time).

/** Where the demo rider starts: the public square Am Küchengarten in Hannover-Linden, not a home address. */
export const DEMO_HOME: LatLon = { lat: 52.3702, lon: 9.715 }

/** `?demo=1&miss=1`: the buses run 7 min late, so the change at Steintor is missed (F-26). */
const MISS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('miss')

/** `?demo=1&cancel=1`: Bus 170 is reported as cancelled with the first live update (D-07). */
const CANCEL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('cancel')

/**
 * `?demo=1&drift=1`: Bus 170, which sends no live times, really runs 3 min behind its
 * timetable. Only the simulated position shows it, so the position check (D-08) has to keep
 * "get off now" back until the bus is close to the stop.
 */
const DRIFT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('drift')

/** The bus waits at Goetheplatz until 40 s before Steintor. */
const SHORT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('short')

/** `?demo=1&long=1`: Steintor is called "Hannover-Mergenthaler Weg", a long name for the phone titles (D8). */
const LONG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('long')

/** Where the buses meet Line 6. */
const HUB = LONG ? 'Hannover-Mergenthaler Weg' : 'Steintor'

/**
 * `?demo=1&late=2`: the demo rider sets off this many minutes later than planned, so the buffer
 * on the walk to the stop gets tight (2) or runs out (3) (D2).
 */
const LATE = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('late') ?? 0) || 0 : 0

/** `?demo=1&skip=1`: Line 6 does not stop at Messe/Ost with the first live update, so the ride ends one stop earlier (F-29). */
const SKIP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('skip')

// F-29: Line 6 leaves Steintor from platform 2 instead of 1, runs a diversion, and the lift
// at Kröpcke is out of service (shown with the wheelchair setting only).
const LINE6_ALERTS: Alert[] = [{
  head: 'Diversion after Kröpcke', effect: 'DETOUR', severity: 'WARNING',
  text: 'Construction work until 18:00. Line 6 runs via Aegidientorplatz. All stops on your trip are served.',
}]
const LIFT_ALERT: Alert = { head: 'Lift out of service at Kröpcke', effect: 'ACCESSIBILITY_ISSUE', severity: 'WARNING', text: 'The lift to the platform is out of service. Use Steintor or Aegidientorplatz.' }

/** Builds walk steps from [street, direction, levels, points]. */
function steps(parts: [string, string, [number, number], [number, number][]][]): Step[] {
  return parts.map(([street, dir, lv, pts]) => ({
    dir, street, lv, pts,
    m: pts.slice(1).reduce((n, q, i) => n + distance({ lat: pts[i][0], lon: pts[i][1] }, { lat: q[0], lon: q[1] }), 0),
  }))
}

/** F-35: the walk from the demo start to Am Küchengarten: south, left into Limmerstraße, right to the stop. */
const HOME_WALK: [number, number][] = [[52.3702, 9.715], [52.3699, 9.715], [52.3699, 9.7158], [52.3691, 9.716]]
const homeSteps = () => steps([
  ['', 'DEPART', [0, 0], [HOME_WALK[0], HOME_WALK[1]]],
  ['Limmerstraße', 'CONTINUE', [0, 0], [HOME_WALK[1], HOME_WALK[2]]],
  ['Am Küchengarten', 'CONTINUE', [0, 0], [HOME_WALK[2], HOME_WALK[3]]],
])
/** F-35: the change at Steintor, down to the platform of Line 6: stairs, or a lift for a wheelchair. */
const changeSteps = (wheelchair?: boolean) => steps([
  ['', 'CONTINUE', [0, 0], [[52.3751, 9.7337], [52.3752, 9.734]]],
  ['', wheelchair ? 'ELEVATOR' : 'STAIRS', [0, -1], [[52.3752, 9.734], [52.3753, 9.7341]]],
  ['', 'CONTINUE', [-1, -1], [[52.3753, 9.7341], [52.3756, 9.7345]]],
])

const MIN = 60_000

const COORD: Record<string, [number, number]> = {
  'Wasserstadt Limmer': [52.3816, 9.6862], 'Steinfeldstraße': [52.3803, 9.6905], 'Tegtmeyerstraße': [52.3781, 9.6934],
  'Wunstorfer Straße': [52.375, 9.6952], 'Leinaustraße': [52.3735, 9.7022], 'Am Küchengarten': [52.3691, 9.716],
  'Goetheplatz': [52.3723, 9.7287], 'Steintor': [52.3751, 9.7337], 'Hannover-Mergenthaler Weg': [52.3751, 9.7337], 'Hauptbahnhof/Rosenstraße': [52.377, 9.7378],
  'Hauptbahnhof/ZOB': [52.379, 9.7426], 'Kröpcke': [52.3745, 9.7386], 'Aegidientorplatz': [52.3678, 9.7431],
  'Messe/Ost (EXPO-Plaza)': [52.3207, 9.8148], 'Seelze Bahnhof': [52.3961, 9.5975],
}
const stop = (name: string): Stop => {
  const [lat, lon] = COORD[name] ?? [52.37, 9.73]
  return { id: `demo:${name}`, name, lat, lon, city: 'Hannover' }
}

interface Line {
  line: string
  mode: 'BUS' | 'SUBWAY'
  rt: boolean
  stations: string[]
  offs: number[]
}

const BUS = ['Steinfeldstraße', 'Tegtmeyerstraße', 'Wunstorfer Straße', 'Leinaustraße', 'Am Küchengarten', 'Goetheplatz', HUB, 'Hauptbahnhof/Rosenstraße', 'Hauptbahnhof/ZOB']
const NET: Line[] = [
  { line: 'Bus 170', mode: 'BUS', rt: false, stations: ['Wasserstadt Limmer', ...BUS], offs: [0, 1, 2, 4, 7, 9, 11, 13, 15, 19] },
  { line: 'Bus 700', mode: 'BUS', rt: true, stations: ['Seelze Bahnhof', 'Seelze Bredenbeeke', 'Letter Kastanienplatz', 'Letter Klöcknerstraße', 'Zum Buchengarten', 'Martin-Luther-Kirche', 'Tegtmeyerallee', ...BUS], offs: [0, 4, 9, 12, 13, 15, 16, 19, 20, 22, 25, 27, 29, 31, 33, 37] },
  { line: 'Line 6', mode: 'SUBWAY', rt: true, stations: [HUB, 'Kröpcke', 'Aegidientorplatz', 'Marienstraße', 'Braunschweiger Platz', 'Freundallee', 'Kerstingstraße', 'Kinderkrankenhaus Auf der Bult', 'Zuschlagstraße', 'Bünteweg/TiHo', 'August-Madsack-Straße', 'Seelhorster Allee', 'Emslandstraße', 'Brabeckstraße', 'Feldbuschwende', 'Kronsberg', 'Krügerskamp', 'Stockholmer Allee', 'Messe/Ost (EXPO-Plaza)'], offs: [0, 1, 3, 4, 5, 7, 9, 10, 12, 13, 14, 15, 16, 18, 19, 20, 21, 23, 25] },
]

/** Walking minutes from the demo start to the stops nearby (set by hand for the demo). */
const NEARBY: [string, number][] = [['Am Küchengarten', 2]]

interface Run {
  net: Line
  /** Indices into net.stations, in riding order. */
  idx: number[]
  start: number
  /** Departure at the stop the run was first asked for (where the rider boards). */
  from: number
}
const runs = new Map<string, Run>()

/** A run of `net` from station `a` towards station `b` (whole line end to end), departing `a` at `t`. */
function run(net: Line, a: string, towards: string, t: number): Trip {
  const ia = net.stations.indexOf(a)
  const ib = net.stations.indexOf(towards)
  const dir = ia < ib ? 1 : -1
  const end = dir > 0 ? net.stations.length - 1 : 0
  const idx: number[] = []
  for (let i = dir > 0 ? 0 : net.stations.length - 1; dir > 0 ? i <= end : i >= end; i += dir) idx.push(i)
  // Start time of the whole run so that it reaches `a` at `t`.
  const start = t - Math.abs(net.offs[ia] - net.offs[idx[0]]) * MIN
  const id = `demo-${net.line}-${dir}-${start}-${t}`
  if (!runs.has(id)) runs.set(id, { net, idx, start, from: t })
  return build(id)
}

/** The `k`-th connection from `origin` (after a walk of `walk` min) to `dest`, starting at `t0`. */
function journeyAt(origin: string, walk: number, dest: string, t0: number, k: number, opts?: PlanOpts): Journey | null {
  const dep = t0 + (walk + 2) * MIN
  const legs: Journey['legs'] = []
  if (walk) legs.push({ kind: 'walk', from: 'Start', to: origin, start: t0, end: t0 + walk * MIN, steps: origin === 'Am Küchengarten' ? homeSteps() : undefined })
  const pick = (ls: Line[]) => ls[k % ls.length]
  // A line that runs straight there (also a new connection after a missed change, F-26).
  const direct = pick(NET.filter(n => n.stations.includes(origin) && n.stations.includes(dest)))
  // Else with a change at the hub, where the buses meet Line 6. The start can be any
  // stop of the network (F-08), so both lines are looked up.
  const first = pick(NET.filter(n => n.stations.includes(origin) && n.stations.includes(HUB)))
  const second = NET.find(n => n.stations.includes(HUB) && n.stations.includes(dest))
  const change = (k === 1 ? 3 : 6) * MIN
  if (direct) {
    legs.push(legOf(run(direct, origin, dest, dep), origin, dest))
  } else if (first && second) {
    const a = run(first, origin, HUB, dep)
    const atHub = a.calls.find(c => c.stop.name === HUB)!.arr!
    legs.push(legOf(a, origin, HUB))
    legs.push({ kind: 'walk', from: HUB, to: HUB, start: atHub, end: atHub + change, steps: changeSteps(opts?.wheelchair) })
    legs.push(legOf(run(second, HUB, dest, atHub + change), HUB, dest))
  } else return null
  const rides = legs.filter((l): l is RideLeg => l.kind === 'ride')
  const last = rides[rides.length - 1]
  const id = `demo-it|${rides.map(l => l.trip.tripId).join('|')}`
  return { id, legs, start: t0, end: last.trip.calls[last.exitIdx].arr!, transfers: rides.length - 1 }
}

/** Rebuilds a run from its id, so a ride resumed after a page reload still gets updates. */
function revive(id: string): Run | undefined {
  const m = /^demo-(.+)-(-?1)-(\d+)-(\d+)$/.exec(id)
  const net = m && NET.find(n => n.line === m[1])
  if (!m || !net) return undefined
  const idx = net.stations.map((_, i) => i)
  if (m[2] === '-1') idx.reverse()
  const r = { net, idx, start: +m[3], from: +m[4] }
  runs.set(id, r)
  return r
}

function build(id: string): Trip {
  const r = runs.get(id) ?? revive(id)
  if (!r) throw new Error('unknown demo trip')
  const o0 = r.net.offs[r.idx[0]]
  // One minute after the rider's departure the vehicle runs 2 min late, so the demo shows F-24.
  // In the missed-connection demo the buses report 7 min instead.
  const bus = MISS && r.net.mode === 'BUS'
  const onRoad = r.from + MIN
  const late = (r.net.rt || bus) && now() > onRoad ? (bus ? 7 : 2) * MIN : 0
  const bay = r.idx[0] === 0 ? '1' : '2'
  const six = r.net.line === 'Line 6'
  const calls: Call[] = r.idx.map(i => {
    const sched = r.start + Math.abs(r.net.offs[i] - o0) * MIN
    // Only stops still ahead when the delay starts move, so the count never jumps back.
    const t = sched > onRoad ? sched + late : sched
    const name = r.net.stations[i]
    const c: Call = { stop: stop(name), arr: t, dep: t, schedArr: sched, schedDep: sched, track: bay }
    // F-29: Line 6 from platform 2 instead of 1; the lift at Kröpcke is out of service.
    if (six && bay === '1') Object.assign(c, { track: '2', schedTrack: '1' })
    if (six && name === 'Kröpcke') c.alerts = [LIFT_ALERT]
    return c
  })
  if (SHORT && r.net.mode === 'BUS' && bay === '1') {
    const prev = calls.findIndex(c => c.stop.name === 'Goetheplatz')
    const exit = calls[prev + 1]
    calls[prev].dep = exit.arr! - 40_000
    calls[prev].schedDep = exit.schedArr! - 40_000
  }
  const lastCall = calls[calls.length - 1]
  if (SKIP && six && now() > onRoad && lastCall.stop.name.startsWith('Messe')) lastCall.cancelled = true
  const last = r.net.stations[r.idx[r.idx.length - 1]]
  return {
    tripId: id, line: r.net.line, headsign: last, mode: r.net.mode, realtime: r.net.rt || bus, calls,
    wheelchair: r.net.line !== 'Bus 700', alerts: six ? LINE6_ALERTS : undefined,
  }
}

const minute = (t: number) => Math.ceil(t / MIN) * MIN

function departure(trip: Trip, at: string, walk: number): Departure {
  const c = trip.calls.find(x => x.stop.name === at)!
  return { tripId: trip.tripId, line: trip.line, headsign: trip.headsign, stop: c.stop, dep: c.dep!, schedDep: c.schedDep!, track: c.track, mode: trip.mode, realtime: trip.realtime, walkM: walk * 75, wheelchair: trip.wheelchair }
}

/** Ride leg on `trip` from `a` to `b`. */
function legOf(trip: Trip, a: string, b: string) {
  return { kind: 'ride' as const, trip, boardIdx: trip.calls.findIndex(c => c.stop.name === a), exitIdx: trip.calls.findIndex(c => c.stop.name === b) }
}

export const demoSource: TransitSource = {
  async searchPlaces(text) {
    const q = text.toLowerCase()
    const all = [...new Set(NET.flatMap(n => n.stations))]
    return all
      .filter(s => s.toLowerCase().includes(q))
      .slice(0, 8)
      .map((s): Place => ({ kind: 'stop', id: `demo:${s}`, name: s, area: NET.filter(n => n.stations.includes(s)).map(n => n.line).join(', '), ...latlon(s) }))
  },

  async nearbyStops() {
    return NEARBY.map(([s, w]) => ({ ...stop(s), distM: w * 75 }))
  },

  async departures(stopId) {
    const t = minute(now())
    const name = stopId.replace('demo:', '')
    const walk = NEARBY.find(n => n[0] === name)?.[1] ?? 0
    const out: Departure[] = []
    for (const net of NET) {
      if (!net.stations.includes(name)) continue
      for (const [k, end] of [net.stations[net.stations.length - 1], net.stations[0]].entries()) {
        if (end === name) continue
        // Two runs per direction, 10 minutes apart.
        for (const extra of [0, 10]) out.push(departure(run(net, name, end, t + (walk + 2 + k * 3 + extra) * MIN), name, walk))
      }
    }
    return out.sort((a, b) => a.dep - b.dep)
  },

  async planJourney(from, to, time, opts?: PlanOpts): Promise<Journey[]> {
    const origin = 'id' in from && from.id ? from.id.replace('demo:', '') : NEARBY[0][0]
    const walk = 'id' in from && from.id ? 0 : NEARBY.find(n => n[0] === origin)?.[1] ?? 5
    if (to.name === origin) return []
    const t0 = minute(Math.max(time ?? 0, now()))
    // D1: three connections 5 min apart; the second takes the other bus and a quicker change.
    return [0, 1, 2].map(k => journeyAt(origin, walk, to.name, t0 + k * 5 * MIN, k, opts)).filter((j): j is Journey => !!j)
  },

  async getTrip(tripId) {
    return live(build(tripId))
  },

  /** F-34: the whole connection again, from the trips its id names. */
  async refreshJourney(id) {
    const trips = id.split('|').slice(1).map(t => live(build(t)))
    const legs = trips.map(trip => ({ kind: 'ride' as const, trip, boardIdx: 0, exitIdx: trip.calls.length - 1 }))
    const end = trips[trips.length - 1].calls[trips[trips.length - 1].calls.length - 1].arr!
    return { id, legs, start: trips[0].calls[0].dep!, end, transfers: trips.length - 1 }
  },
}

/** What the live update says about a trip: `cancel=1` cancels Bus 170. */
const live = (trip: Trip): Trip => (CANCEL && trip.line === 'Bus 170' ? { ...trip, cancelled: true } : trip)

/**
 * Where the rider of the demo is: at home, then at the boarding stop, then moving along the
 * legs between the stops as their times say (3 min later on a trip without live times with
 * `drift=1`). Stands in for the phone's location.
 */
export function demoPosition(legs: RideLeg[] | undefined): LatLon {
  if (!legs?.length) return DEMO_HOME
  for (const [i, l] of legs.entries()) {
    const t = now() - (DRIFT && !l.trip.realtime ? 3 * MIN : 0)
    const calls = l.trip.calls
    const dep = (k: number) => calls[k].dep ?? calls[k].arr ?? 0
    const arr = (k: number) => calls[k].arr ?? calls[k].dep ?? 0
    if (t < dep(l.boardIdx)) {
      if (i > 0) return calls[l.boardIdx].stop
      // F-35: at home, then along the walk to the stop (2 min), then waiting there.
      const f = (t - (dep(l.boardIdx) - (4 - LATE) * MIN)) / (2 * MIN)
      if (f <= 0) return DEMO_HOME
      if (f >= 1 || calls[l.boardIdx].stop.name !== 'Am Küchengarten') return calls[l.boardIdx].stop
      return along(HOME_WALK, f)
    }
    if (t > arr(l.exitIdx)) continue
    for (let k = l.boardIdx; k < l.exitIdx; k++) {
      if (t > arr(k + 1)) continue
      const f = Math.min(1, Math.max(0, (t - dep(k)) / Math.max(1, arr(k + 1) - dep(k))))
      const a = calls[k].stop
      const b = calls[k + 1].stop
      return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f }
    }
  }
  const last = legs[legs.length - 1]
  return last.trip.calls[last.exitIdx].stop
}

/** The point a fraction `f` of the way along `pts`. */
function along(pts: [number, number][], f: number): LatLon {
  const seg = pts.slice(1).map((q, i) => distance({ lat: pts[i][0], lon: pts[i][1] }, { lat: q[0], lon: q[1] }))
  let d = f * seg.reduce((a, b) => a + b, 0)
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) {
      const g = seg[i] ? d / seg[i] : 0
      return { lat: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * g, lon: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * g }
    }
    d -= seg[i]
  }
  const z = pts[pts.length - 1]
  return { lat: z[0], lon: z[1] }
}

function latlon(name: string) {
  const s = stop(name)
  return { lat: s.lat, lon: s.lon }
}

/** The mockup's sample favorites, so the glasses start screen is not empty in the simulator. */
export const DEMO_FAVORITES: Favorite[] = [
  { id: 'demo-messe', name: 'Messe', dest: { kind: 'stop', id: 'demo:Messe/Ost (EXPO-Plaza)', name: 'Messe/Ost (EXPO-Plaza)', ...latlon('Messe/Ost (EXPO-Plaza)') } },
  { id: 'demo-station', name: 'Station', dest: { kind: 'stop', id: 'demo:Hauptbahnhof/ZOB', name: 'Hauptbahnhof/ZOB', ...latlon('Hauptbahnhof/ZOB') }, start: stop('Leinaustraße') },
]
