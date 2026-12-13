// Source-independent data model (D-10). Views and ride logic only know these types;
// everything Transitous-specific stays in transitous.ts.

export interface LatLon {
  lat: number
  lon: number
}

/** A search hit: a stop or an address/place (F-01, F-07). */
export interface Place extends LatLon {
  kind: 'stop' | 'address'
  /** Stop id (only for stops). Addresses are planned by coordinate. */
  id?: string
  name: string
  /** Town or district, for telling equal names apart on the phone. */
  area?: string
  /** Town the stop belongs to ("Hannover"), for short names on the glasses. */
  city?: string
}

export interface Stop extends LatLon {
  id: string
  name: string
  /** Town the stop belongs to, when the source says so. */
  city?: string
}

/** A service alert from the source (GTFS-RT), reduced to what the app shows. */
export interface Alert {
  /** One short line: the read-aloud header when the source has one, else the header. */
  head: string
  /** The longer text, read on demand (read-aloud version first). */
  text?: string
  /** GTFS-RT effect, e.g. DETOUR, NO_SERVICE, ACCESSIBILITY_ISSUE. */
  effect?: string
  /** INFO, WARNING, SEVERE or UNKNOWN_SEVERITY. */
  severity?: string
  /** When it applies, as [start, end) in epoch ms. Missing = for as long as the source sends it. */
  when?: [number, number][]
}

/** One call of a vehicle at a stop. Times are epoch ms; `arr`/`dep` are realtime if known, else scheduled. */
export interface Call {
  stop: Stop
  arr?: number
  dep?: number
  schedArr?: number
  schedDep?: number
  /** Platform or bay now (realtime if known). */
  track?: string
  /** Platform or bay in the timetable, when the source says so: differs from `track` on a platform change. */
  schedTrack?: string
  cancelled?: boolean
  /** Alerts for this stop. */
  alerts?: Alert[]
}

/** One vehicle trip (or the part of it the rider is on). */
export interface Trip {
  tripId: string
  line: string
  headsign: string
  mode: string
  realtime: boolean
  /** The whole trip is cancelled (D-07). */
  cancelled?: boolean
  /** Room for a wheelchair on board: true, false, or unknown (undefined). */
  wheelchair?: boolean
  /** Alerts for this trip. */
  alerts?: Alert[]
  calls: Call[]
}

/** A departure at a stop (F-15). */
export interface Departure {
  tripId: string
  line: string
  headsign: string
  stop: Stop
  /** Realtime departure if known, else scheduled (epoch ms). */
  dep: number
  schedDep: number
  track?: string
  mode: string
  realtime: boolean
  /** Walking distance from the user in metres (set by the quick-ride search). */
  walkM?: number
  /** Room for a wheelchair on board: true, false, or unknown. */
  wheelchair?: boolean
}

/** One piece of a walk as the source gives it (see walk.ts for what the rider is told). */
export interface Step {
  /** Source direction: CONTINUE, LEFT, …, STAIRS, ELEVATOR. */
  dir: string
  street: string
  /** Metres. */
  m: number
  /** Level at start and end (stairs and lifts). */
  lv: [number, number]
  /** The way, as [lat, lon] points. */
  pts: [number, number][]
}

export interface WalkLeg {
  kind: 'walk'
  from: string
  to: string
  start: number
  end: number
  /** The way step by step, when the source has it. */
  steps?: Step[]
}

/** A ride on one vehicle: board at `boardIdx`, get off at `exitIdx` (indices into trip.calls). */
export interface RideLeg {
  kind: 'ride'
  trip: Trip
  boardIdx: number
  exitIdx: number
}

export type Leg = WalkLeg | RideLeg

export interface Journey {
  /** The source's id for this connection, to bring all of it up to date at once (refresh-itinerary). */
  id?: string
  legs: Leg[]
  start: number
  end: number
  transfers: number
}

export const rideLegs = (j: Journey): RideLeg[] => j.legs.filter((l): l is RideLeg => l.kind === 'ride')

/** F-36: a ride of the connection says it has no room for a wheelchair. */
export const noWheelchair = (j: Journey): boolean => rideLegs(j).some(l => l.trip.wheelchair === false)

/** Minutes on foot to the first stop (0 without a walk): the walk itself, not the wait after it. */
export const leadWalkMin = (j: Journey): number => {
  const l = j.legs[0]
  return l?.kind === 'walk' ? Math.max(1, Math.round((l.end - l.start) / 60_000)) : 0
}

/** Departure time at the boarding stop. */
export const boardTime = (l: RideLeg): number => {
  const c = l.trip.calls[l.boardIdx]
  return c.dep ?? c.arr ?? 0
}

/** Arrival time at the exit stop. */
export const exitTime = (l: RideLeg): number => {
  const c = l.trip.calls[l.exitIdx]
  return c.arr ?? c.dep ?? 0
}

/** Adapter interface (D-10). One implementation for the submission: Transitous. */
export interface TransitSource {
  searchPlaces(text: string, near?: LatLon): Promise<Place[]>
  nearbyStops(at: LatLon): Promise<(Stop & { distM: number })[]>
  /** The next `n` departures at a stop, from `from` on (epoch ms, default now). */
  departures(stopId: string, n: number, from?: number): Promise<Departure[]>
  /** Connections, best first. A way on foot alone comes as a journey without ride legs. */
  planJourney(from: LatLon | Stop, to: Place, time?: number, opts?: PlanOpts): Promise<Journey[]>
  getTrip(tripId: string): Promise<Trip>
  /** The same connection with fresh times, platforms and alerts (experimental at the source). */
  refreshJourney?(id: string, opts?: PlanOpts): Promise<Journey>
}

export interface PlanOpts {
  /** Walks and changes planned for a wheelchair. */
  wheelchair?: boolean
}

export interface Favorite {
  id: string
  /** ≤ 12 characters (F-01). */
  name: string
  dest: Place
  /** Optional fixed start stop, the fallback without location (F-06). */
  start?: Stop
  /** F-27: extra heads-up two stops ahead. */
  early?: boolean
}
