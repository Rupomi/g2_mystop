import { getTextWidth } from '@evenrealities/pretext'

// Text for the glasses: short stop names (U-02) and lines that fit the band in pixels,
// measured with the firmware font metrics (@evenrealities/pretext).

let city = ''

/** The town of the current area (from the data source): "Hannover Kröpcke" is shown as "Kröpcke" there. */
export function setCity(name: string | undefined) {
  if (name && name.length >= 2) city = name
}
export const currentCity = () => city || undefined

const RULES: [RegExp, string][] = [
  [/Hauptbahnhof/g, 'Hbf'],
  [/\bBahnhof\b/g, 'Bf'],
  [/Straße\b/g, 'Str.'],
  [/straße\b/g, 'str.'],
  [/Strasse\b/g, 'Str.'],
  [/strasse\b/g, 'str.'],
  [/platz\b/g, 'pl.'],
  [/\s*\(.*?\)\s*/g, ' '],
  [/\s+/g, ' '],
]

/** "Hannover Hauptbahnhof/ZOB" → "Hbf/ZOB" (U-02). */
export function shortStop(name: string): string {
  let s = name.trim()
  if (city && s.startsWith(city + ' ') && s.length > city.length + 3) s = s.slice(city.length + 1)
  for (const [re, to] of RULES) s = s.replace(re, to)
  return s.trim()
}

/** Inner text width of the band in px (see glasses.ts). */
export const LINE_PX = 324

/** Cuts a line to `px` with "…" (U-02). */
export function fit(text: string, px = LINE_PX): string {
  if (getTextWidth(text) <= px) return text
  const chars = Array.from(text)
  let lo = 0
  let hi = chars.length
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (getTextWidth(chars.slice(0, mid).join('').trimEnd() + '…') <= px) lo = mid
    else hi = mid - 1
  }
  return chars.slice(0, lo).join('').trimEnd() + '…'
}

/** Joins parts with " · " and shortens only the last part, so times and lines stay whole. */
export function line(...parts: (string | undefined | false)[]): string {
  const p = parts.filter((x): x is string => !!x)
  if (p.length <= 1) return fit(p[0] ?? '')
  return named(p.slice(0, -1).join(' · ') + ' · ', p[p.length - 1])
}

/** `prefix + name + suffix`, shortening only the name so the whole line fits. */
export function named(prefix: string, name: string, suffix = ''): string {
  let room = LINE_PX - getTextWidth(prefix + suffix)
  // Widths do not simply add up (a space at the end of the prefix measures narrower than in
  // the middle of the line), so the whole line is measured and the name gives way until it fits.
  while (room > 40) {
    const s = prefix + fit(name, room) + suffix
    const over = getTextWidth(s) - LINE_PX
    if (over <= 0) return s
    room -= over
  }
  return fit(prefix + name + suffix)
}

export const hhmm =(t: number) => {
  const d = new Date(t)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Minutes until `t`, never negative. */
export const minsUntil = (t: number, now: number) => Math.max(0, Math.round((t - now) / 60_000))

const BUS_MODES = new Set(['BUS', 'COACH', 'TROLLEYBUS'])
export const isBus = (mode: string) => BUS_MODES.has(mode)

/** "Pl. 2" for rail, "Bay 2" for buses (as in the mockup). */
export const track = (t: string | undefined, mode = '') => (t ? `${isBus(mode) ? 'Bay' : 'Pl.'} ${t}` : undefined)

/** "Platform 2" / "Bay 2" for the phone. */
export const trackLong = (t: string | undefined, mode = '') => (t ? `${isBus(mode) ? 'Bay' : 'Platform'} ${t}` : undefined)

/** Left text, then spaces up to `col` px, then the right text: a two-column row in one container. */
export function columns(left: string, right: string, col = 220): string {
  const l = fit(left, col - 16)
  let s = l
  const space = Math.max(1, getTextWidth(' '))
  const pad = Math.max(1, Math.round((col - getTextWidth(l)) / space))
  s += ' '.repeat(pad)
  return s + right
}

/** Breaks text into lines of at most `px` (F-29: reading an alert on the glasses). A word longer than a line is cut. */
export function wrap(text: string, px = LINE_PX): string[] {
  const out: string[] = []
  let cur = ''
  for (const w of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const next = cur ? `${cur} ${w}` : w
    if (getTextWidth(next) <= px) cur = next
    else {
      if (cur) out.push(cur)
      cur = getTextWidth(w) <= px ? w : fit(w, px)
    }
  }
  if (cur) out.push(cur)
  return out
}
