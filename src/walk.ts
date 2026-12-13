import type { LatLon, Step } from './model'

// The walk step by step (F-35). The source splits a walk into many short pieces, most of
// them "CONTINUE" without a turn, often without a street name. This turns them into what a
// rider is told: one move per street, stairs or lift, with the turn worked out from the
// shape of the way, and finds the next move from where the rider is (on the device only).

/** One thing to do on the walk: `say` happens at the start of the piece, then `m` metres along `pts`. */
export interface Move {
  say: string
  m: number
  pts: [number, number][]
}

/** Decodes an encoded polyline (Google format) with `precision` decimals. */
export function decodePolyline(s: string, precision = 6): [number, number][] {
  const f = 10 ** precision
  const out: [number, number][] = []
  let i = 0
  let lat = 0
  let lon = 0
  const next = () => {
    let shift = 0
    let res = 0
    let b: number
    do {
      b = s.charCodeAt(i++) - 63
      res |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    return res & 1 ? ~(res >> 1) : res >> 1
  }
  while (i < s.length) {
    lat += next()
    lon += next()
    out.push([lat / f, lon / f])
  }
  return out
}

const RAD = Math.PI / 180

/** Metres between two points (equirectangular, fine for a walk). */
function dist(a: [number, number], b: [number, number]): number {
  const x = (b[1] - a[1]) * RAD * Math.cos(((a[0] + b[0]) / 2) * RAD)
  const y = (b[0] - a[0]) * RAD
  return Math.sqrt(x * x + y * y) * 6371000
}

/** Compass bearing from a to b in degrees. */
function bearing(a: [number, number], b: [number, number]): number {
  const x = (b[1] - a[1]) * Math.cos(((a[0] + b[0]) / 2) * RAD)
  const y = b[0] - a[0]
  return (Math.atan2(x, y) / RAD + 360) % 360
}

/** Bearing over the first (`fromEnd` false) or last `span` metres of a way. */
function heading(pts: [number, number][], fromEnd: boolean, span = 15): number | null {
  if (pts.length < 2) return null
  const p = fromEnd ? [...pts].reverse() : pts
  let d = 0
  let k = 1
  while (k < p.length - 1 && d + dist(p[k - 1], p[k]) < span) d += dist(p[k - 1], p[k++])
  if (dist(p[0], p[k]) < 1) return null
  const b = bearing(p[0], p[k])
  return fromEnd ? (b + 180) % 360 : b
}

/** Change of heading in degrees, −180 (left) to 180 (right). */
const delta = (before: number | null, after: number | null): number | null =>
  before === null || after === null ? null : ((after - before + 540) % 360) - 180

const BEND = 45 // a way without a name that bends more than this is a new piece
const FOLD_MAX = 60 // stairs or a lift take up the way after them up to this many metres in all

/** "Left", "Slight right", "Straight on", … from the change of heading. */
export function turnWord(before: number | null, after: number | null): string {
  const d = delta(before, after)
  if (d === null) return 'Go on'
  const a = Math.abs(d)
  const side = d < 0 ? 'left' : 'right'
  if (a < 25) return 'Straight on'
  if (a < 60) return `Slight ${side}`
  if (a < 150) return side === 'left' ? 'Left' : 'Right'
  return `Sharp ${side}`
}

const MIN_PIECE = 12 // pieces shorter than this melt into their neighbour (m)

interface Piece {
  kind: 'way' | 'stairs' | 'lift'
  street: string
  m: number
  lv: [number, number]
  pts: [number, number][]
}

const kindOf = (s: Step): Piece['kind'] => (s.dir === 'STAIRS' ? 'stairs' : s.dir === 'ELEVATOR' ? 'lift' : 'way')

/** The moves of a walk, in order. Empty when the source gave no steps. */
export function moves(steps: Step[] | undefined): Move[] {
  if (!steps?.length) return []
  // 1. One piece per street, stairs or lift. A piece without a street name goes on as long
  // as the way does not bend; a bend starts a new piece. A short way without a name right
  // after stairs or a lift is part of them ("Stairs up", then on to the platform).
  const pieces: Piece[] = []
  const add = (to: Piece, s: Step) => {
    to.m += s.m
    to.pts.push(...s.pts.slice(to.pts.length ? 1 : 0))
  }
  for (const s of steps) {
    const kind = kindOf(s)
    const street = s.street.trim()
    const last = pieces[pieces.length - 1]
    if (last && kind === 'way' && last.kind === 'way') {
      const bend = s.m >= MIN_PIECE ? Math.abs(delta(heading(last.pts, true), heading(s.pts, false)) ?? 0) : 0
      if (street === last.street || (!street && bend < BEND)) {
        add(last, s)
        continue
      }
    }
    if (last && kind === 'way' && last.kind !== 'way' && !street && last.m + s.m <= FOLD_MAX) {
      add(last, s)
      continue
    }
    pieces.push({ kind, street, m: s.m, lv: s.lv, pts: [...s.pts] })
  }
  // 2. Short bits of way melt into the piece before (or after, at the start).
  const merged: Piece[] = []
  for (const p of pieces) {
    const last = merged[merged.length - 1]
    if (p.kind === 'way' && p.m < MIN_PIECE && last) {
      last.m += p.m
      if (last.kind === 'way') last.pts.push(...p.pts.slice(1))
      continue
    }
    if (last && last.kind === 'way' && last.m < MIN_PIECE && p.kind === 'way' && merged.length === 1) {
      p.m += last.m
      p.pts = [...last.pts, ...p.pts.slice(1)]
      merged.pop()
    }
    // Two pieces of the same street after melting are one.
    if (last && last.kind === 'way' && p.kind === 'way' && last.street === p.street) {
      last.m += p.m
      last.pts.push(...p.pts.slice(1))
      continue
    }
    merged.push(p)
  }
  // 3. What to say at the start of each piece.
  return merged.map((p, i) => {
    let say: string
    if (p.kind === 'stairs') say = p.lv[1] > p.lv[0] ? 'Stairs up' : p.lv[1] < p.lv[0] ? 'Stairs down' : 'Stairs'
    else if (p.kind === 'lift') say = p.lv[1] > p.lv[0] ? 'Lift up' : p.lv[1] < p.lv[0] ? 'Lift down' : 'Lift'
    else {
      const prev = merged[i - 1]
      const turn = !prev ? 'Start' : prev.kind !== 'way' ? 'On' : turnWord(heading(prev.pts, true), heading(p.pts, false))
      say = p.street ? `${turn} · ${p.street}` : turn
    }
    return { say, m: Math.round(p.m), pts: thin(p.pts) }
  })
}

/** Keeps a point every 8 m or so: enough to find the rider, small enough to store with the ride. */
function thin(pts: [number, number][]): [number, number][] {
  if (pts.length <= 2) return pts
  const out: [number, number][] = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) if (dist(out[out.length - 1], pts[i]) >= 8) out.push(pts[i])
  out.push(pts[pts.length - 1])
  return out.map(([a, b]) => [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6])
}

/** Distance from p to segment a–b in metres, and how far along a–b the closest point lies (0–1). */
function toSegment(p: [number, number], a: [number, number], b: [number, number]): { d: number; f: number } {
  const kx = Math.cos(((a[0] + b[0]) / 2) * RAD)
  const ax = a[1] * kx, ay = a[0], bx = b[1] * kx, by = b[0], px = p[1] * kx, py = p[0]
  const len2 = (bx - ax) ** 2 + (by - ay) ** 2
  const f = len2 ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / len2)) : 0
  return { d: dist(p, [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]), f }
}

/** Where the rider is on the walk: index of the move they are on, and metres left on it. */
export interface WalkAt {
  i: number
  left: number
  /** Metres from the way (a hint that the rider left it). */
  off: number
}

/** The move the rider is on, from a position. Without one, the first move from its start. */
export function walkAt(ms: Move[], at: LatLon | null): WalkAt | null {
  if (!ms.length) return null
  if (!at) return { i: 0, left: ms[0].m, off: 0 }
  const p: [number, number] = [at.lat, at.lon]
  let best: WalkAt | null = null
  let score = Infinity
  for (let i = 0; i < ms.length; i++) {
    const pts = ms[i].pts
    if (pts.length < 2) continue
    const geo = pts.slice(1).reduce((n, q, j) => n + dist(pts[j], q), 0)
    for (let k = 0; k < pts.length - 1; k++) {
      const s = toSegment(p, pts[k], pts[k + 1])
      // Metres left on this move from the closest point, scaled to the move's own length
      // (the thinned way is a little shorter).
      let left = dist(pts[k], pts[k + 1]) * (1 - s.f)
      for (let j = k + 1; j < pts.length - 1; j++) left += dist(pts[j], pts[j + 1])
      const scaled = geo > 0 ? (left / geo) * ms[i].m : 0
      // Ties go to the later move: at a corner the rider is already on the next one.
      if (s.d < score - 0.5 || (best && Math.abs(s.d - score) <= 0.5 && i > best.i)) {
        best = { i, left: Math.round(scaled), off: Math.round(s.d) }
        score = s.d
      }
    }
  }
  return best ?? { i: 0, left: ms[0].m, off: 0 }
}

/** "120 m": to the next 10 m from 50 m on, to 5 m below. */
export const metres = (m: number) => `${m >= 50 ? Math.round(m / 10) * 10 : Math.max(5, Math.round(m / 5) * 5)} m`

/** Stairs and lifts on a change, in order: "Stairs down · then Lift up". Empty when there are none. */
export function changeHint(ms: Move[]): string {
  const levels = ms.filter(m => m.say.startsWith('Stairs') || m.say.startsWith('Lift')).map(m => m.say)
  return levels.slice(0, 2).join(' · then ')
}
