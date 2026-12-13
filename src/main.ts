import './spurt/tokens.css'
import './spurt/bundle.css'
import '@fontsource/space-grotesk/latin-700.css' // logo wordmark
import { boot, onGesture, onMenu, state } from './app'
import { setSpeed } from './clock'
import { DEMO_FAVORITES, demoPosition, demoSource } from './demo'
import { initGlasses } from './glasses'
import { setFakeLocation } from './location'
import { initPhone } from './phone'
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
    setFakeLocation(() => demoPosition(state.ride?.legs))
  }
  const bridge = await initGlasses(state.glass, { gesture: onGesture, menu: onMenu })
  store.initStore(bridge, demo)
  // The demo always starts from the same favorites, so every run shows the same thing.
  if (demo) await store.saveFavorites(DEMO_FAVORITES)
  initPhone(demo)
  await boot(demo ? demoSource : transitous, bridge)
}

void start()
