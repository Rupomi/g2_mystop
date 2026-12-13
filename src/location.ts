import { AppLocationAccuracy, type EvenAppBridge } from '@evenrealities/even_hub_sdk'
import type { LatLon } from './model'

// One-shot location (F-16): asked for when the app opens, again when it comes back to
// the foreground (R-13). Only fixes younger than 2 min are used. Never a running
// subscription: the position leaves the device only as the start of a query (R-41).
// Over the last two stops of a ride it is asked for every 10 s and compared with the exit
// stop on the device (D-08); those positions are not sent anywhere.

export const MAX_AGE = 2 * 60_000

interface Fix extends LatLon {
  t: number
}

let last: Fix | null = null
let pending: Promise<LatLon | null> | null = null
let denied = false
let failedAt = 0
let fake: (() => LatLon | null) | null = null

/** Demo mode: a simulated position (the demo start in Hannover, or along the ride); null = no fix right now. */
export function setFakeLocation(p: () => LatLon | null) {
  fake = p
}

export function freshFix(): LatLon | null {
  if (fake) return fake()
  return last && Date.now() - last.t <= MAX_AGE ? last : null
}

/** Milliseconds since the last fix was measured (Infinity without one). */
export const lastFixAge = () => (fake ? 0 : last ? Date.now() - last.t : Infinity)

export const locationDenied = () => denied && !fake

/** A request failed moments ago: asking again right away would only make the rider wait. */
export const locationJustFailed = () => locationDenied() && Date.now() - failedAt < 30_000

/** Starts a location request (or joins the running one). `fresh`: no cached position (D-08). */
export function requestFix(bridge: EvenAppBridge | null, fresh = false): Promise<LatLon | null> {
  if (fake) return Promise.resolve(fake())
  if (pending) return pending
  pending = (async () => {
    try {
      const p = await ask(bridge, fresh)
      if (p) {
        // F-16: the age counts from the measurement, not from when it was handed over.
        // A timestamp that is not a recent time in ms (other unit, clock off) is ignored.
        const age = p.t ? Date.now() - p.t : -1
        const t = p.t && age >= 0 && age < 10 * 60_000 ? p.t : Date.now()
        last = { lat: p.lat, lon: p.lon, t }
        denied = false
      } else fail()
      return p
    } catch {
      fail()
      return null
    } finally {
      pending = null
    }
  })()
  return pending
}

function fail() {
  denied = true
  failedAt = Date.now()
}

/** Waits up to `ms` for a fresh fix (F-17: 5 s). */
export async function waitForFix(bridge: EvenAppBridge | null, ms: number): Promise<LatLon | null> {
  const have = freshFix()
  if (have) return have
  return Promise.race([requestFix(bridge), new Promise<null>(r => setTimeout(() => r(null), ms))])
}

/** `t` = when the position was measured, if the platform says so (it may hand out a cached one). */
async function ask(bridge: EvenAppBridge | null, fresh: boolean): Promise<(LatLon & { t?: number }) | null> {
  if (bridge) {
    const loc = await bridge.getAppLocation({ accuracy: AppLocationAccuracy.High, timeoutMs: 8000 })
    return loc ? { lat: loc.latitude, lon: loc.longitude, t: loc.timestamp } : null
  }
  if (!('geolocation' in navigator)) return null
  return new Promise(resolve =>
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, t: p.timestamp }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: fresh ? 0 : MAX_AGE },
    ),
  )
}
