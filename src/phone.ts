import { linkLost, prime, rideNotice, testText } from './alert'
import { now } from './clock'
import { bandBox, glassesReady, HI, LO, MID } from './glasses'
import { freshFix, locationDenied, locationJustFailed } from './location'
import { boardTime, exitTime, leadWalkMin, rideLegs, type Alert, type Departure, type Favorite, type Journey, type Place, type RideLeg, type Stop, type Trip } from './model'
import {
  altStart, endRide, homeFavs, isReplanning, loadDepartureTrip, nearbyDepartures, onGesture, originCandidates, plan, restoreRide, setAlert, setAltStart, setFavorites,
  allowTone, setWheelchair, soundTone, startJourney, startTripRide, state, subscribe, walkMin, walksOf, type PlanResult, type Via,
} from './app'
import { alertMatters, exitAt, hintText, legAlerts, progressOf, receiptLine, receiptOf, rideState, trackChange, type Phase, type Progress, type Receipt, type Ride } from './ride'
import {
  departureList, exitList, favoriteList, GESTURES, glassesLine, homeSections, homeTagline, homeVisit, lastRide, LIABILITY_TEXT, liveMinute, liveText, PRIVACY_TEXT, rideNoticeText,
  routeLine, SOURCES_TEXT, startBar, toneTestNote, updatedLine, type DepartureList, type HomeSection,
} from './phoneview'
import { esc, liveBlock } from './spurt/ride'
import { hhmm, isBus, minsUntil, trackLong } from './text'
import { metres, type Move } from './walk'

// Phone page in the Spurt look of the click mockup: one screen at a time, Quick ride first
// ("Where to?" and "Departures nearby"), then favorites. While a ride runs the page shows
// the ride. In a desktop browser the glasses and the ring sit next to it for testing.

// ───────── Spurt markup (same HTML the Spurt components render) ─────────

const CP: Record<string, number> = {
  search: 61306, near_me: 58729, location_on: 61915, star: 0xe838, arrow_forward: 58824, arrow_back: 58820, add: 57669,
  close: 58829, chevron_right: 58828, lock: 59545, visibility: 59636, delete: 59694, info: 59534, cloud_off: 58049,
  report: 61522, warning: 61571, check: 58984, sync: 58919, schedule: 61398,
}
const ic = (name: string, size = 24) =>
  `<span class="sp-icon sp-msym" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${size}px">${String.fromCodePoint(CP[name] ?? CP.info)}</span>`

// Small mode symbols for the route: train, bus or on foot. The Spurt icon font subset has no
// transport glyphs, so these are inline SVGs drawn on the same sharp 24 px grid.
type Mode = 'bus' | 'rail' | 'walk'
const modeOf = (m: string): Mode => (isBus(m) ? 'bus' : 'rail')
const MODE_PATH: Record<Mode, string> = {
  bus: 'M4 3h16v15h-1v3h-3v-3H8v3H5v-3H4zM6 5v6h12V5zm0 8v2h3v-2zm9 0v2h3v-2z',
  rail: 'M5 2h14v15h-2.2l2.2 4h-2.3l-2.2-4H9.5l-2.2 4H5l2.2-4H5zm2 2v6h10V4zm0 8v2h3v-2zm7 0v2h3v-2z',
  walk: 'M13.5 1.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 6.5l4-0.5 2 4.5h3.5v2H14.7l-1-2.2-0.9 4.2 3.2 3V23h-2v-4.6l-3.1-2.9L9.4 23H7.3l2.9-13.3-2.2 1V14H6V9.4z',
}
const MODE_NAME: Record<Mode, string> = { bus: 'Bus', rail: 'Train', walk: 'Walk' }
const modeIc = (m: Mode, size = 18) =>
  `<svg class="mode mode--${m}" viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${MODE_NAME[m]}"><path fill-rule="evenodd" d="${MODE_PATH[m]}"/></svg>`

/** Symbols the icon font subset lacks, on the same sharp 24 px grid. */
const SVG_PATH = {
  flag: 'M5 3h2v1h12l-3 4.5 3 4.5H7v8H5z',
  tune: 'M3 6h10v2H3zm14 0h4v2h-4zm-3-2h2v6h-2zM3 16h4v2H3zm8 0h10v2H11zm-3-2h2v6H8z',
}
const svgIc = (name: keyof typeof SVG_PATH, size = 24) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${SVG_PATH[name]}"/></svg>`

/** A name with a break allowed after each "/", so long stop names wrap there (B4). */
const brk = (name: string) => esc(name).replace(/\//g, '/<wbr>')

const act = (a: string, i?: number | string) => `data-act="${a}"${i !== undefined ? ` data-i="${esc(i)}"` : ''}`

// The logo: the route draws the M of "My stop"; its right leg runs to the baseline and ends at your stop (orange dot).
// Units as in the video end card: stroke 7, dot r 6; the viewBox is the outer edge, so its height is the cap height.
const LOGO_MARK = `<svg class="logo__mark" viewBox="2.5 4.5 45.5 43" aria-hidden="true"><path d="M6 44V8L24 30L42 8V41.5" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="42" cy="41.5" r="6" fill="var(--signal)"/></svg>`

function appHeader(o: { title: string; meta?: string; dark?: boolean; compact?: boolean; logo?: boolean; small?: boolean; badge?: string; live?: string; scores?: { label: string; value: string; unit?: string }[] }) {
  const meta = o.meta ? `<p class="sp-apphead__meta">${esc(o.meta)}</p>` : ''
  const title = o.logo ? `<h1 class="sp-apphead__title logo" aria-label="${esc(o.title)}">${LOGO_MARK}<span aria-hidden="true">${esc(o.title.slice(1))}</span></h1>` : `<h1 class="sp-apphead__title">${brk(o.title)}</h1>`
  return `<header class="sp-apphead${o.dark ? ' sp-apphead--dark' : ''}${o.compact ? ' sp-apphead--compact' : ''}${o.small ? ' sp-apphead--small' : ''}"${o.dark ? ' data-theme="dark"' : ''}>
    ${o.badge ? `<div class="sp-apphead__badge">${o.badge}</div>` : ''}
    <div class="sp-apphead__row">${title}${o.compact ? meta : ''}</div>
    ${o.compact ? '' : meta}
    ${o.live ?? ''}
    ${o.scores?.length ? `<dl class="sp-apphead__scores">${o.scores.map(s => `<div class="sp-apphead__score"><dt>${esc(s.label)}</dt><dd>${esc(s.value)}${s.unit ? `<small>${esc(s.unit)}</small>` : ''}</dd></div>`).join('')}</dl>` : ''}
  </header>`
}
/** `metaIcon`: a symbol before the text beside the title. */
const group = (title: string, meta: string | undefined, rows: string, metaIcon = '') =>
  `<section class="sp-list" aria-label="${esc(title)}"><header class="sp-list__head"><h2 class="sp-list__title">${esc(title)}</h2>${meta ? `<span class="sp-list__meta">${metaIcon}${esc(meta)}</span>` : ''}</header><div class="sp-list__rows" role="list">${rows}</div></section>`
/** Rows without a head, where the row says it all. */
const bareGroup = (label: string, rows: string) => `<section class="sp-list" aria-label="${esc(label)}"><div class="sp-list__rows" role="list">${rows}</div></section>`
const emptyGroup = (title: string, e: { icon: string; title: string; text?: string }) =>
  `<section class="sp-list" aria-label="${esc(title)}"><header class="sp-list__head"><h2 class="sp-list__title">${esc(title)}</h2></header><div class="sp-empty">${ic(e.icon, 32)}<span class="sp-empty__title">${esc(e.title)}</span>${e.text ? `<span class="sp-empty__text">${esc(e.text)}</span>` : ''}</div></section>`
function row(o: { icon?: string; svg?: string; title: string; meta?: string; on?: string }) {
  const tag = o.on ? 'button' : 'div'
  return `<${tag} ${o.on ? `type="button" ${o.on}` : ''} class="sp-row${o.on ? ' sp-row--link' : ''} sp-row--settings" role="listitem">
    ${o.svg || o.icon ? `<span class="sp-row__tile">${o.svg ?? ic(o.icon!)}</span>` : ''}
    <span class="sp-row__main"><span class="sp-row__title">${brk(o.title)}</span>${o.meta ? `<span class="sp-row__meta"><span class="sp-row__meta-text">${esc(o.meta)}</span></span>` : ''}</span>
    ${o.on ? `<span class="sp-icon sp-msym sp-row__chev" aria-hidden="true" style="width:24px;height:24px;font-size:24px">${String.fromCodePoint(CP.chevron_right)}</span>` : ''}
  </${tag}>`
}
/** `extra`: markup under the meta line (walk steps, a platform change). */
const timeRow = (o: { time: string; dur?: string; title: string; meta?: string; mode?: Mode; extra?: string }) =>
  `<div class="sp-row" role="listitem"><span class="sp-row__time"><time>${esc(o.time)}</time>${o.dur ? `<span class="sp-row__dur">${esc(o.dur)}</span>` : ''}</span><span class="sp-row__main"><span class="sp-row__title">${o.mode ? modeIc(o.mode) : ''}${esc(o.title)}</span>${o.meta ? `<span class="sp-row__meta"><span class="sp-row__meta-text">${esc(o.meta)}</span></span>` : ''}${o.extra ?? ''}</span></div>`

/** F-35: the walk step by step, under its row. */
const walkSteps = (ms: Move[] | null | undefined) =>
  ms?.length ? `<ol class="walk-steps">${ms.slice(1).map(m => `<li><span>${esc(m.say)}</span><span>${esc(metres(m.m))}</span></li>`).join('')}</ol>` : ''

/** F-29: a platform change as a mark on the row. */
const trackTag = (l: RideLeg) => {
  const tc = trackChange(l)
  return tc ? `<span class="tag-change">${esc(`${trackLong(tc.now, l.trip.mode)} · was ${tc.was}`)}</span>` : ''
}

/** F-36: room for a wheelchair, said only with the setting on and when the source knows. */
const wheelTxt = (w: boolean | undefined) => (!state.wheelchair || w === undefined ? '' : w ? 'wheelchair space' : 'no wheelchair space')

/** F-29: alerts as signs over a route, once each, at most `max`. */
function alertMsgs(list: { line: string; a: Alert }[], max = 2) {
  const seen = new Set<string>()
  return list
    .filter(x => !seen.has(x.a.head) && !!seen.add(x.a.head))
    .slice(0, max)
    .map(x => sec(inlineMsg('warning', 'warning', `${x.line}: ${x.a.head}`, clip(x.a.text ?? '', 160))))
    .join('')
}
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)
const sec = (html: string, style = '') => `<div class="sp-screen__sec"${style ? ` style="${style}"` : ''}>${html}</div>`
const button = (o: { label: string; variant?: string; icon?: string; on: string; block?: boolean; large?: boolean }) =>
  `<button type="button" ${o.on} class="sp-btn sp-btn--${o.variant ?? 'outline'}${o.large ? ' sp-btn--l' : ''}${o.block ? ' sp-btn--block' : ''}">${o.icon ? ic(o.icon, 20) : ''}${esc(o.label)}</button>`
const back = (label: string, to: string) => `<div class="back">${button({ label, variant: 'link', icon: 'arrow_back', on: act('go', to) })}</div>`
/** B6: orange belongs to starting a ride; `ink` is for every other main action. No arrow on either. */
function actionBar(o: { label: string; icon?: string; on: string; off?: boolean; hint?: string; ink?: boolean }) {
  return `<div class="sp-action">
    ${o.off && o.hint ? `<span class="sp-action__hint" id="sp-action-hint">${ic('info', 18)}${esc(o.hint)}</span>` : ''}
    <button type="button" class="sp-action__btn${o.ink ? ' sp-action__btn--ink' : ''}${o.off ? ' is-off' : ''}" ${o.off ? `disabled aria-describedby="sp-action-hint"` : o.on}><span class="sp-action__label">${esc(o.label)}</span>${o.off || !o.icon ? '' : ic(o.icon, 28)}</button>
  </div>`
}
const searchField = (label: string, placeholder: string, value: string) =>
  `<div class="sp-search" role="search"><label class="sp-vh" for="q">${esc(label)}</label>${ic('search', 20).replace('sp-msym', 'sp-msym sp-search__icon')}<input id="q" class="sp-search__input" type="search" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" spellcheck="false"></div>`
const inlineMsg = (tone: string, icon: string, title: string, text: string, action = '') =>
  `<div class="sp-msg sp-msg--${tone}" role="status"><span class="sp-msg__sign" aria-hidden="true">${ic(icon, 18)}</span><div class="sp-msg__body"><p class="sp-msg__title">${esc(title)}</p>${text ? `<p class="sp-msg__text">${esc(text)}</p>` : ''}</div>${action ? `<div class="sp-msg__action sp-msg__action--block">${action}</div>` : ''}</div>`
const sw = (label: string, hint: string, on: boolean, a: string) =>
  `<div class="sp-switch"><label class="sp-switch__label" for="sw-${a}">${esc(label)}<span class="sp-switch__hint">${esc(hint)}</span></label><button id="sw-${a}" type="button" role="switch" aria-checked="${on}" class="sp-switch__track" ${act(a)}><span class="sp-switch__knob"></span></button></div>`

// ───────── state of the phone page ─────────

type Scr = 'list' | 'qdest' | 'qplan' | 'qorigin' | 'qdep' | 'qstop' | 'new' | 'search' | 'detail' | 'settings'

const ui = {
  scr: 'list' as Scr,
  q: '',
  hits: [] as Place[],
  searching: false,
  dest: null as Place | null,
  plan: null as PlanResult | 'loading' | 'error' | null,
  origin: null as Stop | null,
  deps: null as Departure[] | 'loading' | 'error' | 'nolocation' | null,
  pick: null as { dep: Departure; trip: Trip; board: number } | null,
  /** B5: the stop just tapped, orange until the ride screen takes over. */
  exitPicked: null as number | null,
  draft: { name: '', dest: null as Place | null, start: null as Stop | null },
  searchFor: 'dest' as 'dest' | 'start' | 'from',
  searchCtx: 'new' as 'new' | 'detail' | 'quick',
  /** Screen the search for another start (F-08) was opened from. */
  fromBack: 'list' as Scr,
  detailId: '',
  detailPlan: null as PlanResult | 'loading' | 'error' | null,
  dialog: false,
  toast: null as null | { msg: string; undo?: () => void },
  /** F-28: the test of the phone tone: running, or what the last one did. */
  alertTest: null as null | 'waiting' | string,
}

let root: HTMLElement
let demoMode = false

export function initPhone(demo: boolean) {
  demoMode = demo
  root = document.getElementById('app')!
  root.addEventListener('click', onClick)
  root.addEventListener('input', onInput)
  document.getElementById('bench')!.addEventListener('click', onClick)
  window.addEventListener('popstate', onPopState)
  subscribe(onTick)
  render()
}

// ───────── back (phone) ─────────
// The history holds one extra entry while there is a step back, so a host that honours the
// WebView history takes the system back gesture as one step back. The Even app currently shows
// its own leave dialog instead; there is no swipe of the page's own (it came on top of that dialog).

/** Goes one step back on the phone page; false when there is nothing to go back to. */
function goBack(): boolean {
  if (ui.dialog) {
    ui.dialog = false
    render()
    return true
  }
  const b = root.querySelector<HTMLElement>('.back [data-act]')
  if (!b) return false
  b.click()
  return true
}

let guarded = false
let dropping = false

function syncHistory() {
  const deep = ui.dialog || !!root.querySelector('.back [data-act]')
  if (deep && !guarded && !dropping) {
    history.pushState({ myStop: 'back' }, '')
    guarded = true
  } else if (!deep && guarded && !dropping) {
    dropping = true
    history.back()
  }
}

function onPopState() {
  guarded = false
  if (dropping) {
    dropping = false
    // A step deeper may have come while the guard was on its way out.
    return syncHistory()
  }
  if (!goBack()) syncHistory()
}

// ───────── rendering ─────────

let lastKey = ''

/** Called every second by the app: re-render only when something visible changed. */
function onTick() {
  const key = JSON.stringify([
    state.alert.tone, state.lastTone, state.glasses.link, linkLost(state.glasses, Date.now()), state.view?.soon,
    !!state.ride, state.view?.phase, state.view?.stale, state.view?.timetable, state.view?.noData, state.view?.cancelled, state.view?.byPos, isReplanning(), state.favorites.length, state.nearby?.length, locationDenied(), altStart()?.name,
    state.ride?.legs.map(l => l.trip.calls.map(c => [c.arr, c.dep])), Math.floor(now() / 60_000),
    state.ride && state.view && liveMinute(state.ride, state.view.phase, now()),
    state.ride?.hints?.length, state.ride?.inputs, state.lastReceipt?.end, state.wheelchair, state.ride?.skipped, state.ride?.itinErr,
    state.ride?.legs.map(l => [l.trip.alerts?.length, l.trip.calls.map(c => [c.track, c.alerts?.length])]),
  ])
  if (key !== lastKey) {
    lastKey = key
    // Never re-render under the user's fingers while typing.
    if (!(document.activeElement instanceof HTMLInputElement)) render()
  }
  renderBench()
}

function render() {
  const html = state.ride ? rideScreen() : screens[ui.scr]()
  const focus = document.activeElement?.id
  root.innerHTML = html + toastHtml() + dialogHtml()
  if (focus) (document.getElementById(focus) as HTMLInputElement | null)?.focus()
  syncHistory()
}

function go(scr: Scr) {
  ui.scr = scr
  render()
  window.scrollTo(0, 0)
}

const screens: Record<Scr, () => string> = {
  list() {
    const near = state.nearby
    const from = altStart()
    const visit = homeVisit({ favorites: state.favorites.length, receipt: state.lastReceipt, now: now() })
    const quickMeta = from ? 'Chosen start' : locationDenied() ? 'Location off' : near?.length ? `Near ${near[0].name}` : 'Finding your location…'
    const nearMeta = from ? (from.kind === 'stop' ? `From ${from.name}` : `From the stops near ${from.name}`)
      : locationDenied()
      ? originCandidates().length ? 'Location off · pick a start stop' : 'Location off · turn it on or pick a start'
      : near?.length ? near.slice(0, 3).map(s => `${s.name} ${walkMin(s.distM)} min`).join(', ') : 'Stops within a few minutes’ walk'
    const favs = favoriteList(homeFavs())
    const favRows = favs.rows.map(f => row({ icon: 'location_on', title: f.title, meta: f.detail, on: act('fav', f.id) })).join('')
    const addRow = favs.addRow
      ? `<button type="button" ${act('newFav')} class="sp-row sp-row--link sp-row--settings sp-row--add" role="listitem"><span class="sp-row__tile">${ic('add')}</span><span class="sp-row__main"><span class="sp-row__title">Add favorite</span></span></button>`
      : ''
    const steps = [['search', 'Choose'], ['lock', 'Phone away'], ['visibility', 'Glance'], ['location_on', 'Get off']]
      .map(([i, l], k) => `${k ? `<li class="arrow" aria-hidden="true">${ic('arrow_forward', 16)}</li>` : ''}<li>${ic(i, 28)}<span>${l}</span></li>`)
      .join('')
    const last = state.lastReceipt && lastRide(state.lastReceipt)
    const section: Record<HomeSection, () => string> = {
      how: () => sec(`<section class="sp-panel"><div class="sp-panel__head"><div class="sp-panel__titles"><h2 class="sp-panel__title">How to ride</h2></div></div><ol class="steps" aria-label="Choose a destination, put the phone away, glance at the glasses, get off">${steps}</ol></section>`),
      quick: () => group(
        'Quick ride', quickMeta,
        row({ icon: 'search', title: 'Where to?', on: act('go', 'qdest') }) + row({ svg: modeIc('bus', 24), title: from ? 'Departures' : 'Departures nearby', meta: nearMeta, on: act('quick') }) + fromRow('list', true),
        near?.length && !from && !locationDenied() ? ic('near_me', 16) : '',
      ),
      favorites: () => group('Favorites', favs.head, favs.empty ? `<p class="fine">${esc(favs.empty)}</p>` : favRows + addRow) + (favs.full ? sec(`<p class="fine">${esc(favs.full)}</p>`) : ''),
      last: () => (last ? group('Last ride', undefined, row({ icon: 'check', title: last.title, meta: last.detail })) : ''),
      settings: () => bareGroup('Settings', row({ svg: svgIc('tune'), title: 'Settings', on: act('go', 'settings') })),
    }
    return `<main>
      ${appHeader({ title: 'My stop', meta: homeTagline(visit), dark: true, compact: true, logo: true })}
      ${homeSections(visit).map(k => section[k]()).join('')}
    </main>
    ${favs.addBar ? actionBar({ label: 'Add favorite', icon: 'add', on: act('newFav') }) : ''}`
  },

  /** B7: settings for every ride, the gestures and the small print. The tone has a test because whether it plays with the phone locked depends on the phone. */
  settings() {
    const t = ui.alertTest
    return `<main>
      ${back('My Stop', 'list')}
      ${appHeader({ title: 'Settings' })}
      ${sec(sw('Wheelchair', 'Step-free routes and lifts.', state.wheelchair, 'wheelchair'))}
      ${sec(sw('Tone', 'Beeps with “Get off”.', state.alert.tone, 'alertTone'))}
      ${sec(button({ label: t === 'waiting' ? 'Testing…' : 'Test tone in 10 s', icon: 'schedule', on: act('alertTest'), block: true }) + `<p class="fine" role="status" style="margin-top:8px">${esc(toneTestNote(t))}</p>`)}
      <section class="sp-list" aria-label="On the glasses"><header class="sp-list__head"><h2 class="sp-list__title">On the glasses</h2></header></section>
      ${sec(`<table class="gestures"><tbody>${GESTURES.map(([g, does]) => `<tr><th scope="row">${esc(g)}</th><td>${esc(does)}</td></tr>`).join('')}</tbody></table>`)}
      <section class="sp-list" aria-label="About"><header class="sp-list__head"><h2 class="sp-list__title">About</h2><span class="sp-list__meta">My Stop ${esc(__APP_VERSION__)}${demoMode ? ', demo at 6× speed' : ''}</span></header></section>
      ${sec(`<p class="fine">${esc(PRIVACY_TEXT)}</p>`)}
      ${sec(`<p class="fine">${esc(SOURCES_TEXT.before)}<a href="https://transitous.org/sources/" target="_blank" rel="noopener">${esc(SOURCES_TEXT.link)}</a>${esc(SOURCES_TEXT.after)}</p>`)}
      ${sec(`<p class="fine">${esc(LIABILITY_TEXT)}</p>`)}
    </main>`
  },

  qdest() {
    return `<main>
      ${back('My Stop', 'list')}
      ${appHeader({ title: 'Where to?', meta: altStart() ? `Plans from ${altStart()!.name}.` : locationDenied() ? 'Location is off: the ride starts from your fixed or last start stop, or from one you pick below.' : 'Plans from where you are via the best stop nearby.' })}
      ${sec(searchField('Destination', 'Stop or address', ui.q))}
      <div id="hits">${destHits()}</div>
      ${group('Start', undefined, fromRow('qdest'))}
    </main>`
  },

  qplan() {
    const d = ui.dest!
    const p = ui.plan
    let body = ''
    const bar = startBar(p)
    if (p === 'loading' || !p) body = emptyGroup('Next connection', { icon: 'schedule', title: 'Finding the next connection…' })
    else if (p === 'error') body = emptyGroup('Next connection', { icon: 'cloud_off', title: 'No connection', text: 'Check your network and try again.' })
    else if (p.k === 'nolocation') body = emptyGroup('Next connection', { icon: 'near_me', title: 'Location is off', text: 'Allow location for the Even app, or pick a start below.' })
    else if (p.k === 'walk') body = emptyGroup('Next connection', { icon: 'location_on', title: 'You can walk there', text: `It is ${p.min} min on foot.` })
    else if (p.k === 'none') body = emptyGroup('Next connection', { icon: 'info', title: 'No connection found', text: 'Transitous found no connection with up to two changes right now.' })
    else {
      body = journeyAlerts(p.journeys[0]) + group('Next connection', legMeta(p.journeys[0], p.via), journeyRows(p.journeys[0], p.via))
    }
    return `<main>
      ${back('Where to?', 'qdest')}
      ${appHeader({ title: `To ${d.name}`, meta: altStart() ? `From ${altStart()!.name}, leaving now.` : locationDenied() ? 'Location off: planned from your fallback start.' : 'From where you are, leaving now.' })}
      ${body}
      ${group('Start', undefined, fromRow('qplan'))}
      ${bar.ready ? sec(button({ label: 'Save as favorite', icon: 'star', on: act('saveDest'), block: true, large: true })) : ''}
    </main>
    ${actionBar({ label: 'Start ride', on: act('startPlan'), off: !bar.ready, hint: bar.hint })}`
  },

  qorigin() {
    const c = originCandidates()
    return `<main>
      ${back('My Stop', 'list')}
      ${appHeader({ title: 'Quick ride', meta: c.length ? 'Location is off. Start from one of these stops, or pick another start.' : 'Location is off. Pick the stop or address you start from.' })}
      ${c.length ? group('Start stop', 'Your fixed starts and the last one used', c.map((s, i) => row({ icon: 'near_me', title: s.name, meta: candMeta(s), on: act('origin', i) })).join('')) : ''}
      ${group(c.length ? 'Somewhere else' : 'Start', undefined, fromRow('qorigin'))}
    </main>`
  },

  qdep() {
    const d = ui.deps
    const empty = (e: { icon: string; title: string; text?: string }) =>
      `<section class="sp-list" aria-label="Departures"><div class="sp-empty">${ic(e.icon, 32)}<span class="sp-empty__title">${esc(e.title)}</span>${e.text ? `<span class="sp-empty__text">${esc(e.text)}</span>` : ''}</div></section>`
    let body: string
    if (d === 'loading' || !d) body = empty({ icon: 'schedule', title: 'Looking for departures…' })
    else if (d === 'error') body = empty({ icon: 'cloud_off', title: 'No connection', text: 'Check your network and try again.' })
    else if (d === 'nolocation') body = empty({ icon: 'near_me', title: 'Location is off', text: 'Allow location for the Even app, or pick a start below.' })
    else if (!d.length) body = empty({ icon: 'schedule', title: 'No departures nearby right now' })
    else body = departures(departureList(d, now(), { walkMin, wheelchair: state.wheelchair }))
    return `<main>
      ${back(ui.origin ? 'Start stop' : 'My Stop', ui.origin ? 'qorigin' : 'list')}
      ${appHeader({ title: 'Departures' })}
      ${body}
      ${ui.origin || d === 'loading' || !d ? '' : `<section class="sp-list" aria-label="Start"><div class="sp-list__rows" role="list">${fromRow('qdep', true)}</div></section>`}
    </main>`
  },

  qstop() {
    const p = ui.pick!
    const l = exitList(p.trip, p.board)
    const cells = (time: number, name: string, detail: string) =>
      `<span class="sp-log__time"><time>${hhmm(time)}</time></span><span class="sp-log__rail" aria-hidden="true"><i class="sp-log__dot"></i></span><span class="sp-log__main"><span class="sp-log__title">${brk(name)}</span><span class="sp-log__meta">${esc(detail)}</span></span>`
    return `<main>
      ${back('Departures', 'qdep')}
      ${appHeader({ title: p.dep.headsign, small: true, badge: `<span class="sp-dep__line">${modeIc(modeOf(p.dep.mode), 14)}${esc(p.dep.line)}</span>` })}
      <section class="sp-log sp-pick" aria-label="Get off at"><header class="sp-list__head"><h2 class="sp-list__title">Get off at</h2><span class="sp-list__meta">Tap to start the ride</span></header>
        <ol class="sp-log__list">
          <li class="sp-log__item is-here" aria-current="step">${cells(l.from.time, l.from.name, l.from.detail)}</li>
          ${l.stops.map(x => `<li class="sp-pick__li"><button type="button" ${act('exit', x.index)} class="sp-log__item sp-pick__stop${ui.exitPicked === x.index ? ' is-picked' : ''}">${cells(x.time, x.name, x.detail)}</button></li>`).join('')}
        </ol>
      </section>
    </main>`
  },

  new() {
    const d = ui.draft
    const missing = [!d.name.trim() && 'name', !d.dest && 'destination'].filter(Boolean)
    const same = d.start && d.dest?.id === d.start.id
    return `<main>
      ${back('Favorites', 'list')}
      ${appHeader({ title: 'New favorite', meta: 'A favorite is a destination. Rides start from where you are.' })}
      ${sec(`<div class="sp-field"><label class="sp-field__label" for="name">Name</label><input class="sp-field__input" id="name" maxlength="12" placeholder="e.g. Work" value="${esc(d.name)}" aria-describedby="name-msg" autocomplete="off"><span class="sp-field__hint" id="name-msg">12 characters at most. This is how it shows on the glasses.</span></div>`)}
      ${group('Destination', undefined, row({ icon: 'location_on', title: d.dest?.name ?? 'Choose destination', meta: 'Where this favorite takes you', on: act('search', 'new:dest') }))}
      ${group('Fixed start', 'Optional', row({ icon: 'near_me', title: d.start?.name ?? 'None · start from your location', meta: 'Used only when location is off', on: act('search', 'new:start') }))}
    </main>
    ${actionBar({ label: 'Save favorite', ink: true, on: act('saveFav'), off: missing.length > 0 || !!same, hint: same ? 'Start and destination are the same' : `Still missing: ${missing.join(', ')}` })}`
  },

  search() {
    if (ui.searchFor === 'from') {
      return `<main>
      ${back(FROM_BACK[ui.fromBack] ?? 'My Stop', ui.fromBack)}
      ${appHeader({ title: 'Start from', meta: 'Type a stop or an address. It replaces your location for the next ride.' })}
      ${sec(searchField('Start', 'Stop or address', ui.q))}
      ${altStart() ? group('Chosen start', altStart()!.name, row({ icon: 'close', title: 'Use my location again', meta: 'Drop the chosen start', on: act('clearFrom') })) : ''}
      <div id="hits">${searchHits()}</div>
    </main>`
    }
    const startMode = ui.searchFor === 'start'
    const cur = ui.searchCtx === 'detail' ? detailFav()?.start : ui.draft.start
    const backTo = ui.searchCtx === 'detail' ? (detailFav()?.name ?? 'Favorite') : 'New favorite'
    return `<main>
      ${back(backTo, ui.searchCtx === 'detail' ? 'detail' : 'new')}
      ${appHeader({ title: startMode ? 'Choose fixed start' : 'Choose destination', meta: startMode ? 'Type the name of the stop.' : 'Type a stop or an address. Search covers every region Transitous has data for.' })}
      ${sec(searchField(startMode ? 'Stop' : 'Destination', startMode ? 'Search stops' : 'Stop or address', ui.q))}
      ${startMode && cur ? group('No fixed start', undefined, row({ icon: 'close', title: 'Remove fixed start', meta: 'Start from your location only', on: act('clearStart') })) : ''}
      <div id="hits">${searchHits()}</div>
    </main>`
  },

  detail() {
    const f = detailFav()
    if (!f) return screens.list()
    const p = ui.detailPlan
    const next = altStart() ? 'Next connection' : 'Next from here'
    const legsGroup =
      p === 'loading' || !p ? group(next, 'Finding the next connection…', '')
      : p === 'error' ? group(next, 'No connection to the timetable service', '')
      : p.k === 'ok' ? journeyAlerts(p.journeys[0]) + group(next, legMeta(p.journeys[0], p.via), journeyRows(p.journeys[0], p.via, true))
      : group(next, p.k === 'walk' ? `It is ${p.min} min on foot` : p.k === 'none' ? 'No connection found' : 'Location off and no start stop', '')
    return `<main>
      ${back('Favorites', 'list')}
      ${appHeader({ title: f.name, meta: `To ${f.dest.name}` })}
      ${legsGroup}
      ${group('Favorite', undefined, row({ icon: 'location_on', title: f.dest.name, meta: 'Destination', on: act('search', 'detail:dest') }) + row({ icon: 'near_me', title: f.start?.name ?? 'None', meta: 'Fixed start, if location is off', on: act('search', 'detail:start') }))}
      ${sec(sw('Early warning', 'An extra alert 2 stops ahead.', !!f.early, 'early'))}
      ${sec(
        (f.start && f.dest.kind === 'stop' ? button({ label: 'Swap start and destination', icon: 'sync', on: act('swap'), block: true, large: true }) : '') +
        button({ label: 'Delete favorite', variant: 'danger', icon: 'delete', on: act('askDelete'), block: true, large: true }),
        'display:flex;flex-direction:column;gap:12px',
      )}
    </main>
    ${actionBar({ label: 'Start ride', on: act('startFav'), off: !startBar(p).ready, hint: startBar(p).hint })}`
  },
}

const stopsTxt = (n: number) => `${n} stop${n === 1 ? '' : 's'}`
const detailFav = () => state.favorites.find(f => f.id === ui.detailId)

// ───────── another start than the location (F-08) ─────────

const FROM_BACK: Partial<Record<Scr, string>> = { list: 'My Stop', qdest: 'Where to?', qplan: 'Connection', qorigin: 'Quick ride', qdep: 'Departures' }

/** The row that opens the search for another start; `from` is the screen to come back to. `brief` leaves out what the title says already. */
function fromRow(from: Scr, brief = false) {
  const a = altStart()
  return row({
    svg: svgIc('flag'), on: act('from', from),
    title: a ? `From ${a.name}` : 'Start somewhere else',
    meta: brief ? (a ? 'Tap to change' : undefined) : a ? 'For the next ride · tap to change' : 'A stop or address instead of your location',
  })
}

/** B1: the departures under their stop, the minutes large; "~" marks a time from the timetable alone. */
function departures(list: DepartureList) {
  const groups = list.groups.map(g => `<section class="sp-deps__group" aria-label="${esc(g.stop)}">
    <header class="sp-deps__stop"><h2>${esc(g.stop)}</h2>${g.walk ? `<span class="sp-deps__walk">${modeIc('walk', 16)}${esc(g.walk)}</span>` : ''}</header>
    <div class="sp-deps__rows" role="list">${g.rows.map(r => `<button type="button" ${act('dep', r.index)} class="sp-dep sp-row--link" role="listitem">
      <span class="sp-dep__line">${modeIc(modeOf(r.mode), 14)}${esc(r.line)}</span>
      <span class="sp-dep__main"><span class="sp-dep__to">${esc(r.headsign)}</span><span class="sp-dep__detail">${esc(r.detail)}</span></span>
      <span class="sp-dep__mins"><span class="sp-dep__n">${r.timetable ? '<i aria-label="about">~</i>' : ''}${r.minutes}</span><small>min</small></span>
    </button>`).join('')}</div>
  </section>`).join('')
  return `<div class="sp-deps">${groups}${list.legend ? `<p class="sp-deps__legend"><b>~</b>${esc(list.legend.slice(1))}</p>` : ''}</div>`
}

const candMeta = (s: Stop) =>
  s.id === state.lastStop?.id ? 'Last used' : `Fixed start of ${state.favorites.filter(f => f.start?.id === s.id).map(f => f.name).join(', ')}`

/** After the start changed: back to where the search was opened, with fresh results there. */
function afterFrom() {
  const b = ui.fromBack
  ui.q = ''
  ui.hits = []
  if (b === 'qplan' && ui.dest) return void openPlan(ui.dest)
  if (b === 'qdep' || b === 'qorigin') return void openDeps(null)
  go(b)
}

function destHits() {
  const hits: { p: Place; icon: string; meta: string }[] = ui.q.trim()
    ? ui.hits.map(p => ({ p, icon: 'location_on', meta: p.area ?? (p.kind === 'address' ? 'Address' : 'Stop') }))
    : [...new Map(state.favorites.map(f => [f.dest.name, f.dest])).values()].map(p => ({ p, icon: 'star', meta: 'From your favorites' }))
  if (!hits.length) {
    if (!ui.q.trim()) return emptyGroup('Suggestions', { icon: 'search', title: 'Type a destination', text: 'A stop or an address. Your favorites show up here as suggestions.' })
    return emptyGroup('Results', { icon: 'search', title: ui.searching ? 'Searching…' : 'Nothing found', text: ui.searching ? undefined : 'Check the spelling or type just the start of the name.' })
  }
  return group(ui.q.trim() ? 'Results' : 'Suggestions', ui.q.trim() ? `${hits.length} found` : 'Type to search all stops', hits.map((h, i) => row({ icon: h.icon, title: h.p.name, meta: h.meta, on: act('dest', i) })).join(''))
}

function searchHits() {
  const list = ui.searchFor === 'start' ? ui.hits.filter(p => p.kind === 'stop') : ui.hits
  if (!ui.q.trim()) {
    // Another start (F-08): the stops the rider has started from before, as suggestions.
    const c = ui.searchFor === 'from' ? originCandidates() : []
    return c.length ? group('Suggestions', 'Type to search all stops', c.map((s, i) => row({ icon: 'near_me', title: s.name, meta: candMeta(s), on: act('fromCand', i) })).join('')) : ''
  }
  if (!list.length) return emptyGroup('Results', { icon: 'search', title: ui.searching ? 'Searching…' : 'Nothing found', text: ui.searching ? undefined : 'Check the spelling or type just the start of the name.' })
  return group('Results', `${list.length} found`, list.map((p, i) => row({ icon: 'location_on', title: p.name, meta: p.area ?? (p.kind === 'address' ? 'Address' : 'Stop'), on: act('pickPlace', i) })).join(''))
}

const viaTxt = (v: Via) => (v === 'chosen' ? 'From chosen start' : v === 'location' ? 'From here' : v === 'fixed' ? 'From fixed start' : 'From last start stop')

function legMeta(j: Journey, via: Via) {
  return `${viaTxt(via)} · ${j.transfers ? `${j.transfers} change${j.transfers > 1 ? 's' : ''}` : 'direct'} · arrives ${hhmm(j.end)}`
}

/** `brief`: without the line that says the walk starts where the rider is (the head says so). */
function journeyRows(j: Journey, via: Via, brief = false) {
  const rides = rideLegs(j)
  const first = rides[0]
  const walk = leadWalkMin(j)
  const walks = walksOf(j)
  const rows: string[] = []
  if (walk) rows.push(timeRow({ mode: 'walk', time: hhmm(j.start), dur: `${walk} min`, title: `Walk to ${first.trip.calls[first.boardIdx].stop.name}`, meta: via === 'location' ? (brief ? undefined : 'From where you are') : via === 'chosen' && altStart() ? `From ${altStart()!.name}` : undefined, extra: walkSteps(walks[0]) }))
  rides.forEach((l, i) => {
    const b = l.trip.calls[l.boardIdx]
    const e = l.trip.calls[l.exitIdx]
    // A walk between two rides (to another platform or stop) gets its own row.
    const before = j.legs[j.legs.indexOf(l) - 1]
    if (i > 0 && before?.kind === 'walk' && (before.from !== before.to || walks[i]?.length)) rows.push(timeRow({ mode: 'walk', time: hhmm(before.start), dur: `${Math.max(1, minsUntil(before.end, before.start))} min`, title: before.from !== before.to ? `Walk to ${before.to}` : `Change at ${before.to}`, extra: walkSteps(walks[i]) }))
    rows.push(timeRow({
      mode: modeOf(l.trip.mode), time: hhmm(boardTime(l)), dur: `${Math.round((exitTime(l) - boardTime(l)) / 60_000)} min`, title: `${l.trip.line} to ${e.stop.name}`,
      meta: [i === 0 && !walk ? `From ${b.stop.name}` : i > 0 ? `Change at ${b.stop.name}` : '', trackChange(l) ? '' : trackLong(b.track, l.trip.mode), stopsTxt(l.exitIdx - l.boardIdx), l.trip.realtime ? 'live' : 'timetable only', wheelTxt(l.trip.wheelchair)].filter(Boolean).join(' · '),
      extra: trackTag(l),
    }))
  })
  return rows.join('')
}

/** F-29: the alerts of a planned connection that matter now. */
function journeyAlerts(j: Journey) {
  const t = now()
  return alertMsgs(rideLegs(j).flatMap(l => [...(l.trip.alerts ?? []), ...l.trip.calls.slice(l.boardIdx, l.exitIdx + 1).flatMap(c => c.alerts ?? [])]
    .filter(a => alertMatters(a, t, state.wheelchair)).map(a => ({ line: l.trip.line, a }))))
}

// ───────── ride ─────────

/** C2 and B3: the one message while the alarm may not reach the rider, with the one tap that changes it. */
function rideNoticeMessage() {
  const text = rideNoticeText(rideNotice(state.alert, state.lastTone, linkLost(state.glasses, Date.now())))
  if (!text) return ''
  const danger = text.tone === 'danger'
  const action = text.button ? button({ label: text.button, variant: danger ? 'danger' : 'ink', block: true, on: act(text.action === 'tone' ? 'alertTone' : 'allowTone') }) : ''
  return sec(inlineMsg(text.tone, danger ? 'report' : 'warning', text.title, text.text, action))
}

function rideScreen() {
  const r = state.ride!
  const t = now()
  const v = state.view ?? rideState(r, t)
  const p = v.phase
  const progress = progressOf(r, v, t)
  const cur = progress.leg
  const rc = p.k === 'arrived' ? receiptOf(r) : null
  return `<main>
    ${appHeader({
      title: r.dest, dark: true,
      meta: rc ? 'You have arrived. This is all the glasses asked of you.' : undefined,
      live: liveBlock(liveText(r, p, progress, t, isReplanning(), v.soon), routeLine(r, p, progress), 'leg' in p ? glassesLine(state.glasses.link) : null),
      scores: rc ? [{ label: 'Hints', value: String(rc.hints.length) }, { label: 'Inputs', value: String(rc.inputs) }, { label: 'Ride', value: String(rc.min), unit: 'min' }] : undefined,
    })}
    ${p && 'leg' in p ? rideNoticeMessage() : ''}
    ${rc ? receiptGroup('Hints on the glasses', rc, false) : ''}
    ${missedMsg(r, p)}
    ${rc ? '' : changeMsgs(r, cur, t)}
    ${v?.cancelled && p && 'leg' in p ? sec(inlineMsg('warning', 'report', 'Cancelled', `The ${r.legs[p.leg].trip.line} or your stop on it is reported as cancelled. Please check the departures yourself.`)) : ''}
    ${v?.timetable && !v.stale && !v.byPos ? sec(inlineMsg('offline', 'schedule', 'Timetable only', 'This line sends no live times. The hints follow the timetable and the glasses mark them with “~”. Keep an eye on the stops.')) : ''}
    ${v?.byPos && (v.timetable || v.stale) ? sec(inlineMsg('offline', 'near_me', 'Going by your position', 'There are no live times right now, so near your stop the glasses go by where you are: “Get off now” comes when you are close to it.')) : ''}
    ${v?.stale ? sec(inlineMsg('offline', 'cloud_off', v.noData ? 'No live data' : 'No signal', v.noData ? 'No update for 5 minutes. Please check the times yourself.' : 'The glasses keep going from the last known times and mark them with “~”.')) : ''}
    ${sec(timeline(r, progress, p.k === 'access'))}
    ${rc || !v ? '' : sec(`<p class="fine live">${ic('sync', 16)}${esc(updatedLine(r, cur))}</p>`)}
    ${sec(button({ label: 'End ride', icon: 'close', on: act('endRide'), block: true, large: true }))}
  </main>`
}

/**
 * F-29 on the phone: a skipped stop, platform changes and alerts from the current leg on,
 * and the next vehicle's delay before the change.
 */
function changeMsgs(r: NonNullable<typeof state.ride>, cur: number, t: number) {
  const out: string[] = []
  if (r.skipped && r.skipped.leg >= cur) {
    const l = r.legs[r.skipped.leg]
    out.push(sec(inlineMsg('warning', 'warning', `${r.skipped.stop} is skipped`, `Get off at ${l.trip.calls[l.exitIdx].stop.name} instead.`)))
  }
  for (let i = cur; i < r.legs.length; i++) {
    const l = r.legs[i]
    const tc = t < boardTime(l) ? trackChange(l) : null
    if (tc) out.push(sec(inlineMsg('warning', 'warning', `${l.trip.line}: ${trackLong(tc.now, l.trip.mode)}, not ${tc.was}`, '')))
  }
  out.push(alertMsgs(r.legs.slice(cur).flatMap((l, k) => legAlerts(r, cur + k, t).map(a => ({ line: l.trip.line, a }))), 3))
  // The connection's own delay, before getting off, and whether the change still works.
  const next = r.legs[cur + 1]
  if (next && t < boardTime(next) && !r.alt?.includes(cur + 1)) {
    const nb = next.trip.calls[next.boardIdx]
    const late = nb.dep && nb.schedDep ? Math.round((nb.dep - nb.schedDep) / 60_000) : 0
    const gap = Math.round((boardTime(next) - exitAt(r, cur)) / 60_000)
    if (late >= 2 && gap > 0) out.push(sec(inlineMsg('success', 'check', `${next.trip.line} +${late} min`, `Your change still works: ${gap} min.`)))
  }
  return out.join('')
}

/**
 * The receipt of a ride (A-01, A-03): every hint the glasses showed, with its time. On the
 * start screen (`summary`) a first row gives the three numbers.
 */
function receiptGroup(title: string, rc: Receipt, summary: boolean) {
  const hints = rc.hints.map(h => timeRow({ time: hhmm(h.t), title: hintText(h) })).join('')
  const head = summary ? row({ icon: 'visibility', title: receiptLine(rc), meta: 'What the glasses asked of you' }) : ''
  const none = rc.hints.length ? '' : row({ icon: 'info', title: 'No hint was shown', meta: 'The app was not running when they were due.' })
  return group(title, summary ? `${rc.dest} · ${hhmm(rc.start)}–${hhmm(rc.end)}` : `${hhmm(rc.start)}–${hhmm(rc.end)}`, head + hints + none)
}

/** F-26: a missed connection, and the next one when it was found. */
function missedMsg(r: NonNullable<typeof state.ride>, p: Phase | undefined) {
  if (p?.k === 'missed')
    return sec(inlineMsg('warning', 'warning', 'Connection missed', isReplanning() ? `The ${p.line} from ${p.stop} is gone. Looking for the next one…` : `The ${p.line} from ${p.stop} is gone and no next connection was found. Please check the departures at ${p.stop}.`))
  // The replacement is shown from the moment it is known, already on the leg before the change.
  const k = p?.k === 'transfer' ? p.leg : p && 'leg' in p ? p.leg + 1 : -1
  if (!r.alt?.includes(k) || !r.legs[k]) return ''
  const l = r.legs[k]
  const b = l.trip.calls[l.boardIdx]
  return sec(inlineMsg('warning', 'sync', 'Change missed · new connection', `Take the ${l.trip.line} at ${hhmm(boardTime(l))} from ${b.stop.name}${b.track ? `, ${trackLong(b.track, l.trip.mode)}` : ''}.`))
}

function timeline(r: Ride, progress: Progress, access: boolean) {
  const items: string[] = []
  const first = r.legs[0]
  if (r.walkMin) {
    items.push(logItem(r.startedAt, 'Where you started', `Walk ${r.walkMin} min to ${first.trip.calls[first.boardIdx].stop.name}`, access ? 'here' : 'passed', 'walk'))
  }
  progress.stops.forEach((s, index) => {
    const next = index === 0 ? first : s.state === 'exit' ? r.legs[s.leg + 1] : undefined
    const details: string[] = []
    if (next) {
      const track = trackLong(next.trip.calls[next.boardIdx].track, next.trip.mode)
      details.push(`${index ? 'Change to ' : ''}${next.trip.line}${track ? ` from ${track}` : ''}`)
      if (!next.trip.realtime) details.push('timetable only')
    }
    // The change stop is both an exit and the start of the next leg.
    const exitHere = s.state === 'exit' && index === progress.stops.length - 1 - progress.toEnd
    const pastExit = s.state === 'exit' && s.leg < progress.leg && !exitHere
    items.push(logItem(s.time, s.name, details.join(', '), s.state, next && modeOf(next.trip.mode), exitHere, pastExit, s.lateMin ? { min: s.lateMin, planned: s.planned } : undefined))
  })
  return `<section class="sp-log" aria-label="Ride"><header class="sp-list__head"><h2 class="sp-list__title">Ride</h2><span class="sp-list__meta">${esc(r.legs.map(l => l.trip.line).join(' → '))}</span></header><ol class="sp-log__list">${items.join('')}</ol></section>`
}

/** `late`: the delay in bold warning colour, and the planned time struck through under the new one. */
function logItem(time: number, title: string, text: string, state: Progress['stops'][number]['state'], mode?: Mode, exitHere = false, pastExit = false, late?: { min: number; planned: number }) {
  const current = state === 'here' || exitHere
  return `<li class="sp-log__item is-${state}${pastExit ? ' is-passed' : ''}"${current ? ' aria-current="step"' : ''}>
    <span class="sp-log__time"><time>${hhmm(time)}</time>${late ? `<s class="sp-log__planned"><span class="sp-vh">planned </span>${hhmm(late.planned)}</s>` : ''}</span>
    <span class="sp-log__rail" aria-hidden="true"><i class="sp-log__dot"></i></span>
    <div class="sp-log__main"><span class="sp-log__title">${esc(title)}</span>
      ${text || late ? `<span class="sp-log__meta">${text ? `<span>${mode ? modeIc(mode, 16) : ''}${esc(text)}</span>` : ''}${late ? `<strong class="sp-log__late">+${late.min} min</strong>` : ''}</span>` : ''}
    </div></li>`
}

// ───────── toast and dialog ─────────

let toastTimer = 0
function toast(msg: string, undo?: () => void) {
  window.clearTimeout(toastTimer)
  ui.toast = { msg, undo }
  toastTimer = window.setTimeout(() => ((ui.toast = null), render()), 5000)
  render()
}
const toastHtml = () =>
  ui.toast
    ? `<div class="sp-toast" role="status" aria-live="polite">${ic(ui.toast.undo ? 'check' : 'info', 20).replace('sp-msym', 'sp-msym sp-toast__icon')}<span class="sp-toast__msg">${esc(ui.toast.msg)}</span>${ui.toast.undo ? `<button type="button" class="sp-toast__action" ${act('undo')}>Undo</button>` : ''}<button type="button" class="sp-toast__close" aria-label="Dismiss" ${act('closeToast')}>${ic('close', 20)}</button></div>`
    : ''
function dialogHtml() {
  const f = detailFav()
  if (!ui.dialog || !f) return ''
  return `<div class="scrim"><div class="sp-dialog sp-dialog--inline sp-dialog--danger" role="alertdialog" aria-labelledby="dlg-t">
    <div class="sp-dialog__head">${ic('report', 24).replace('sp-msym', 'sp-msym sp-dialog__icon')}<h2 id="dlg-t" class="sp-dialog__title">Delete favorite “${esc(f.name)}”?</h2></div>
    <div class="sp-dialog__body">It disappears from phone and glasses. This can’t be undone.</div>
    <div class="sp-dialog__actions">${button({ label: 'Keep', on: act('closeDlg'), large: true })}<button type="button" class="sp-btn sp-btn--danger sp-btn--l" ${act('delete')}>Delete favorite</button></div>
  </div></div>`
}

// ───────── input ─────────

let searchTimer = 0
let searchSeq = 0

function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  if (el.id === 'name') {
    ui.draft.name = el.value.slice(0, 12)
    // Only the action bar depends on the name: swap it without touching the field.
    const bar = root.querySelector('.sp-action')
    if (bar) bar.outerHTML = screens.new().split('</main>')[1].trim()
    return
  }
  if (el.id !== 'q') return
  ui.q = el.value
  ui.searching = true
  // D-13: search only after a typing pause.
  window.clearTimeout(searchTimer)
  const text = el.value.trim()
  searchTimer = window.setTimeout(async () => {
    const seq = ++searchSeq
    let hits: Place[] = []
    if (text.length >= 2) {
      try {
        hits = await state.source.searchPlaces(text, freshFix() ?? undefined)
      } catch {
        hits = []
      }
    }
    if (seq !== searchSeq) return
    ui.hits = hits
    ui.searching = false
    const box = document.getElementById('hits')
    if (box) box.innerHTML = ui.scr === 'qdest' ? destHits() : searchHits()
  }, 350)
}

async function openPlan(d: Place) {
  ui.dest = d
  ui.plan = 'loading'
  go('qplan')
  try {
    ui.plan = await plan(d)
  } catch {
    ui.plan = 'error'
  }
  if (ui.scr === 'qplan') render()
}

async function openDeps(origin: Stop | null) {
  ui.origin = origin
  ui.deps = 'loading'
  go('qdep')
  try {
    ui.deps = await nearbyDepartures(origin ?? undefined)
  } catch {
    ui.deps = 'error'
  }
  if (ui.scr !== 'qdep') return
  // Without location: the stops the rider has used before, if there are any (F-15).
  if (ui.deps === 'nolocation') return go('qorigin')
  render()
}

/**
 * `?demo=1&scr=…`: the automation API cannot tap the phone page, so the demo opens these itself.
 * `deps` shows the departures nearby, `exit` the stops of the first one with live times, `ride`
 * starts a ride on it to the second stop.
 */
export async function openDemoScreen(name: string | null, timetable = false) {
  if (name === 'settings') return go('settings')
  if (name === 'fav') return void (state.favorites[0] && (await openDetail(state.favorites[0].id)))
  if (name !== 'deps' && name !== 'exit' && name !== 'ride') return
  await openDeps(null)
  if (name === 'deps' || !Array.isArray(ui.deps) || !ui.deps.length) return
  // A line with live times, so the run also shows a delay; one without for "Soon" (C6).
  const dep = ui.deps.find(d => d.realtime !== timetable) ?? ui.deps[0]
  const { trip, board } = await loadDepartureTrip(dep)
  ui.pick = { dep, trip, board }
  if (name === 'exit') return go('qstop')
  void startTripRide(trip, board, Math.min(board + 2, trip.calls.length - 1), dep.walkM)
  ui.scr = 'list'
}

async function openDetail(id: string) {
  ui.detailId = id
  ui.detailPlan = 'loading'
  go('detail')
  const f = detailFav()
  if (!f) return
  try {
    ui.detailPlan = await plan(f.dest, f.start)
  } catch {
    ui.detailPlan = 'error'
  }
  if (ui.scr === 'detail') render()
}

async function editFav(id: string, patch: Partial<Favorite>) {
  await setFavorites(state.favorites.map(f => (f.id === id ? { ...f, ...patch } : f)))
}

function onClick(e: Event) {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
  if (!el) return
  const a = el.dataset.act!
  const i = el.dataset.i ?? ''
  switch (a) {
    case 'go':
      return go(i as Scr)
    case 'quick':
      // A fix that failed a moment ago is not asked for again; later it is (it may have been a timeout).
      if (!altStart() && locationJustFailed()) return go('qorigin')
      return void openDeps(null)
    case 'origin':
      return void openDeps(originCandidates()[Number(i)])
    case 'dep': {
      const d = (ui.deps as Departure[])[Number(i)]
      return void loadDepartureTrip(d).then(
        ({ trip, board }) => ((ui.pick = { dep: d, trip, board }), go('qstop')),
        () => toast('No connection to the timetable service'),
      )
    }
    case 'exit': {
      const p = ui.pick!
      if (ui.exitPicked !== null) return
      // B5: the tapped stop turns orange and stays so until the ride screen takes over.
      ui.exitPicked = Number(i)
      render()
      void Promise.resolve(startTripRide(p.trip, p.board, p.board + 1 + Number(i), p.dep.walkM)).finally(() => {
        ui.exitPicked = null
        ui.scr = 'list'
        render()
      })
      return
    }
    case 'dest': {
      const list = ui.q.trim() ? ui.hits : [...new Map(state.favorites.map(f => [f.dest.name, f.dest])).values()]
      return void openPlan(list[Number(i)])
    }
    case 'startPlan': {
      const p = ui.plan
      if (p && typeof p === 'object' && p.k === 'ok') void startJourney(p.journeys[0])
      ui.scr = 'list'
      return
    }
    case 'startFav': {
      // B9: the same start as on the glasses: the ride keeps the favorite's name and early warning.
      const f = detailFav()
      const p = ui.detailPlan
      if (f && p && typeof p === 'object' && p.k === 'ok') void startJourney(p.journeys[0], f.name, f.early)
      ui.scr = 'list'
      return
    }
    case 'saveDest':
      ui.draft = { name: '', dest: ui.dest, start: null }
      return go('new')
    case 'newFav':
      ui.draft = { name: '', dest: null, start: null }
      return go('new')
    case 'search': {
      const [ctx, what] = i.split(':')
      ui.searchCtx = ctx as 'new' | 'detail'
      ui.searchFor = what as 'dest' | 'start'
      ui.q = ''
      ui.hits = []
      return go('search')
    }
    case 'from':
      ui.fromBack = i as Scr
      ui.searchCtx = 'quick'
      ui.searchFor = 'from'
      ui.q = ''
      ui.hits = []
      return go('search')
    case 'fromCand': {
      const s = originCandidates()[Number(i)]
      if (s) setAltStart({ kind: 'stop', ...s })
      return afterFrom()
    }
    case 'clearFrom':
      setAltStart(null)
      return afterFrom()
    case 'pickPlace': {
      const list = ui.searchFor === 'start' ? ui.hits.filter(p => p.kind === 'stop') : ui.hits
      return void pickPlace(list[Number(i)])
    }
    case 'clearStart':
      return void pickPlace(null)
    case 'saveFav': {
      const d = ui.draft
      if (!d.dest || !d.name.trim()) return
      const fav: Favorite = { id: `f${Date.now()}`, name: d.name.trim().slice(0, 12), dest: d.dest, ...(d.start ? { start: d.start } : {}) }
      void setFavorites([...state.favorites, fav]).then(() => {
        go('list')
        toast(`Favorite “${fav.name}” saved`, () => void setFavorites(state.favorites.filter(x => x.id !== fav.id)).then(() => ((ui.toast = null), render())))
      })
      return
    }
    case 'fav':
      return void openDetail(i)
    case 'early': {
      const f = detailFav()
      if (f) void editFav(f.id, { early: !f.early }).then(render)
      return
    }
    case 'swap': {
      const f = detailFav()
      if (!f?.start) return
      const before = state.favorites
      const dest: Place = { kind: 'stop', id: f.start.id, name: f.start.name, lat: f.start.lat, lon: f.start.lon }
      const start: Stop = { id: f.dest.id!, name: f.dest.name, lat: f.dest.lat, lon: f.dest.lon }
      void editFav(f.id, { dest, start }).then(() => {
        void openDetail(f.id)
        toast(`Now to ${dest.name}, fixed start ${start.name}`, () => void setFavorites(before).then(() => ((ui.toast = null), openDetail(f.id))))
      })
      return
    }
    case 'askDelete':
      ui.dialog = true
      return render()
    case 'closeDlg':
      ui.dialog = false
      return render()
    case 'delete': {
      const f = detailFav()
      ui.dialog = false
      if (!f) return
      void setFavorites(state.favorites.filter(x => x.id !== f.id)).then(() => {
        go('list')
        toast(`Favorite “${f.name}” deleted`)
      })
      return
    }
    case 'endRide':
      void endRide().then(() => toast('Ride ended', () => void restoreRide().then(() => ((ui.toast = null), render()))))
      return
    case 'undo':
      return ui.toast?.undo?.()
    case 'closeToast':
      ui.toast = null
      return render()
    case 'wheelchair':
      void setWheelchair(!state.wheelchair).then(render)
      return
    case 'allowTone':
      void allowTone()
      return
    case 'alertTone':
      void setAlert({ tone: !state.alert.tone }).then(render)
      return
    case 'alertTest': {
      if (ui.alertTest === 'waiting') return
      // The tap lets the page play sound at all.
      void prime()
      ui.alertTest = 'waiting'
      render()
      const due = Date.now() + 10_000
      // The tone plays whatever the switch says: the test is there to find out whether it works.
      window.setTimeout(() => {
        const hidden = document.visibilityState !== 'visible'
        void soundTone('alarm', { tone: true }).then(r => {
          ui.alertTest = testText(r, Date.now() - due, hidden)
          if (!(document.activeElement instanceof HTMLInputElement)) render()
        })
      }, 10_000)
      return
    }
    case 'ring':
      return onGesture(i as 'tap' | 'up' | 'down' | 'long')
  }
}

async function pickPlace(p: Place | null) {
  const back: Scr = ui.searchCtx === 'detail' ? 'detail' : 'new'
  const stop: Stop | null = p && p.kind === 'stop' && p.id ? { id: p.id, name: p.name, lat: p.lat, lon: p.lon } : null
  if (ui.searchCtx === 'quick') {
    setAltStart(p)
    return afterFrom()
  }
  if (ui.searchCtx === 'detail') {
    const f = detailFav()
    if (f) await editFav(f.id, ui.searchFor === 'start' ? { start: stop ?? undefined } : p ? { dest: p } : {})
    return void openDetail(ui.detailId)
  }
  if (ui.searchFor === 'start') ui.draft.start = stop
  else ui.draft.dest = p
  go(back)
}

// ───────── browser preview: glasses and ring (as in the click mockup) ─────────

const GREEN: Record<number, string> = { [LO]: '#2C8A46', [MID]: '#43C463', [HI]: '#5CFF7A' }
let benchKey = ''

function renderBench() {
  const bench = document.getElementById('bench')!
  bench.hidden = glassesReady()
  if (glassesReady()) return
  const g = state.glass
  const key = JSON.stringify(g)
  if (key === benchKey) return
  benchKey = key
  const b = bandBox(g)
  const color = GREEN[g.bright] ?? GREEN[HI]
  bench.innerHTML = `
    <h2>Glasses <span>576 × 288 px, 16 greys shown as green</span></h2>
    <div class="glass" role="img" aria-label="Glasses display: ${esc(g.lines.join(', '))}">
      <div class="zone" aria-hidden="true">Direct view · kept clear</div>
      <div class="band" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;padding:${8 - g.frame}px;border:${g.frame}px solid ${g.frame ? GREEN[HI] : 'transparent'};color:${color}">${esc(g.lines.join('\n'))}</div>
    </div>
    <h2>Ring <span>Same gestures on glasses and ring</span></h2>
    <div class="ring">
      ${button({ label: 'Press', on: act('ring', 'tap') })}${button({ label: 'Swipe up', on: act('ring', 'up') })}${button({ label: 'Swipe down', on: act('ring', 'down') })}${button({ label: 'Long press', on: act('ring', 'long') })}
    </div>
    <p class="fine">Browser preview: the band shows what the glasses get, the buttons stand in for the ring. Double press opens the system quit dialog on real glasses.</p>`
}
