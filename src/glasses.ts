import {
  waitForEvenAppBridge,
  CreateStartUpPageContainer,
  RebuildPageContainer,
  TextContainerProperty,
  TextContainerUpgrade,
  MenuContainerProperty,
  MenuItemProperty,
  OsEventTypeList,
  type EvenAppBridge,
} from '@evenrealities/even_hub_sdk'

// One page for the whole app, two containers (U-03):
//   1. `capture`: full screen, empty, collects all input (isEventCapture).
//   2. `band`: one to three short lines low at the left edge (U-05). The centre of the
//      view stays clear, as in the click mockup.
// Text changes go through textContainerUpgrade. Only a change of frame or line count
// rebuilds the page. The alarm frame pulses 1 px ↔ 3 px once a second (F-22, U-04),
// which is one rebuild per second for at most ~2 minutes (up to ~4 when the position
// check sets it off far ahead of a slow arrival, D-08).

/** Brightness as in the mockup: LO = rest, MID = lists, HI = choices and alerts. */
export const LO = 2
export const MID = 3
export const HI = 4

export interface GlassView {
  /** 1–3 lines. */
  lines: string[]
  /** textColor 0–4. */
  bright: number
  /** Frame width in px: 0 none, 1 heads-up, 3 = alarm pulse peak. */
  frame: number
}

export type Gesture = 'tap' | 'up' | 'down' | 'long'

export const MENU = { endRide: 1, home: 2 } as const

/** Band geometry: left edge, bottom margin, width. Inner width = W − 2 × INSET = 324 px (text.ts). */
export const BAND = { x: 16, bottom: 14, w: 340, inset: 8, lineH: 27 }

const ID = { capture: 1, band: 2 } as const
const NAME = { capture: 'capture', band: 'band' } as const

let bridge: EvenAppBridge | null = null
let ready = false
let onGesture: (g: Gesture) => void = () => {}
let onMenu: (id: number) => void = () => {}

let shownShape = ''
let shownText = ''
let shownBright = -1
let wanted: GlassView | null = null
let busy = false
let refused = 0

/**
 * Under the dev server, `?link` holds each send back by the time the glasses took for one of
 * its kind on 2026-12-13 (workspace docs/even-hub/platform.md, Motion). The simulator takes
 * any send in about 15 ms, so without this it shows the alarm pulse far smoother than the
 * glasses will. A packed build contains none of it.
 */
const GLASSES_MS = { upgrade: 265, rebuild: 165 } as const
const slowLink = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('link')
const pace = (send: keyof typeof GLASSES_MS) => new Promise<void>(done => setTimeout(done, GLASSES_MS[send]))

const textOf = (v: GlassView) => v.lines.join('\n')
const shapeOf = (v: GlassView) => `${v.lines.length}|${v.frame}`

export function bandBox(v: GlassView) {
  const h = v.lines.length * BAND.lineH + 2 * BAND.inset
  return { x: BAND.x, y: 288 - BAND.bottom - h, w: BAND.w, h }
}

function page(v: GlassView) {
  const b = bandBox(v)
  return {
    containerTotalNum: 2,
    textObject: [
      new TextContainerProperty({
        xPosition: 0, yPosition: 0, width: 576, height: 288,
        borderWidth: 0, borderColor: 0, paddingLength: 0,
        containerID: ID.capture, containerName: NAME.capture,
        content: ' ', isEventCapture: 1, zOrderIndex: 1,
      }),
      new TextContainerProperty({
        xPosition: b.x, yPosition: b.y, width: b.w, height: b.h,
        borderWidth: v.frame, borderColor: v.frame ? 15 : 0, borderRadius: 0,
        // Padding shrinks by the frame width, so the text never moves when the frame pulses.
        paddingLength: BAND.inset - v.frame,
        containerID: ID.band, containerName: NAME.band,
        content: textOf(v), isEventCapture: 0, zOrderIndex: 2,
        textColor: v.bright,
      }),
    ],
    menuObject: new MenuContainerProperty({
      menuItems: [
        new MenuItemProperty({ itemName: 'End ride', itemID: MENU.endRide }),
        new MenuItemProperty({ itemName: 'Start screen', itemID: MENU.home }),
      ],
    }),
  }
}

/**
 * Connects to the Even app and draws the first view at once (R-01). Resolves null in a
 * plain browser, where the SDK object exists but no host answers.
 */
export async function initGlasses(
  first: GlassView,
  handlers: { gesture: (g: Gesture) => void; menu: (id: number) => void; status?: (connectType: string | undefined) => void },
): Promise<EvenAppBridge | null> {
  onGesture = handlers.gesture
  onMenu = handlers.menu
  const b = await Promise.race([waitForEvenAppBridge(), new Promise<null>(r => setTimeout(() => r(null), 2500))])
  if (!b) return null
  bridge = b
  b.onEvenHubEvent(onEvent)
  // B3: the connection to the glasses, now and whenever it changes. Wear state and battery are not read.
  const status = handlers.status
  if (status) {
    b.onDeviceStatusChanged(s => status(s?.connectType))
    void b.getDeviceInfo().then(info => status(info?.status?.connectType), () => {})
  }
  wanted = first
  const p = page(first)
  try {
    // The startup page exists once per session; after a hot reload it already does → rebuild.
    const created = await b.createStartUpPageContainer(new CreateStartUpPageContainer(p))
    ready = created === 0 || (await b.rebuildPageContainer(new RebuildPageContainer(p)))
  } catch (err) {
    console.info('My Stop: no glasses (browser preview?)', err)
    ready = false
  }
  if (!ready) return null
  shownShape = shapeOf(first)
  shownText = textOf(first)
  shownBright = first.bright
  console.info('My Stop: glasses ready')
  return b
}

export const glassesReady = () => ready

/** Shows a view. Calls never overlap; only the newest wanted view is sent. */
export function show(v: GlassView) {
  wanted = v
  if (ready && !busy) void flush()
}

async function flush() {
  busy = true
  try {
    while (wanted && bridge) {
      const v = wanted
      const text = textOf(v)
      const shape = shapeOf(v)
      if (shape === shownShape && text === shownText && v.bright === shownBright) break
      // A view the glasses refused does not count as shown: the next tick (≤ 1 s) sends it
      // again as a full rebuild, instead of leaving an old alert on the display.
      if (slowLink) await pace(shape !== shownShape ? 'rebuild' : 'upgrade')
      const ok = shape !== shownShape
        ? await bridge.rebuildPageContainer(new RebuildPageContainer(page(v)))
        : await bridge.textContainerUpgrade(
            new TextContainerUpgrade({ containerID: ID.band, containerName: NAME.band, content: text, textColor: v.bright }),
          )
      // Three refusals in a row are taken as "this host answers false", so it never ends in
      // a rebuild every second.
      if (!ok && ++refused <= 3) {
        console.warn('G2 update refused')
        shownShape = ''
        break
      }
      if (ok) refused = 0
      shownShape = shape
      shownText = text
      shownBright = v.bright
    }
  } catch (err) {
    console.warn('G2 send failed', err)
    shownShape = '' // force a rebuild next time
  } finally {
    busy = false
  }
}

/** Root page: double press opens the system exit dialog (R-20). */
export function exitDialog() {
  void bridge?.shutDownPageContainer(1)
}

// ───────── input ─────────
// Text capture: press and double press arrive on sysEvent, swipes as scroll limits on
// textEvent. Some hosts deliver everything on sysEvent, so both are read. A missing
// eventType inside an existing envelope means CLICK (protobuf drops zero values).

function typeOf(envelope?: { eventType?: OsEventTypeList }): OsEventTypeList | null {
  if (!envelope) return null
  return envelope.eventType ?? OsEventTypeList.CLICK_EVENT
}

let lastTap = 0

function onEvent(event: Parameters<Parameters<EvenAppBridge['onEvenHubEvent']>[0]>[0]) {
  const item = event.menuItemClickEvent?.itemID
  if (item !== undefined) return onMenu(item)
  if (event.sysEvent?.imuData) return
  const t = typeOf(event.textEvent)
  const s = typeOf(event.sysEvent)
  const is = (x: OsEventTypeList) => t === x || s === x
  if (is(OsEventTypeList.DOUBLE_CLICK_EVENT)) return exitDialog()
  if (is(OsEventTypeList.LONG_PRESS_EVENT)) return onGesture('long')
  if (is(OsEventTypeList.SCROLL_TOP_EVENT)) return onGesture('up')
  if (is(OsEventTypeList.SCROLL_BOTTOM_EVENT)) return onGesture('down')
  if (is(OsEventTypeList.CLICK_EVENT)) {
    // Guard against a host that reports one press on both envelopes.
    if (Date.now() - lastTap < 120) return
    lastTap = Date.now()
    onGesture('tap')
  }
}
