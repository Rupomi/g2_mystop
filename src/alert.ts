// Second alert channel on the phone (F-28, experimental): a short tone, meant for
// headphones. The glasses can only show an alarm, so a rider with closed eyes misses it. The
// Even Hub SDK has no sound output, so this uses Web Audio in the WebView. Whether it plays
// with the phone locked is up to the host app and has to be tried on the device: that is
// what the test on the phone page is for. (Vibration was tried and dropped: the Even app's
// WebView did not buzz on the test phone.)

export interface AlertSettings {
  tone: boolean
}

export const ALERT_OFF: AlertSettings = { tone: false }

/** "Get off next" (one beep) or "Get off now" (three beeps). */
export type AlertKind = 'warn' | 'alarm'

export type ToneResult = 'off' | 'played' | 'blocked' | 'unsupported'

export function toneNotice(settings: AlertSettings, last?: ToneResult) {
  if (!settings.tone) return 'silent'
  return last === 'blocked' || last === 'unsupported' ? last : 'ok'
}

// ───────── whether the glasses can show the alarm (B3) ─────────

export type GlassesLink = 'connected' | 'disconnected' | 'unknown'

/**
 * The host's connection state in the app's words. Only the connection counts: with wear
 * detection off the glasses report "not worn" all the time. "connecting" after a known state
 * means the link is down; "none" says nothing.
 */
export function linkOf(connectType: string | undefined, prev: GlassesLink): GlassesLink {
  switch (connectType) {
    case 'connected': return 'connected'
    case 'disconnected':
    case 'connectionFailed': return 'disconnected'
    case 'connecting': return prev === 'unknown' ? 'unknown' : 'disconnected'
    default: return prev
  }
}

/** A link that comes back within this time shows nothing (real ms). An estimate, not measured on the glasses. */
export const LINK_GRACE = 10_000

export interface LinkState {
  link: GlassesLink
  /** Since when (real epoch ms). */
  since: number
}

export const linkLost = (s: LinkState, realNow: number) => s.link === 'disconnected' && realNow - s.since >= LINK_GRACE

export type RideNotice = ReturnType<typeof toneNotice> | 'lost' | 'lost-silent' | 'lost-blocked' | 'lost-unsupported'

/** The one notice of the ride screen: what the phone tone does, and whether the glasses are gone ("lost" = gone, the phone beeps). */
export function rideNotice(settings: AlertSettings, last: ToneResult | undefined, lost: boolean): RideNotice {
  const tone = toneNotice(settings, last)
  if (!lost) return tone
  return tone === 'ok' ? 'lost' : `lost-${tone}`
}

/** F-28: while "get off now" is up and not confirmed, the phone repeats it this often (real ms). */
export const ALARM_REPEAT = 8000

/** Beeps as [frequency in Hz, start in s, length in s]. */
const TONE: Record<AlertKind, [number, number, number][]> = {
  warn: [[660, 0, 0.18]],
  alarm: [[880, 0, 0.2], [880, 0.32, 0.2], [880, 0.64, 0.2]],
}

type AudioCtor = typeof AudioContext
const audioCtor = (): AudioCtor | undefined =>
  typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  const C = audioCtor()
  if (!C) return null
  try {
    return (ctx ??= new C())
  } catch {
    return null
  }
}

/**
 * Call from a tap on the phone page: browsers let a page play sound only after the user
 * touched it, and this is that touch. A ride started from the glasses has none, so the tone
 * may stay silent there unless the page was touched earlier in the session.
 */
async function readyAudio(): Promise<AudioContext | 'unsupported' | 'blocked'> {
  const a = audio()
  if (!a) return 'unsupported'
  const running = () => a.state === 'running'
  if (!running()) {
    // resume() may never settle without a user gesture, so it gets half a second.
    await Promise.race([a.resume().catch(() => {}), new Promise(r => setTimeout(r, 500))])
    if (!running()) return 'blocked'
  }
  return a
}

export async function prime() {
  const a = await readyAudio()
  return typeof a === 'string' ? a : undefined
}

export const toneSupported = () => !!audioCtor()

async function playTone(kind: AlertKind): Promise<ToneResult> {
  const a = await readyAudio()
  if (typeof a === 'string') return a
  const t0 = a.currentTime + 0.02
  for (const [hz, at, len] of TONE[kind]) {
    const osc = a.createOscillator()
    const gain = a.createGain()
    osc.frequency.value = hz
    // Short fades, so the beep does not click.
    gain.gain.setValueAtTime(0, t0 + at)
    gain.gain.linearRampToValueAtTime(0.25, t0 + at + 0.02)
    gain.gain.setValueAtTime(0.25, t0 + at + len - 0.03)
    gain.gain.linearRampToValueAtTime(0, t0 + at + len)
    osc.connect(gain).connect(a.destination)
    osc.start(t0 + at)
    osc.stop(t0 + at + len + 0.02)
  }
  return 'played'
}

/** Beeps when the settings say so. Never throws; says what happened. */
export async function phoneAlert(kind: AlertKind, s: AlertSettings): Promise<ToneResult> {
  return s.tone ? playTone(kind) : 'off'
}

const TONE_TEXT: Record<ToneResult, string> = {
  off: 'Tone off', played: 'Tone played', blocked: 'Tone blocked (tap the page first)', unsupported: 'No sound from this page',
}

/** "Tone played · on time · page hidden", for the test on the phone page. */
export function testText(r: ToneResult, lateMs: number, hidden: boolean): string {
  const late = lateMs >= 2000 ? `${Math.round(lateMs / 1000)} s late` : 'on time'
  return `${TONE_TEXT[r]} · ${late} · page ${hidden ? 'hidden' : 'on screen'}.`
}

/** R-12: stored settings in any other shape count as "off". Old settings with `vibrate` keep their tone. */
export function asSettings(x: unknown): AlertSettings {
  const s = x as Partial<AlertSettings> | null
  return { tone: s?.tone === true }
}
