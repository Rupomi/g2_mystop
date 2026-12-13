import { exitTime } from './model'
import type { AccessStatus } from './phoneview'
import { alarmSince, exitAt, missed, trackChange, type Ride, type RideView } from './ride'
import { fit, hhmm, isBus, minsUntil, named, shortStop, track } from './text'

interface Band {
  lines: string[]
  bright: 'lo' | 'mid' | 'hi'
  frame: 0 | 1 | 3
}

function connection(r: Ride, i: number, bus: boolean): string {
  const next = r.legs[i]
  if (!next) return ''
  const { line, mode, calls } = next.trip
  if (missed(r, i)) return `${line} missed`
  const board = calls[next.boardIdx]
  const late = board.dep && board.schedDep ? Math.round((board.dep - board.schedDep) / 60_000) : 0
  const change = trackChange(next)
  if (!change && late < 2) return `${bus ? 'Then' : 'then'} ${line}`
  return [line, change && track(change.now, mode), late >= 2 && `+${late} min`].filter(Boolean).join(' ')
}

/** A2: the frame of "Get off now" pulses this long as it appears and again at the arrival (real ms). */
export const PULSE_MS = 8000
export const ARRIVAL_PULSE_MS = 4000

/**
 * The frame of "Get off now": thick as it appears, changing once a second for a short while,
 * then standing thick. It follows from the times alone, so a reloaded page does not pulse again.
 */
function alarmFrame(since: number, arrives: number, now: number, rate: number): 1 | 3 {
  const atArrival = (now - arrives) / rate
  const elapsed = atArrival >= 0 && atArrival < ARRIVAL_PULSE_MS ? atArrival : (now - since) / rate
  const pulsing = elapsed >= 0 && elapsed < (elapsed === atArrival ? ARRIVAL_PULSE_MS : PULSE_MS)
  return pulsing && Math.floor(elapsed / 1000) % 2 === 1 ? 1 : 3
}

export interface BandContext {
  /** A quiet notice for the third line of the stops-to-go view. */
  notice: string
  /** The phone beeps along and repeats until a press: the alarm names that press (A4). */
  tone: boolean
  /** Clock seconds per real second (the demo clock runs fast); the pulse keeps real seconds. */
  rate?: number
}

/** The on-board band, except when reading a notice or paging through stops. */
export function band(r: Ride, v: RideView, now: number, context: BandContext): Band {
  const p = v.phase
  const tilde = v.stale || v.timetable ? '~ ' : ''
  const trouble = v.cancelled ? 'Cancelled – check yourself' : v.noData ? 'No live data – check yourself' : ''
  switch (p.k) {
    case 'ride': {
      const time = exitAt(r, p.leg)
      const minutes = minsUntil(time, now)
      const lines = [
        named(`${tilde}${p.remaining} stops to `, shortStop(p.exit)),
        fit(`Arrives ${hhmm(time)}${minutes ? `, in ${minutes} min` : ''}`),
      ]
      const notice = trouble || context.notice
      if (notice) lines.push(fit(notice))
      return { lines, bright: 'lo', frame: 0 }
    }
    case 'warn': {
      const bus = isBus(r.legs[p.leg].trip.mode)
      const then = connection(r, p.leg + 1, bus)
      const late = v.byPos && !r.near?.[p.leg] && p.time - exitTime(r.legs[p.leg]) >= 60_000
      const arrival = late ? 'Running late' : `Arrives ${hhmm(p.time)}`
      const text = bus ? `Press stop, ${arrival.toLowerCase()}` : [arrival, then].filter(Boolean).join(' · ')
      const lines = [named(`${tilde}Get off next: `, shortStop(p.exit)), fit(trouble || text)]
      if (bus && then) lines.push(fit(then))
      return { lines, bright: 'hi', frame: 1 }
    }
    case 'early':
      return { lines: [`${tilde}2 stops to go`, trouble ? fit(trouble) : named('Then off at ', shortStop(p.exit))], bright: 'mid', frame: 0 }
    case 'alarm': {
      const press = context.tone ? ['Press: got it'] : []
      // C6: on the timetable alone the band does not claim "now"; the frame stays thin and still.
      if (v.soon) return { lines: [named('~ Soon: ', shortStop(p.exit)), `Arrives ${hhmm(p.time)}`, ...press], bright: 'hi', frame: 1 }
      // A position close to the stop confirms the alarm, whatever the age of the times.
      const mark = r.near?.[p.leg] ? '' : tilde
      const frame = alarmFrame(alarmSince(r, p.leg), p.time, now, context.rate ?? 1)
      return { lines: [`${mark}Get off now`, fit(shortStop(p.exit)), ...press], bright: 'hi', frame }
    }
    default: throw new Error('Expected an on-board phase')
  }
}

/**
 * D2 on the glasses: the clock and the buffer on the way to a stop, so a rider who falls behind
 * sees it on the glasses, not only on the phone. "07:44 · Buffer 3 min", "07:46 · 1 min too late".
 */
export function bufferLine(s: AccessStatus, now: number): string {
  const mark = s.approx ? '~' : ''
  const text = s.state === 'late' ? `${mark}${-s.buffer} min too late`
    : s.state === 'tight' ? `Buffer ${mark}${s.buffer} min, hurry`
    : `Buffer ${mark}${s.buffer} min`
  return fit(`${hhmm(now)} · ${text}`)
}

/**
 * The third line on the way to a stop: the buffer, except that with time to spare a quiet alert
 * (a lift out of service, a disruption) keeps its place, so it does not vanish from the glasses.
 */
export function wayLine(s: AccessStatus | null, quiet: string, now: number): string {
  if (s && (s.state !== 'ok' || !quiet)) return bufferLine(s, now)
  return quiet && fit(quiet)
}
