import './spurt/tokens.css'
import './spurt/bundle.css'
import './spurt/paket4.css'
import '@fontsource/space-grotesk/latin-700.css' // logo wordmark
import { LINK_GRACE } from './alert'
import { boot, onGesture, onGlassesStatus, onMenu, state } from './app'
import { setSpeed } from './clock'
import { DEMO_FAVORITES, demoPosition, demoSource } from './demo'
import { initGlasses } from './glasses'
import { setFakeLocation } from './location'
import { initPhone, openDemoScreen } from './phone'
import * as store from './store'
import { transitous } from './transitous'

// Start order matters for R-01: the glasses page is created first (with a "Starting…"
// view), storage and data come after it.

const params = new URLSearchParams(location.search)
const demo = params.has('demo')

/** `?demo=1&at=07:40`: the demo clock starts at that time today (store screenshots, video). */
function demoStart(): number | undefined {
  const m = /^(\d{1,2}):(\d{2})$/.exec(params.get('at') ?? '')
  if (!m) return undefined
  const d = new Date()
  d.setHours(Number(m[1]), Number(m[2]), 0, 0)
  return d.getTime()
}

async function start() {
  if (demo) {
    setSpeed(6, demoStart())
    // The demo rider moves with the ride, so the position check (D-08) has something to check.
    // `&timetable=1` rides a line without live times and gets no position on board: the alarm says "Soon" (C6).
    const noFix = params.has('timetable')
    setFakeLocation(() => (noFix && state.ride ? null : demoPosition(state.ride?.legs)))
  }
  // `&glasses=off`: the demo glasses are disconnected, whatever the host says (B3).
  const glassesOff = demo && params.get('glasses') === 'off'
  const bridge = await initGlasses(state.glass, { gesture: onGesture, menu: onMenu, status: glassesOff ? undefined : onGlassesStatus })
  if (glassesOff) onGlassesStatus('disconnected', Date.now() - LINK_GRACE)
  // The simulator reports no device: its glasses count as connected once the page stands.
  else if (demo && bridge) onGlassesStatus('connected')
  store.initStore(bridge, demo)
  if (demo) {
    // The demo always starts from the same favorites, so every run shows the same thing.
    // `&fresh=1` is a first visit instead: no favorite, no last ride, no stored ride.
    const fresh = params.has('fresh')
    await store.saveFavorites(fresh ? [] : DEMO_FAVORITES)
    if (fresh) await Promise.all([store.clearReceipt(), store.saveRide(null)])
    // `&tone=1` or `&tone=0` sets the phone tone, which otherwise takes a tap on its switch.
    if (params.has('tone')) await store.saveAlertSettings({ tone: params.get('tone') !== '0' })
  }
  initPhone(demo)
  await boot(demo ? demoSource : transitous, bridge)
  // `&scr=deps`, `&scr=exit` or `&scr=ride` opens what otherwise takes taps on the phone page.
  if (demo) await openDemoScreen(params.get('scr'), params.has('timetable'))
}

void start()
