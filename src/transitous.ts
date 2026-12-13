import type { Alert, Call, Journey, LatLon, Leg, PlanOpts, Step, Stop, TransitSource, Trip } from './model'
import { decodePolyline } from './walk'

// Transitous (MOTIS v2) adapter (D-11). CORS is open (`Access-Control-Allow-Origin: *`),
// no key. Only plain GETs without custom headers, so the WebView never needs a preflight.
// Usage rules (D-12): open source, non-commercial, sparing requests, attribution link to
// transitous.org/sources. In the WebView the Referer identifies the client.

export const BASE = 'https://api.transitous.org'

/** Rounds coordinates to 4 decimals (≈ 11 m) before they leave the device (R-41). */
const coord = (p: LatLon) => `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`

async function get<T>(path: string, params: Record<string, string | number | boolean>): Promise<T> {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) qs.set(k, String(v))
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(`${BASE}${path}?${qs}`, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`Transitous ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

// ── raw MOTIS shapes (only the fields we read) ──

interface MAlert {
  headerText?: string
  descriptionText?: string
  ttsHeaderText?: string
  ttsDescriptionText?: string
  effect?: string
  severityLevel?: string
  impactPeriod?: { start: string; end: string }[]
}

interface MStep {
  relativeDirection: string
  distance: number
  streetName?: string
  fromLevel?: number
  toLevel?: number
  polyline?: { points: string; precision?: number }
}

interface MPlace {
  name: string
  stopId?: string
  parentId?: string
  lat: number
  lon: number
  arrival?: string
  departure?: string
  scheduledArrival?: string
  scheduledDeparture?: string
  track?: string
  scheduledTrack?: string
  cancelled?: boolean
  alerts?: MAlert[]
}

interface MLeg {
  mode: string
  from: MPlace
  to: MPlace
  startTime: string
  endTime: string
  realTime?: boolean
  cancelled?: boolean
  headsign?: string
  tripId?: string
  routeShortName?: string
  displayName?: string
  intermediateStops?: MPlace[]
  alerts?: MAlert[]
  steps?: MStep[]
  wheelchairAccessible?: 'ACCESSIBLE' | 'NOT_ACCESSIBLE'
}

interface MItinerary {
  id?: string
  startTime: string
  endTime: string
  transfers: number
  legs: MLeg[]
}

interface MStopTime {
  place: MPlace
  mode: string
  realTime: boolean
  headsign: string
  tripId: string
  routeShortName?: string
  displayName?: string
  cancelled?: boolean
  tripCancelled?: boolean
  wheelchairAccessible?: 'ACCESSIBLE' | 'NOT_ACCESSIBLE'
}

interface MGeo {
  type: 'STOP' | 'PLACE' | 'ADDRESS'
  name: string
  id: string
  lat: number
  lon: number
  street?: string
  houseNumber?: string
  areas?: { name: string; default?: boolean }[]
}

const ms = (s?: string) => (s ? Date.parse(s) : undefined)

/** Alerts with some text, once each (the same alert often comes for every stop). */
function alertsOf(list?: MAlert[]): Alert[] | undefined {
  const out: Alert[] = []
  for (const a of list ?? []) {
    const head = (a.ttsHeaderText || a.headerText || '').trim()
    if (!head || out.some(x => x.head === head)) continue
    const text = (a.ttsDescriptionText || a.descriptionText || '').trim()
    const when = a.impactPeriod?.map((p): [number, number] => [Date.parse(p.start), Date.parse(p.end)]).filter(([x, y]) => !Number.isNaN(x) && !Number.isNaN(y))
    out.push({ head, text: text && text !== head ? text : undefined, effect: a.effect, severity: a.severityLevel, when: when?.length ? when : undefined })
  }
  return out.length ? out : undefined
}

const wheelchairOf = (w?: string) => (w === 'ACCESSIBLE' ? true : w === 'NOT_ACCESSIBLE' ? false : undefined)

const stepOf = (x: MStep): Step => ({
  dir: x.relativeDirection,
  street: x.streetName ?? '',
  m: x.distance,
  lv: [x.fromLevel ?? 0, x.toLevel ?? 0],
  pts: x.polyline?.points ? decodePolyline(x.polyline.points, x.polyline.precision ?? 6) : [],
})

/** Prefer the parent station id: one id per stop, independent of the platform. */
const stopOf = (p: MPlace): Stop => ({ id: p.parentId || p.stopId || `${p.lat},${p.lon}`, name: p.name, lat: p.lat, lon: p.lon })

const callOf = (p: MPlace): Call => ({
  stop: stopOf(p),
  arr: ms(p.arrival),
  dep: ms(p.departure),
  schedArr: ms(p.scheduledArrival),
  schedDep: ms(p.scheduledDeparture),
  track: p.track || p.scheduledTrack || undefined,
  schedTrack: p.scheduledTrack || undefined,
  cancelled: p.cancelled || undefined,
  alerts: alertsOf(p.alerts),
})

const lineOf = (x: { routeShortName?: string; displayName?: string; mode: string }) =>
  x.routeShortName || x.displayName || x.mode

/** A transit leg → the part of the trip the rider is on (board, intermediate stops, exit). */
function tripFromLeg(l: MLeg): Trip {
  const calls = [callOf(l.from), ...(l.intermediateStops ?? []).map(callOf), callOf(l.to)]
  return {
    tripId: l.tripId ?? '', line: lineOf(l), headsign: l.headsign ?? '', mode: l.mode, realtime: !!l.realTime,
    cancelled: l.cancelled || undefined, wheelchair: wheelchairOf(l.wheelchairAccessible), alerts: alertsOf(l.alerts), calls,
  }
}

const TRANSIT_SKIP = new Set(['WALK', 'BIKE', 'CAR', 'RENTAL', 'FLEX', 'ODM', 'CAR_PARKING', 'CAR_DROPOFF'])

function journeyOf(it: MItinerary): Journey {
  const legs: Leg[] = it.legs.map(l =>
    TRANSIT_SKIP.has(l.mode) || !l.tripId
      ? { kind: 'walk', from: l.from.name, to: l.to.name, start: Date.parse(l.startTime), end: Date.parse(l.endTime), steps: l.steps?.length ? l.steps.map(stepOf) : undefined }
      : (() => {
          const trip = tripFromLeg(l)
          return { kind: 'ride' as const, trip, boardIdx: 0, exitIdx: trip.calls.length - 1 }
        })(),
  )
  return { id: it.id, legs, start: Date.parse(it.startTime), end: Date.parse(it.endTime), transfers: it.transfers }
}

const cityOf = (g: MGeo) => g.areas?.find(x => x.default)?.name

function areaOf(g: MGeo): string | undefined {
  const a = g.areas?.find(x => x.default)?.name
  return a && !g.name.startsWith(a) ? a : undefined
}

export const transitous: TransitSource = {
  async searchPlaces(text, near) {
    const params: Record<string, string> = { text }
    if (near) params.place = coord(near)
    const res = await get<MGeo[]>('/api/v1/geocode', params)
    return res.slice(0, 8).map(g => ({
      kind: g.type === 'STOP' ? 'stop' : 'address',
      id: g.type === 'STOP' ? g.id : undefined,
      name: g.type === 'ADDRESS' && g.street ? `${g.street} ${g.houseNumber ?? ''}`.trim() : g.name,
      area: areaOf(g),
      city: cityOf(g),
      lat: g.lat,
      lon: g.lon,
    }))
  },

  async nearbyStops(at) {
    const res = await get<MGeo[]>('/api/v1/reverse-geocode', { place: coord(at), type: 'STOP' })
    return res.map(g => ({ id: g.id, name: g.name, lat: g.lat, lon: g.lon, city: cityOf(g), distM: distance(at, g) }))
  },

  async departures(stopId, n, from) {
    const params: Record<string, string | number | boolean> = { stopId, n, arriveBy: false }
    // Asking from the moment the rider can be there keeps busy stops from filling the
    // list with departures that are gone before they arrive (F-15).
    if (from) params.time = new Date(from).toISOString()
    const res = await get<{ stopTimes: MStopTime[] }>('/api/v5/stoptimes', params)
    return res.stopTimes
      .filter(s => !s.cancelled && !s.tripCancelled)
      .map(s => ({
        tripId: s.tripId,
        line: lineOf(s),
        headsign: s.headsign,
        stop: stopOf(s.place),
        dep: ms(s.place.departure) ?? 0,
        schedDep: ms(s.place.scheduledDeparture) ?? 0,
        track: s.place.track || s.place.scheduledTrack || undefined,
        mode: s.mode,
        realtime: s.realTime,
        wheelchair: wheelchairOf(s.wheelchairAccessible),
      }))
  },

  async planJourney(from, to, time, opts) {
    const fromPlace = 'id' in from && from.id ? from.id : coord(from)
    const toPlace = to.kind === 'stop' && to.id ? to.id : coord(to)
    const params: Record<string, string | number> = { fromPlace, toPlace, maxTransfers: 2, ...profile(opts) }
    if (time) params.time = new Date(time).toISOString()
    const res = await get<{ itineraries: MItinerary[]; direct?: MItinerary[] }>('/api/v5/plan', params)
    // `direct` is the way on foot, if there is a short one: it comes last, so the caller can
    // tell "you can walk there" from "no connection" (F-07).
    return [...res.itineraries, ...(res.direct ?? [])].map(journeyOf)
  },

  async getTrip(tripId) {
    const res = await get<MItinerary>('/api/v5/trip', { tripId })
    const leg = res.legs.find(l => l.tripId) ?? res.legs[0]
    if (!leg) throw new Error('Trip without legs')
    return tripFromLeg(leg)
  },

  // Experimental at the source (MOTIS marks it so): only under /api/v6, may change without
  // a new version. The caller falls back to getTrip when it fails.
  async refreshJourney(id, opts) {
    return journeyOf(await get<MItinerary>('/api/v6/refresh-itinerary', { itineraryId: id, ...profile(opts) }))
  },
}

/** F-36: walks and changes for a wheelchair. */
const profile = (o?: PlanOpts): Record<string, string> => (o?.wheelchair ? { pedestrianProfile: 'WHEELCHAIR' } : {})

/** Metres between two points (equirectangular, fine for walking distances). */
export function distance(a: LatLon, b: LatLon): number {
  const R = 6371000
  const rad = Math.PI / 180
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad)
  const y = (b.lat - a.lat) * rad
  return Math.sqrt(x * x + y * y) * R
}
