import type { EvenAppBridge } from '@evenrealities/even_hub_sdk'
import { ALARM_REPEAT, ALERT_OFF, linkOf, phoneAlert, prime, toneNotice, toneSupported, type AlertKind, type AlertSettings, type LinkState, type ToneResult } from './alert'
import { band, bufferLine, wayLine } from './band'
import { clockRate, now, realDelay } from './clock'
import { exitDialog, HI, LO, MENU, MID, show, type GlassView, type Gesture } from './glasses'
import { freshFix, lastFixAge, locationDenied, locationJustFailed, MAX_AGE, requestFix, waitForFix } from './location'
import { boardTime, exitTime, leadWalkMin, noWheelchair, rideLegs, type Departure, type Favorite, type Journey, type LatLon, type Place, type RideLeg, type Stop, type TransitSource, type Trip } from './model'
import {
  activeLeg, brightNotice, completed, countsAsInput, exitAt, expired, ITIN_MAX_ERR, legAlerts, markSeen, MAX_REPLANS, mergeTrip, missed, MISSED_GAP, noteHint, noticesOf, notePosition, pollDelay,
  POS_EVERY, positionLeg, receiptLine, receiptOf, replaceFrom, rideState, skipExit, TIGHT, type Notice, type Phase, type Receipt, type Ride, type RideView,
} from './ride'
import { accessStatus, laterFrom, onWay, walkToChange, walkToStop, type AccessStatus } from './phoneview'
import * as store from './store'
import { columns, fit, hhmm, line, minsUntil, named, currentCity, setCity, shortStop, track, wrap } from './text'
import { distance } from './transitous'
import { changeHint, metres, moves, walkAt, type Move } from './walk'

// App state shared by the glasses and the phone page. Texts, brightness and frames on the
// glasses follow the click mockup: everything low at the left edge, Quick ride first,
// press picks, swipe pages, swipe up from the first entry goes one step back.

export type Screen =
  | { s: 'home'; idx: number }
  | { s: 'busy'; l1: string; l2: string }
  /** A framed notice; press or swipe up goes back to the start screen. */
  | { s: 'err'; l1: string; l2: string }
  | { s: 'noRide'; l1: string; l2: string }
  /** Quick ride without location: pick the stop you are at (F-15). */
  | { s: 'origin'; cands: Stop[]; idx: number }
  | { s: 'deps'; deps: Departure[]; idx: number; origin?: Stop }
  | { s: 'exit'; dep: Departure; trip: Trip; board: number; idx: number; origin?: Stop }
  | { s: 'conn'; fav: Favorite; plan: Planned; idx: number }
  /** `off` = first of the three stops (or steps) shown in the details (swipe pages). `read` = page of the notice `readKey` being read (F-29). */
  | { s: 'ride'; details: boolean; off: number; read?: number; readKey?: string }
  | { s: 'confirmEnd' }

export const WALK_M = 800 // ≈ 10 min walk (F-15)
const WALK_SPEED = 75 // m/min, with detours
const WALK_MAX = 10 * 60_000 // on foot instead of a ride up to this long (F-07)

export const state = {
  source: null as unknown as TransitSource,
  bridge: null as EvenAppBridge | null,
  favorites: [] as Favorite[],
  ride: null as Ride | null,
  view: null as RideView | null,
  screen: { s: 'home', idx: 0 } as Screen,
  glass: { lines: ['My Stop', 'Starting…'], bright: MID, frame: 0 } as GlassView,
  lastStop: null as Stop | null,
  /** Stops within walking distance, nearest first (null = not known yet). */
  nearby: null as (Stop & { distM: number })[] | null,
  /** Receipt of the last ride that reached its destination (hints, inputs, minutes). */
  lastReceipt: null as Receipt | null,
  /** F-28: the phone beeps with "get off next" and "get off now" (off by default). */
  alert: ALERT_OFF as AlertSettings,
  // Web Audio permissions belong to this WebView session only.
  lastTone: undefined as ToneResult | undefined,
  /** F-36: plan walks and changes for a wheelchair, mark rides without room for one. */
  wheelchair: false,
  /** B3: whether the glasses are connected, as the host last said, and since when. */
  glasses: { link: 'unknown', since: 0 } as LinkState,
}

const listeners = new Set<() => void>()
export const subscribe = (fn: () => void) => listeners.add(fn)
const changed = () => listeners.forEach(fn => fn())

/** B3: the host reports the connection to the glasses. `since` backdates it (demo). */
export function onGlassesStatus(connectType: string | undefined, since = Date.now()) {
  const link = linkOf(connectType, state.glasses.link)
  if (link === state.glasses.link) return
  state.glasses = { link, since }
  changed()
}

export async function boot(source: TransitSource, bridge: EvenAppBridge | null) {
  state.source = source
  state.bridge = bridge
  state.favorites = await store.loadFavorites()
  state.lastStop = await store.loadLastStop()
  state.lastReceipt = await store.loadReceipt()
  state.alert = await store.loadAlertSettings()
  if (!toneSupported()) state.lastTone = 'unsupported'
  state.wheelchair = await store.loadWheelchair()
  setCity(state.lastStop?.city ?? state.favorites[0]?.dest.city)
  const ride = await store.loadRide()
  // R-11: resume a stored ride without asking, unless it is long over.
  if (ride && !expired(ride, now())) {
    state.ride = ride
    state.screen = { s: 'ride', details: false, off: 0 }
    schedulePoll(0)
  } else if (ride) await store.saveRide(null)
  void locate()
  setInterval(tick, 1000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    // R-13: back in the foreground → fresh data and location.
    void locate()
    if (state.ride) schedulePoll(0)
    tick()
  })
  tick()
}

/**
 * F-16: location starts with the app; with a fix, the stops nearby for the start screen.
 * This sends the rounded position to the source, which R-41 and the permission text name.
 */
async function locate() {
  const fix = await requestFix(state.bridge)
  if (fix && !state.ride) await loadNearby(fix)
  tick()
}

let nearbyAt: (LatLon & { t: number }) | null = null

/** Stops within walking distance of `at`, nearest first. */
const stopsNear = async (at: LatLon) => (await state.source.nearbyStops(at)).filter(s => s.distM <= WALK_M).sort((a, b) => a.distM - b.distM)

// F-08: a start picked on the phone (stop or address) stands in for the location, for quick
// rides and favorites alike. It is for the next ride only: a ride that begins clears it, it
// is never stored, and after an hour it lapses so that an old choice cannot plan a ride
// from the wrong place while the phone is locked.
const ALT_MAX = 60 * 60_000
let alt: (Place & { t: number }) | null = null

export function altStart(): Place | null {
  if (alt && Date.now() - alt.t > ALT_MAX) alt = null
  return alt
}

export function setAltStart(p: Place | null) {
  alt = p && { ...p, t: Date.now() }
  if (p) setCity(p.city)
  if (!state.ride && (state.screen.s === 'origin' || state.screen.s === 'err')) state.screen = { s: 'home', idx: 0 }
  tick()
}

async function loadNearby(fix: LatLon) {
  // D-13: no new lookup while the last one is young and the rider has hardly moved.
  if (state.nearby && nearbyAt && Date.now() - nearbyAt.t < MAX_AGE && distance(nearbyAt, fix) < 100) return
  try {
    state.nearby = await stopsNear(fix)
    nearbyAt = { lat: fix.lat, lon: fix.lon, t: Date.now() }
    setCity(state.nearby[0]?.city)
  } catch (err) {
    console.warn('nearby stops', err)
  }
}

// ───────── glasses rendering ─────────

// D-08: over the last two stops of a leg the position is checked against the exit stop, on
// the device. The departure and arrival times still bound the alarm (see ride.ts).
let posAskedAt = 0

// F-35: on the walk to the first stop the position is checked every 10 s too, to show the
// next step. It stays in memory only: neither stored nor sent.
let walkPos: (LatLon & { t: number }) | null = null
const WALK_FIX_MAX = 30_000

/** The walk to the first stop, while it is still ahead (moves to show). */
const walkAhead = (r: Ride, t: number): Move[] | null => (r.walks?.[0]?.length && t < boardTime(r.legs[0]) ? r.walks[0] : null)

/** D2: on the way to the first stop, with or without steps: the phone weighs walk against departure. */
const toFirstStop = (r: Ride, t: number) => t < boardTime(r.legs[0]) && (!!r.walkMin || !!r.walks?.[0]?.length)

function checkPosition(r: Ride, t: number) {
  const walking = toFirstStop(r, t)
  if (t - posAskedAt < POS_EVERY || (positionLeg(r, t) < 0 && !walking) || locationJustFailed()) return
  posAskedAt = t
  void requestFix(state.bridge, true).then(fix => {
    // A position measured a while ago says nothing about where the vehicle is now.
    if (!fix || state.ride !== r || lastFixAge() > 15_000) return
    if (walking) walkPos = { lat: fix.lat, lon: fix.lon, t: Date.now() }
    if (notePosition(r, now(), fix)) void store.saveRide(r)
    tick()
  })
}

const walkFix = (): LatLon | null => (walkPos && Date.now() - walkPos.t <= WALK_FIX_MAX ? walkPos : null)

/**
 * D2: minutes of walking left in the phase on the way to a stop (0 elsewhere). On the walk to
 * the first stop from the position checked every 10 s (F-35), which stays on the phone; to a
 * change from the plan, as no position is asked for there.
 */
export function walkMinutesLeft(r: Ride, p: Phase, t: number): number {
  if (p.k === 'access' && p.leg === 0) {
    const ms = r.walks?.[0] ?? null
    const fix = walkFix()
    const board = r.legs[0].trip.calls[r.legs[0].boardIdx].stop
    return walkToStop({
      moves: ms, at: ms && fix ? walkAt(ms, fix) : null, distM: fix ? distance(fix, board) : null,
      startDistM: r.startM, plannedMin: r.walkMin ?? 0, startedAt: r.startedAt, boardAt: boardTime(r.legs[0]), now: t,
    })
  }
  if (p.k === 'transfer') {
    return walkToChange({ moves: r.walks?.[p.leg], plannedMin: r.walkMins?.[p.leg], since: exitAt(r, p.leg - 1), now: t })
  }
  return 0
}

// F-28: second alert channel on the phone, for a rider who is not looking (see alert.ts).
let buzzedAt = 0

function alertOnPhone(kind: AlertKind) {
  if (!state.alert.tone) return
  buzzedAt = Date.now()
  void soundTone(kind, state.alert)
}

export async function soundTone(kind: AlertKind, settings: AlertSettings) {
  const result = await phoneAlert(kind, settings)
  state.lastTone = result
  changed()
  return result
}

/** Run synchronously from the phone tap so Web Audio receives the gesture. */
export async function allowTone() {
  state.lastTone = await prime()
  changed()
}

export async function setAlert(patch: Partial<AlertSettings>) {
  state.alert = { ...state.alert, ...patch }
  if (patch.tone) void allowTone()
  await store.saveAlertSettings(state.alert)
  tick()
}

/** F-36: applies to rides planned from now on. */
export async function setWheelchair(on: boolean) {
  state.wheelchair = on
  await store.saveWheelchair(on)
  tick()
}

/** Key of the hint on the display at the last tick (undefined = not known, after a restart). */
let shownHint: string | null | undefined

/** F-29: the notices of the current phase, and the one bright on the display (null = none). */
let notices: Notice[] = []
let shownNotice: Notice | null = null

export const currentNotices = () => notices

function tick() {
  const t = now()
  if (state.ride) {
    checkPosition(state.ride, t)
    const before = state.view?.phase.k
    state.view = rideState(state.ride, t)
    // Under the dev server each phase is logged once, so a scripted simulator run can wait for it.
    if (import.meta.env.DEV && state.view.phase.k !== before) console.info(`My Stop: phase ${state.view.phase.k}`)
    if (state.view.phase.k === 'ended') {
      console.info('My Stop: ride over (F-30)')
      void endRide()
      return
    }
    // F-29: a notice is bright from the moment it is first on the display, for a minute.
    const v = state.view
    notices = noticesOf(state.ride, v, t)
    shownNotice = v.cancelled ? null : brightNotice(state.ride, notices, t)
    if (shownNotice && markSeen(state.ride, shownNotice, t)) void store.saveRide(state.ride)
    // A-03: log the hint the display changes to; kept with the ride (R-10).
    const n = noteHint(state.ride, state.view, t, shownHint, shownNotice)
    shownHint = n.key
    if (n.added) void store.saveRide(state.ride)
    // F-28: the same two hints on the phone, and "get off now" again every 8 s until it is over.
    const k = state.view.phase.k
    if (n.added && (k === 'warn' || k === 'alarm')) alertOnPhone(k)
    else if (k === 'alarm' && Date.now() - buzzedAt >= ALARM_REPEAT) alertOnPhone('alarm')
  } else {
    state.view = null
    notices = []
    shownNotice = null
  }
  state.glass = render(t)
  show(state.glass)
  changed()
}

export const walkMin = (m?: number) => Math.max(1, Math.round((m ?? 0) / WALK_SPEED))
const stops = (n: number) => `${n} stop${n === 1 ? '' : 's'}`
const view = (lines: (string | undefined | false)[], bright = MID, frame = 0): GlassView => ({ lines: lines.filter((x): x is string => !!x), bright, frame })

/** F-19: favorites whose destination is within 300 m go last. */
export function isNear(f: Favorite): boolean {
  const fix = freshFix()
  return !!fix && distance(fix, f.dest) < 300
}
export const homeFavs = () => [...state.favorites.filter(f => !isNear(f)), ...state.favorites.filter(isNear)]

/** Stops to start from without location: last used stop and the favorites' fixed starts. */
export function originCandidates(): Stop[] {
  const seen = new Set<string>()
  return [state.lastStop, ...state.favorites.map(f => f.start)].filter((s): s is Stop => !!s && !seen.has(s.id) && !!seen.add(s.id))
}

function render(t: number): GlassView {
  const sc = state.screen
  const n = state.favorites.length + 1
  switch (sc.s) {
    case 'home': {
      const favs = homeFavs()
      const i = Math.min(sc.idx, favs.length)
      if (i === 0) {
        const of = `1 of ${n}`
        const from = altStart()
        if (from) return view([named('Quick ride · ', shortStop(from.name)), `${favs.length ? `${of} · ` : ''}chosen start`])
        if (!locationDenied()) {
          const near = state.nearby?.[0]
          return view([named('Quick ride', near ? ` · ${shortStop(near.name)}` : ''), favs.length ? `${of} · swipe for favorites` : 'Press · favorites on phone'])
        }
        if (originCandidates().length) return view(['Quick ride · pick a stop', `${favs.length ? `${of} · ` : ''}no location`])
        return view(['Quick ride · no location', 'Set a start on the phone'])
      }
      const f = favs[i - 1]
      return view([named(`${f.name} · `, shortStop(f.dest.name)), isNear(f) ? 'Near you · listed last' : `${i + 1} of ${n} · swipe for more`])
    }
    case 'busy':
      return view([fit(sc.l1), fit(sc.l2)])
    case 'err':
      return view([fit(sc.l1), fit(sc.l2)], HI, 1)
    case 'noRide':
      return view([fit(sc.l1), fit(sc.l2)], HI)
    case 'origin': {
      const c = sc.cands[sc.idx]
      return view([named('From ', shortStop(c.name), '?'), `${sc.idx + 1} of ${sc.cands.length} · no location`], HI)
    }
    case 'deps': {
      const d = sc.deps[sc.idx]
      // F-36: with the wheelchair setting a trip without room for one says so instead of the stop.
      const last = state.wheelchair && d.wheelchair === false ? 'no wheelchair' : shortStop(d.stop.name)
      return view([named(`${d.line} → `, shortStop(d.headsign)), line(hhmm(d.dep), track(d.track, d.mode), last)], HI)
    }
    case 'exit': {
      const c = sc.trip.calls[sc.idx]
      const k = sc.idx - sc.board
      const total = sc.trip.calls.length - 1 - sc.board
      return view([named('Get off at ', shortStop(c.stop.name)), `${stops(k)} · ${hhmm(c.arr ?? c.dep ?? 0)} · ${k} of ${total}`], HI)
    }
    case 'conn': {
      const j = sc.plan.journeys[sc.idx]
      const first = rideLegs(j)[0]
      const board = first.trip.calls[first.boardIdx]
      const walk = leadWalkMin(j)
      const via = sc.plan.via === 'chosen' ? (walk ? `${walk} min walk` : 'chosen start') : sc.plan.via === 'location' ? (walk ? `${walk} min walk` : 'you are there') : sc.plan.via === 'fixed' ? 'fixed start' : 'last start'
      return view([line(first.trip.line, hhmm(boardTime(first)), track(board.track, first.trip.mode)), named('From ', shortStop(board.stop.name), ` · ${via}`)], HI)
    }
    case 'confirmEnd':
      return view(['End ride?', 'Press: yes · Swipe: no'], HI, 1)
    case 'ride':
      return renderRide(t, sc)
  }
}

/** D-07: what the second line says when the times cannot be trusted. */
/** First stop of the details page: pages of three, the last one always full. */
const detailsOff = (off: number, n: number) => Math.max(0, Math.min(off, n - 3))

type RideScreen = Extract<Screen, { s: 'ride' }>

/** D2 on the glasses: the same buffer as the phone panel, null where the phone shows none. */
function bufferOf(r: Ride, v: RideView, t: number): AccessStatus | null {
  const p = v.phase
  return onWay(r, p) && !v.cancelled ? accessStatus(r, p, t, walkMinutesLeft(r, p, t), replanning) : null
}

/** Behind the plan the band turns bright with a frame; tight is brighter than calm. */
const bufferBright = (s: AccessStatus | null, calm: number): [number, number] =>
  s?.state === 'late' ? [HI, 1] : s?.state === 'tight' ? [Math.max(calm, MID), 0] : [calm, 0]

function renderRide(t: number, sc: RideScreen): GlassView {
  const v = state.view
  const r = state.ride
  if (!v || !r) return view(['My Stop'], LO)
  const p = v.phase
  // U-07: "~" for times that are old or come from the timetable alone.
  const tilde = v.stale || v.timetable ? '~ ' : ''
  // F-29: an alert being read, then a bright notice, come before the usual view of the phase.
  if (sc.read !== undefined) {
    const n = notices.find(x => x.key === sc.readKey)
    if (n) return readView(n, sc.read)
    sc.read = undefined
  }
  if (shownNotice) {
    const nv = noticeView(r, shownNotice, p, t)
    if (nv) return nv
  }
  // The first alert that matters stays quiet in the view once it is no longer bright.
  const quiet = v.cancelled || !('leg' in p) ? '' : legAlerts(r, p.leg, t)[0]?.head ?? ''
  // D2: clock and buffer on the way to a stop; with time to spare a quiet notice keeps its place.
  const buffer = bufferOf(r, v, t)
  const third = wayLine(buffer, quiet, t)
  switch (p.k) {
    case 'access': {
      const leg = r.legs[p.leg]
      if (v.cancelled) return view([line(p.line, hhmm(p.time), 'cancelled'), fit('Check the departures yourself')], HI, 1)
      const walk = walkView(r, p, t, sc, buffer)
      if (walk) return walk
      return view([named(`${tilde}From `, shortStop(p.stop), ` · ${hhmm(p.time)}`), line(p.line, track(p.track, leg.trip.mode)), third], ...bufferBright(buffer, LO))
    }
    case 'ride':
    case 'early':
    case 'warn':
    case 'alarm': {
      if (sc.details && 'next' in p && p.next.length) {
        const off = detailsOff(sc.off, p.next.length)
        return view(p.next.slice(off, off + 3).map(c => columns(tilde + shortStop(c.stop.name), hhmm(c.arr ?? c.dep ?? 0))), MID)
      }
      const b = band(r, v, t, { notice: quiet, tone: toneNotice(state.alert, state.lastTone) === 'ok', rate: clockRate() })
      return view(b.lines, { lo: LO, mid: MID, hi: HI }[b.bright], b.frame)
    }
    case 'transfer': {
      const leg = r.legs[p.leg]
      if (v.cancelled) return view([line(p.line, hhmm(p.time), 'cancelled'), fit('Check the departures yourself')], HI, 1)
      if (!p.bright) return view([named('From ', shortStop(p.stop), ` · ${hhmm(p.time)}`), line(p.line, track(p.track, leg.trip.mode)), third], ...bufferBright(buffer, LO))
      // F-26: a replacement for a missed connection says so, and where it leaves if that is elsewhere.
      const l2 = p.alt
        ? p.stop !== p.from ? named('Missed · next from ', shortStop(p.stop)) : named('Missed · next to ', shortStop(p.headsign))
        : p.tight ? 'Tight connection' : named('To ', shortStop(p.headsign))
      // F-35: stairs and lifts on the way to the platform come first.
      const hint = changeHint(r.walks?.[p.leg] ?? [])
      const head = line(p.line, track(p.track, leg.trip.mode), `${minsUntil(p.time, t)} min`)
      // Three lines at most: with the buffer below, the stairs hint takes the place of "To …" and
      // "Tight connection" (the buffer says that), but not of where a replacement leaves from.
      if (buffer) return view([head, hint && !p.alt ? fit(hint) : l2, bufferLine(buffer, t)], HI, 1)
      return view([hint && fit(hint), head, l2], HI, 1)
    }
    case 'missed':
      return view(['Connection missed', replanning ? 'Looking for the next one…' : 'Check on the phone'], HI, 1)
    case 'arrived': {
      const last = r.legs[r.legs.length - 1]
      // The receipt: what this ride asked of the rider (A-01, A-03).
      return view([named('Arrived · ', shortStop(last.trip.calls[last.exitIdx].stop.name), ` · ${hhmm(exitAt(r, r.legs.length - 1))}`), fit(receiptLine(receiptOf(r)))])
    }
    case 'ended':
      return view(['My Stop'], LO)
  }
}

/** F-29: a bright notice: platform change, alert or skipped stop. Null where the phase has its own view. */
function noticeView(r: Ride, n: Notice, p: Phase, t: number): GlassView | null {
  const leg = r.legs[n.leg]
  switch (n.k) {
    case 'skipped': {
      const exit = leg.trip.calls[leg.exitIdx].stop.name
      return view([named('', shortStop(n.what), ' is skipped'), named('Get off at ', shortStop(exit), ` · ${hhmm(exitAt(r, n.leg))}`)], HI, 1)
    }
    case 'track': {
      const tc = n.track!
      const m = leg.trip.mode
      if (p.k === 'transfer') return view([line(p.line, `${track(tc.now, m)} now`, `${minsUntil(p.time, t)} min`), named(`Was ${track(tc.was, m)} · to `, shortStop(p.headsign))], HI, 1)
      if (p.k === 'access') return view([named('From ', shortStop(p.stop), ` · ${hhmm(p.time)}`), line(p.line, track(tc.now, m), `was ${track(tc.was, m)}`)], HI, 1)
      return null
    }
    case 'alert':
      return view([`Notice · ${leg.trip.line}`, fit(n.what), n.alert?.text ? 'Press: read · swipe: hide' : 'Swipe: hide'], HI, 1)
  }
}

/** F-29: an alert on the glasses, two lines a page; swipe pages, press closes. */
function readView(n: Notice, page: number): GlassView {
  const lines = wrap(n.alert?.text ?? n.what)
  const pages = Math.max(1, Math.ceil(lines.length / 2))
  const pg = Math.max(0, Math.min(page, pages - 1))
  return view([...lines.slice(pg * 2, pg * 2 + 2), pages > 1 ? `${pg + 1} of ${pages} · press closes` : 'Press closes'], MID)
}

/**
 * F-35: on the walk to the first stop, the next step and the metres to it; press lists the
 * steps. Null once the rider is at the stop (or far off the way), so the usual view comes.
 */
function walkView(r: Ride, p: Extract<Phase, { k: 'access' }>, t: number, sc: RideScreen, buffer: AccessStatus | null): GlassView | null {
  const ms = p.leg === 0 ? walkAhead(r, t) : null
  if (!ms) return null
  const at = walkAt(ms, walkFix())
  if (!at || at.off > 150 || (at.i === ms.length - 1 && at.left < 20)) return null
  const stop = named('Stop · ', shortStop(p.stop))
  if (sc.details) {
    const rows = [...ms.slice(at.i + 1).map(m => columns(m.say, metres(m.m))), columns(`Stop · ${shortStop(p.stop)}`, hhmm(p.time))]
    const off = detailsOff(sc.off, rows.length)
    return view(rows.slice(off, off + 3), MID)
  }
  const next = ms[at.i + 1]
  return view([next ? fit(next.say) : stop, line(metres(at.left), `${p.line} at ${hhmm(p.time)}`), buffer ? bufferLine(buffer, t) : undefined], ...bufferBright(buffer, MID))
}

/** The steps the details list pages through right now (F-35), or null when it lists stops. */
function walkRows(r: Ride, t: number): number | null {
  const ms = walkAhead(r, t)
  const at = ms && walkAt(ms, walkFix())
  return ms && at ? ms.length - at.i : null
}

// ───────── gestures ─────────

export function onMenu(id: number) {
  if (id === MENU.endRide && state.ride) state.screen = { s: 'confirmEnd' }
  if (id === MENU.home && !state.ride) state.screen = { s: 'home', idx: 0 }
  tick()
}

export function onGesture(g: Gesture) {
  const sc = state.screen
  const step = g === 'down' ? 1 : g === 'up' ? -1 : 0
  switch (sc.s) {
    case 'home': {
      const n = homeFavs().length
      if (step) sc.idx = Math.max(0, Math.min(n, sc.idx + step))
      else if (g === 'tap') void choose(Math.min(sc.idx, n))
      break
    }
    case 'busy':
      if (g === 'up') goHome()
      break
    case 'err':
    case 'noRide':
      if (g === 'tap' || g === 'up') goHome()
      break
    case 'origin':
      if (g === 'tap') void quickRide(sc.cands[sc.idx])
      else if (step < 0 && sc.idx === 0) goHome()
      else if (step) sc.idx = Math.min(sc.cands.length - 1, sc.idx + step)
      break
    case 'deps':
      if (g === 'tap') void pickDeparture(sc.deps[sc.idx], sc.origin)
      else if (step < 0 && sc.idx === 0) sc.origin ? pickOrigin() : goHome()
      else if (step) sc.idx = Math.min(sc.deps.length - 1, sc.idx + step)
      break
    case 'exit':
      if (g === 'tap') void startTripRide(sc.trip, sc.board, sc.idx, sc.dep.walkM)
      else if (step < 0 && sc.idx === sc.board + 1) void quickRide(sc.origin)
      else if (step) sc.idx = Math.max(sc.board + 1, Math.min(sc.trip.calls.length - 1, sc.idx + step))
      break
    case 'conn':
      if (g === 'tap') void startJourney(sc.plan.journeys[sc.idx], sc.fav.name, sc.fav.early)
      else if (step < 0 && sc.idx === 0) goHome()
      else if (step) sc.idx = Math.min(sc.plan.journeys.length - 1, sc.idx + step)
      break
    case 'confirmEnd':
      if (g === 'tap') void endRide()
      else state.screen = { s: 'ride', details: false, off: 0 }
      break
    case 'ride': {
      const p = state.view?.phase
      const r = state.ride
      // A-01: every press or swipe before arrival counts for the receipt (saved with the next update).
      if (r && p && countsAsInput(p, g)) r.inputs = (r.inputs ?? 0) + 1
      if (g === 'long') state.screen = { s: 'confirmEnd' }
      else if (sc.read !== undefined) {
        // F-29: reading an alert: swipe pages (the view keeps the page in range), press closes.
        if (g === 'tap') sc.read = undefined
        else if (step) sc.read = Math.max(0, sc.read + step)
      } else if (shownNotice && r) {
        // F-29: press reads an alert; a swipe, or a press on any other notice, hides it.
        if (g === 'tap' && shownNotice.k === 'alert' && shownNotice.alert?.text) {
          sc.read = 0
          sc.readKey = shownNotice.key
        } else {
          r.hidden = [...(r.hidden ?? []), shownNotice.key]
          shownNotice = null
          void store.saveRide(r)
        }
      } else if (p?.k === 'alarm' && g === 'tap') void confirmAlarm(p.leg)
      else if (p?.k === 'arrived' && g === 'tap') void endRide()
      else if ((p?.k === 'ride' || p?.k === 'early' || (p?.k === 'access' && r && walkRows(r, now()) !== null)) && g === 'tap') {
        sc.details = !sc.details
        sc.off = 0
      } else if (sc.details && step && p) {
        // Details page by three; the clamp keeps the offset valid while stops (or steps) pass.
        const n = p.k === 'ride' || p.k === 'early' ? p.next.length : r ? (walkRows(r, now()) ?? 0) : 0
        if (n) sc.off = Math.max(0, detailsOff(sc.off, n) + step * 3)
      }
      break
    }
  }
  tick() // U-06: visible feedback right away
}

function goHome() {
  state.screen = { s: 'home', idx: 0 }
}

function choose(i: number) {
  if (i === 0) return startQuick()
  return favoriteRide(homeFavs()[i - 1])
}

/** Shows "working…" and returns that screen: a result counts only while it is still up. */
const busy = (l1: string, l2: string): Screen => {
  const b: Screen = { s: 'busy', l1, l2 }
  state.screen = b
  tick()
  return b
}
const err = (l1: string, l2: string) => {
  state.screen = { s: 'err', l1, l2 }
  tick()
}

// ───────── quick ride (F-15) ─────────

/**
 * Glasses: with location the departures nearby. A fix that failed earlier is asked for again
 * (it may have been a timeout indoors); only without one comes the choice of the stop you are at.
 */
function startQuick(): void | Promise<void> {
  return !altStart() && locationJustFailed() ? pickOrigin() : quickRide()
}

function pickOrigin() {
  const cands = originCandidates()
  if (!cands.length) return err('Quick ride · no location', 'Set a start on the phone')
  state.screen = { s: 'origin', cands, idx: 0 }
  tick()
}

/**
 * Departures from all stops in walking distance (or from `origin`): each line and direction
 * once, at the nearest stop where it calls, soonest first. A start chosen on the phone (F-08)
 * stands in for the location: a stop is the origin, an address gives the stops around it.
 */
export async function nearbyDepartures(origin?: Stop): Promise<Departure[] | 'nolocation'> {
  let from: (Stop & { distM?: number })[]
  const chosen = origin ? null : altStart()
  if (origin) from = [origin]
  else if (chosen?.kind === 'stop' && chosen.id) from = [{ id: chosen.id, name: chosen.name, lat: chosen.lat, lon: chosen.lon, city: chosen.city }]
  else if (chosen) from = (await stopsNear(chosen)).slice(0, 5)
  else {
    const fix = await waitForFix(state.bridge, 5000)
    if (!fix) return 'nolocation'
    await loadNearby(fix)
    from = (state.nearby ?? []).slice(0, 5)
  }
  setCity(from[0]?.city)
  const names = new Set(from.map(s => s.name))
  const t = now()
  // Each stop is asked from the moment the rider can be there (walk × 0.8).
  const reach = (s: { distM?: number }) => t + ((s.distM ?? 0) / WALK_SPEED) * 60_000 * 0.8
  const lists = await Promise.all(from.map(s => state.source.departures(s.id, 10, s.distM ? reach(s) : undefined).catch(() => null)))
  // No answer from any stop is "no connection", not "no departures".
  if (from.length && lists.every(l => l === null)) throw new Error('departures unavailable')
  const lineStop = new Map<string, number>()
  const out = new Map<string, Departure>()
  lists.forEach((deps, k) => {
    for (const d of deps ?? []) {
      // Riding to a stop you could walk to makes no sense.
      if (names.has(d.headsign) || names.has(d.headsign.replace(/^\S+ /, ''))) continue
      const key = `${d.line}|${d.headsign}`
      if (!lineStop.has(key)) lineStop.set(key, k) // the nearest stop of this line wins
      if (lineStop.get(key) !== k || out.has(key)) continue
      if (d.dep < reach(from[k])) continue // gone before you get there
      out.set(key, { ...d, walkM: from[k].distM })
    }
  })
  // F-36: with the wheelchair setting, trips without room for one go last.
  const noRoom = (d: Departure) => (state.wheelchair && d.wheelchair === false ? 1 : 0)
  return [...out.values()].sort((a, b) => noRoom(a) - noRoom(b) || a.dep - b.dep)
}

async function quickRide(origin?: Stop): Promise<void> {
  const at = origin ?? altStart()
  const b = busy('Searching…', at ? named('Departures from ', shortStop(at.name)) : 'Departures nearby')
  try {
    const deps = await nearbyDepartures(origin)
    if (state.screen !== b) return
    if (deps === 'nolocation') return pickOrigin()
    if (!deps.length) return err('No departures nearby', 'Press to go back')
    state.screen = { s: 'deps', deps: deps.slice(0, 3), idx: 0, origin }
  } catch (e) {
    console.warn(e)
    if (state.screen === b) err('No connection', 'Press to go back')
  }
  tick()
}

/** Loads the trip of a departure and finds where the rider boards. */
export async function loadDepartureTrip(d: Departure): Promise<{ trip: Trip; board: number }> {
  const trip = await state.source.getTrip(d.tripId)
  let board = trip.calls.findIndex(c => c.stop.id === d.stop.id || c.stop.name === d.stop.name)
  if (board < 0) board = 0
  return { trip, board }
}

async function pickDeparture(d: Departure, origin?: Stop) {
  const b = busy('Loading stops…', named(`${d.line} → `, shortStop(d.headsign)))
  try {
    const { trip, board } = await loadDepartureTrip(d)
    if (state.screen !== b) return
    if (board >= trip.calls.length - 1) return err('Last stop', 'This trip ends here')
    state.screen = { s: 'exit', dep: d, trip, board, idx: board + 1, origin }
  } catch (e) {
    console.warn(e)
    if (state.screen === b) err('No connection', 'Press to go back')
  }
  tick()
}

// ───────── favorites and "Where to?" (F-07, F-11, F-14, F-17) ─────────

export type Via = 'location' | 'fixed' | 'last' | 'chosen'

export interface Planned {
  journeys: Journey[]
  via: Via
}

export type PlanResult = ({ k: 'ok' } & Planned) | { k: 'walk'; min: number; via: Via } | { k: 'none'; via: Via } | { k: 'nolocation' }

/** The start to plan from: the one chosen on the phone (F-08), else a fresh location, else the fixed start stop, else the last used stop. */
async function planStart(fixedStart?: Stop): Promise<{ from: LatLon | Stop; via: Via; chosen: Place | null } | null> {
  const chosen = altStart()
  const fix = chosen ? null : await waitForFix(state.bridge, 5000)
  const from: LatLon | Stop | null = chosen ?? fix ?? fixedStart ?? state.lastStop
  if (!from) return null
  return { from, via: chosen ? 'chosen' : fix ? 'location' : fixedStart ? 'fixed' : 'last', chosen }
}

/** Connections with a ride and at most two changes; F-36: with the wheelchair setting, those with a ride without room for one go last. */
function withRides(all: Journey[]): Journey[] {
  const out = all.filter(j => rideLegs(j).length > 0 && j.transfers <= 2)
  return state.wheelchair ? [...out.filter(j => !noWheelchair(j)), ...out.filter(noWheelchair)] : out
}

export async function plan(dest: Place, fixedStart?: Stop): Promise<PlanResult> {
  const start = await planStart(fixedStart)
  if (!start) return { k: 'nolocation' }
  const { from, via, chosen } = start
  const all = await state.source.planJourney(from, dest, now(), { wheelchair: state.wheelchair })
  const withRide = withRides(all)
  // F-07: "you can walk there" when there is no connection, or the destination is within
  // walking distance (F-15: about 10 min) and no connection gets there sooner.
  const onFoot = all.find(j => rideLegs(j).length === 0)
  const walkMs = onFoot ? onFoot.end - onFoot.start : 0
  const soonest = Math.min(...withRide.map(j => j.end))
  if (onFoot && (!withRide.length || (walkMs <= WALK_MAX && now() + walkMs <= soonest))) {
    return { k: 'walk', min: Math.max(1, Math.round(walkMs / 60_000)), via }
  }
  if (withRide.length) {
    setCity(chosen?.city ?? fixedStart?.city ?? dest.city)
    return { k: 'ok', journeys: withRide.slice(0, 3), via }
  }
  return { k: 'none', via }
}

/** How many connections the phone lists at most (D1: three, then "Later" twice). */
export const MAX_JOURNEYS = 9

/**
 * D1 "Later connections": one more request, from a minute after the departure of the last
 * connection known, from the same kind of start. Only connections not listed yet come back.
 * Nothing is fetched ahead in the background: one request per tap.
 */
export async function planLater(dest: Place, known: Journey[], fixedStart?: Stop): Promise<Journey[]> {
  const start = await planStart(fixedStart)
  if (!start || !known.length) return []
  const after = laterFrom(known, now())
  const all = withRides(await state.source.planJourney(start.from, dest, after, { wheelchair: state.wheelchair }))
  const key = (j: Journey) => j.id ?? rideLegs(j).map(l => `${l.trip.tripId}@${boardTime(l)}`).join('|')
  const seen = new Set(known.map(key))
  return all.filter(j => j.start > after - 60_000 && !seen.has(key(j))).slice(0, 3)
}

/** F-35: per ride leg, the walk before it step by step (null without one). */
export function walksOf(j: Journey): (Move[] | null)[] {
  return rideLegs(j).map(l => {
    const w = j.legs[j.legs.indexOf(l) - 1]
    const ms = w?.kind === 'walk' ? moves(w.steps) : []
    return ms.length ? ms : null
  })
}

/** D2: per ride leg, the planned minutes of the walk before it (null without one). */
export function walkMinsOf(j: Journey): (number | null)[] {
  return rideLegs(j).map(l => {
    const w = j.legs[j.legs.indexOf(l) - 1]
    return w?.kind === 'walk' ? Math.max(1, Math.round((w.end - w.start) / 60_000)) : null
  })
}

/** The first `k` entries of a per-leg list, as long as `k` even where the list is shorter or missing. */
const firstLegs = <T>(xs: T[] | undefined, k: number): (T | null)[] => Array.from({ length: k }, (_, i) => xs?.[i] ?? null)

async function favoriteRide(fav: Favorite) {
  const b = busy('Finding connection…', named('to ', shortStop(fav.dest.name)))
  try {
    const r = await plan(fav.dest, fav.start)
    if (state.screen !== b) return
    if (r.k === 'nolocation') return err('Location missing', 'Pick a start on the phone')
    if (r.k === 'none') return err('No connection found', 'Check on the phone')
    if (r.k === 'walk') {
      state.screen = { s: 'noRide', l1: 'No ride needed', l2: named('', shortStop(fav.dest.name), ` · ${r.min} min walk`) }
      return tick()
    }
    state.screen = { s: 'conn', fav, plan: r, idx: 0 }
  } catch (e) {
    console.warn(e)
    if (state.screen === b) err('No connection', 'Press to go back')
  }
  tick()
}

// ───────── running a ride ─────────

async function begin(legs: RideLeg[], title: string | undefined, opts: { early?: boolean; walkMin?: number; walks?: (Move[] | null)[]; walkMins?: (number | null)[]; itin?: string } = {}) {
  const t = now()
  const last = legs[legs.length - 1]
  const dest = title ?? last.trip.calls[last.exitIdx].stop.name
  errors = 0
  shownHint = null
  walkPos = null
  const chosen = altStart()
  const startM = chosen ? Math.round(distance(chosen, legs[0].trip.calls[legs[0].boardIdx].stop)) : undefined
  alt = null // F-08: the chosen start was for this ride
  state.ride = {
    legs, dest, startedAt: t, fetchedAt: legs.map(() => t), confirmed: [], early: opts.early, walkMin: opts.walkMin,
    walks: opts.walks?.some(Boolean) ? opts.walks : undefined,
    walkMins: opts.walkMins?.some(x => x !== null) ? opts.walkMins : undefined,
    itin: opts.itin ? { id: opts.itin, from: 0 } : undefined,
    startM,
    wheelchair: state.wheelchair || undefined,
  }
  state.screen = { s: 'ride', details: false, off: 0 }
  const board = { ...legs[0].trip.calls[legs[0].boardIdx].stop, city: currentCity() }
  state.lastStop = board
  await Promise.all([store.saveRide(state.ride), store.saveLastStop(board)])
  schedulePoll(15_000)
  tick()
}

export function startJourney(j: Journey, title?: string, early?: boolean) {
  return begin(rideLegs(j), title, { early, walkMin: leadWalkMin(j), walks: walksOf(j), walkMins: walkMinsOf(j), itin: j.id })
}

export function startTripRide(trip: Trip, board: number, exit: number, walkM?: number) {
  return begin([{ kind: 'ride', trip, boardIdx: board, exitIdx: exit }], undefined, { walkMin: walkM ? walkMin(walkM) : 0 })
}

async function confirmAlarm(leg: number) {
  if (!state.ride || state.ride.confirmed.includes(leg)) return
  state.ride.confirmed.push(leg)
  await store.saveRide(state.ride)
}

let undoRide: Ride | null = null

export async function endRide() {
  const r = state.ride
  undoRide = r
  // Only a ride that got there leaves a receipt; one ended on the way does not.
  const receipt = r && completed(r, now()) ? receiptOf(r) : null
  if (receipt) state.lastReceipt = receipt
  state.ride = null
  state.view = null
  window.clearTimeout(pollTimer)
  errors = 0
  state.screen = { s: 'home', idx: 0 }
  await Promise.all([store.saveRide(null), receipt && store.saveReceipt(receipt)])
  tick()
}

/** Phone toast "Undo" after ending a ride by mistake. */
export async function restoreRide() {
  if (!undoRide || state.ride) return
  state.ride = undoRide
  undoRide = null
  shownHint = undefined
  state.screen = { s: 'ride', details: false, off: 0 }
  await store.saveRide(state.ride)
  schedulePoll(0)
  tick()
}

// Realtime polling (D-05, D-13): only getTrip, only for the leg that matters now.

let pollTimer = 0
let errors = 0

function schedulePoll(ms: number) {
  window.clearTimeout(pollTimer)
  pollTimer = window.setTimeout(poll, ms)
}

let polling = false

async function poll() {
  const r = state.ride
  // One poll at a time: a wake-up while one is on its way waits for that one's schedule.
  if (!r || polling) return
  polling = true
  try {
    const v = rideState(r, now())
    const i = activeLeg(v, r)
    try {
      // F-34: the whole connection at once where the source can; else trip by trip.
      if (!(await refreshRoute(r, i))) {
        await refreshLeg(r, i)
        // F-26: once the change gets tight, the connecting vehicle is watched too, so its own
        // delay does not count as a missed connection.
        const nxt = r.legs[i + 1]
        if (state.ride === r && nxt && boardTime(nxt) - exitTime(r.legs[i]) < TIGHT) await refreshLeg(r, i + 1)
      }
      if (state.ride !== r) return
      // F-29: the vehicle skips the rider's stop: get off one stop earlier.
      if (skipExit(r)) console.info('My Stop: exit stop skipped, getting off before it (F-29)')
      errors = 0
      await store.saveRide(r) // R-10
    } catch (e) {
      errors++
      console.warn('trip update failed', e)
    }
    if (state.ride !== r) return
    const gone = [i, i + 1].find(k => missed(r, k))
    if (gone !== undefined) await replan(r, gone)
  } finally {
    polling = false
  }
  if (state.ride !== r) return
  const d = pollDelay(rideState(r, now()), errors, now())
  if (d) schedulePoll(Math.min(d, Math.max(1000, realDelay(now() + d))))
  tick()
}

/** Loads leg `i` again. The data counts as fresh only when the answer still fits the leg. */
async function refreshLeg(r: Ride, i: number) {
  const leg = r.legs[i]
  const merged = mergeTrip(leg, await state.source.getTrip(leg.trip.tripId))
  if (state.ride !== r || r.legs[i] !== leg) return
  if (merged === leg) throw new Error('trip no longer matches the ride')
  r.legs[i] = merged
  r.fetchedAt[i] = now()
}

/**
 * F-34: brings every leg of the connection up to date with one request (refresh-itinerary,
 * experimental at the source). False when it does not apply or failed: then the caller polls
 * the trip as before; after two failures in a row it stays with that for this ride.
 */
async function refreshRoute(r: Ride, i: number): Promise<boolean> {
  const it = r.itin
  if (!it || i < it.from || (r.itinErr ?? 0) >= ITIN_MAX_ERR || !state.source.refreshJourney) return false
  try {
    const j = await state.source.refreshJourney(it.id, { wheelchair: r.wheelchair })
    if (state.ride !== r || r.itin !== it) return true
    const fresh = rideLegs(j)
    const mine = r.legs.slice(it.from)
    if (fresh.length !== mine.length) throw new Error('the connection has other legs now')
    const merged = fresh.map((l, k) => mergeTrip(mine[k], l.trip))
    if (merged.some((m, k) => m === mine[k])) throw new Error('the connection no longer matches the ride')
    const t = now()
    merged.forEach((m, k) => {
      r.legs[it.from + k] = m
      r.fetchedAt[it.from + k] = t
    })
    r.itin = j.id ? { id: j.id, from: it.from } : it
    r.itinErr = 0
    return true
  } catch (e) {
    r.itinErr = (r.itinErr ?? 0) + 1
    console.warn('refresh-itinerary failed, polling the trip instead', e)
    return false
  }
}

/** Whether the live data of the leg on the display comes for the whole connection at once (phone). */
export function wholeRouteLive(r: Ride, leg: number): boolean {
  return !!r.itin && leg >= r.itin.from && (r.itinErr ?? 0) < ITIN_MAX_ERR && !!state.source.refreshJourney
}

let replanning = false
export const isReplanning = () => replanning

/**
 * F-26: the connection into leg `k` is gone. Looks up the next one from the change stop to
 * the ride's destination (a stop, so no location leaves the device) and puts it in place.
 */
async function replan(r: Ride, k: number) {
  if (replanning || (r.replans ?? 0) >= MAX_REPLANS) return
  r.replans = (r.replans ?? 0) + 1
  replanning = true
  tick()
  try {
    const prev = r.legs[k - 1]
    const at = prev.trip.calls[prev.exitIdx].stop
    const last = r.legs[r.legs.length - 1]
    const to = last.trip.calls[last.exitIdx].stop
    const arr = exitAt(r, k - 1, 0)
    const journeys = await state.source.planJourney(at, { kind: 'stop', ...to }, arr, { wheelchair: r.wheelchair })
    const goneTrip = r.legs[k].trip.tripId
    const j = journeys.find(x => {
      const rl = rideLegs(x)
      return rl.length > 0 && rl.length <= 3 - k && rl[0].trip.tripId !== goneTrip && boardTime(rl[0]) - arr >= MISSED_GAP
    })
    if (j && state.ride === r) {
      const nr = replaceFrom(r, k, rideLegs(j), now())
      // The new connection brings its own id and walks; the legs before it keep theirs.
      nr.itin = j.id ? { id: j.id, from: k } : undefined
      nr.itinErr = 0
      // Padded to k, so the new walks stay at the index of their leg even when the ride had none.
      const w = [...firstLegs(r.walks, k), ...walksOf(j)]
      nr.walks = w.some(Boolean) ? w : undefined
      const wm = [...firstLegs(r.walkMins, k), ...walkMinsOf(j)]
      nr.walkMins = wm.some(x => x !== null) ? wm : undefined
      state.ride = nr
      console.info('My Stop: missed connection replaced (F-26)')
      await store.saveRide(state.ride)
    }
  } catch (e) {
    console.warn('replan failed', e)
  } finally {
    replanning = false
    // Runs inside poll(), which stops when the ride object was swapped: schedule the next one here.
    if (state.ride && state.ride !== r) schedulePoll(5_000)
    tick()
  }
}

// ───────── phone helpers ─────────

export async function setFavorites(f: Favorite[]) {
  state.favorites = f.slice(0, 6)
  await store.saveFavorites(state.favorites)
  tick()
}

export { exitDialog }
