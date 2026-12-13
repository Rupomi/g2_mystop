import type { EvenAppBridge } from '@evenrealities/even_hub_sdk'
import { asSettings, type AlertSettings } from './alert'
import type { Favorite, Stop } from './model'
import { isReceipt, isRide, type Receipt, type Ride } from './ride'

// Everything is kept in the Even app's host storage (F-02, R-10): browser localStorage
// belongs to the WebView origin and can vanish with a different dev URL or a reset.
// Without the Even app (plain browser) localStorage stands in.

let bridge: EvenAppBridge | null = null
let prefix = 'mystop.'

export function initStore(b: EvenAppBridge | null, demo: boolean) {
  bridge = b
  prefix = demo ? 'mystop.demo.' : 'mystop.'
}

async function read<T>(key: string): Promise<T | null> {
  try {
    const raw = bridge ? await bridge.getLocalStorage(prefix + key) : localStorage.getItem(prefix + key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch (err) {
    // R-12: broken data never crashes the app, it is treated as missing.
    console.warn('store read', key, err)
    return null
  }
}

async function write(key: string, value: unknown): Promise<boolean> {
  const raw = value === null ? '' : JSON.stringify(value)
  try {
    if (bridge) return await bridge.setLocalStorage(prefix + key, raw)
    if (raw) localStorage.setItem(prefix + key, raw)
    else localStorage.removeItem(prefix + key)
    return true
  } catch (err) {
    console.warn('store write', key, err)
    return false
  }
}

// R-12: stored data that does not have the expected shape is treated as missing.
const isStop = (s: unknown): s is Stop =>
  !!s && typeof s === 'object' && typeof (s as Stop).id === 'string' && typeof (s as Stop).name === 'string' &&
  typeof (s as Stop).lat === 'number' && typeof (s as Stop).lon === 'number'

const isFav = (f: unknown): f is Favorite => {
  const x = f as Favorite
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || typeof x.name !== 'string') return false
  if (typeof x.dest?.name !== 'string' || typeof x.dest.lat !== 'number' || typeof x.dest.lon !== 'number') return false
  return x.start === undefined || isStop(x.start)
}

export async function loadFavorites(): Promise<Favorite[]> {
  const v = await read<unknown>('favorites')
  return Array.isArray(v) ? v.filter(isFav).slice(0, 6) : []
}
export const saveFavorites = (f: Favorite[]) => write('favorites', f)

export async function loadRide(): Promise<Ride | null> {
  const r = await read<unknown>('ride')
  return isRide(r) ? r : null
}
export const saveRide = (r: Ride | null) => write('ride', r)

export async function loadLastStop(): Promise<Stop | null> {
  const s = await read<unknown>('lastStop')
  return isStop(s) ? s : null
}
export const saveLastStop = (s: Stop) => write('lastStop', s)

/** The receipt of the last finished ride: one small summary, on the device only. */
export async function loadReceipt(): Promise<Receipt | null> {
  const r = await read<unknown>('receipt')
  return isReceipt(r) ? r : null
}
export const saveReceipt = (r: Receipt) => write('receipt', r)
export const clearReceipt = () => write('receipt', null)

/** F-28: whether the phone beeps with the alerts. */
export const loadAlertSettings = async (): Promise<AlertSettings> => asSettings(await read<unknown>('alert'))
export const saveAlertSettings = (s: AlertSettings) => write('alert', s)

/** F-36: plan walks and changes for a wheelchair (off by default). */
export const loadWheelchair = async (): Promise<boolean> => (await read<unknown>('wheelchair')) === true
export const saveWheelchair = (on: boolean) => write('wheelchair', on)
