// Screenshots of every phone and glasses state the demo can reach, for a before and after
// when the look changes. Needs the dev server (`npm run dev`); starts the simulator itself,
// once per state, and stops it again.
//
//   node scripts/shots.mjs [name …]      only these states; default: all
//   SHOTS_OUT=shots/before node scripts/shots.mjs
//
// Runs at simulator speed, not at the pace of the glasses: it checks layout, not motion.

import { spawn, execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'

const APP = process.env.SHOTS_APP ?? 'http://localhost:5186'
const PORT = Number(process.env.SHOTS_PORT ?? 9897)
const OUT = process.env.SHOTS_OUT ?? 'shots'
const API = `http://127.0.0.1:${PORT}/api`

/** `phases`: one pair of screenshots as each ride phase is logged, in this order. */
const STATES = [
  { name: 'start', query: 'demo=1' },
  { name: 'start-first-visit', query: 'demo=1&fresh=1' },
  { name: 'departures', query: 'demo=1&scr=deps' },
  { name: 'settings', query: 'demo=1&scr=settings' },
  { name: 'favorite', query: 'demo=1&scr=fav' },
  { name: 'plan', query: 'demo=1&scr=plan' },
  { name: 'exit', query: 'demo=1&scr=exit' },
  { name: 'ride', query: 'demo=1&scr=ride&at=07:44', phases: ['access', 'ride', 'warn', 'alarm', 'arrived'] },
  { name: 'ride-tone-on', query: 'demo=1&scr=ride&at=07:44&tone=1', phases: ['access'] },
  { name: 'ride-short-hop', query: 'demo=1&scr=ride&at=07:44&short=1', phases: ['warn', 'alarm'] },
  { name: 'ride-glasses-off', query: 'demo=1&scr=ride&at=07:44&glasses=off', phases: ['access'] },
  { name: 'ride-glasses-off-tone', query: 'demo=1&scr=ride&at=07:44&glasses=off&tone=1', phases: ['access'] },
  { name: 'ride-long-name', query: 'demo=1&scr=ride&at=07:44&long=1', phases: ['access', 'alarm'] },
  { name: 'ride-timetable', query: 'demo=1&scr=ride&at=07:44&timetable=1', phases: ['warn', 'alarm'] },
]

const get = async path => {
  const r = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(5000) })
  if (!r.ok) throw new Error(`${path}: ${r.status}`)
  return r
}

async function until(what, test, ms) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try {
      if (await test()) return
    } catch { /* not up yet */ }
    await sleep(500)
  }
  throw new Error(`Timed out waiting for ${what}`)
}

const consoleText = async () => (await get('/console')).text()

async function shoot(name) {
  for (const [view, file] of [['glasses', `${name}-glasses.png`], ['webview', `${name}-phone.png`]]) {
    await writeFile(`${OUT}/${file}`, Buffer.from(await (await get(`/screenshot/${view}`)).arrayBuffer()))
  }
  console.log(`  ${name}`)
}

function stop(child) {
  if (child.exitCode !== null) return
  // The npx wrapper does not pass a kill on to the simulator on Windows, so take the whole tree.
  if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else child.kill()
}

async function run(state) {
  console.log(state.name)
  // One command string with the address quoted: an unquoted "&" would end the command in cmd.exe.
  const child = spawn(`npx evenhub-simulator "${APP}/?${state.query}" --automation-port ${PORT}`, { shell: true, stdio: 'ignore' })
  try {
    await until('the simulator', async () => (await (await get('/ping')).text()) === 'pong', 30_000)
    await until('the glasses page', async () => (await consoleText()).includes('My Stop: glasses ready'), 30_000)
    if (!state.phases) {
      await sleep(2500) // nearby stops, departures and fonts
      return await shoot(state.name)
    }
    for (const phase of state.phases) {
      // 6× demo time: a whole ride takes about two minutes.
      await until(`phase ${phase}`, async () => (await consoleText()).includes(`My Stop: phase ${phase}`), 180_000)
      await sleep(1200) // one tick, so glasses and phone both show the phase
      await shoot(`${state.name}-${phase}`)
    }
  } finally {
    stop(child)
    await sleep(1000)
  }
}

const wanted = process.argv.slice(2)
const unknown = wanted.filter(n => !STATES.some(s => s.name === n))
if (unknown.length) {
  console.error(`Unknown state: ${unknown.join(', ')}. Known: ${STATES.map(s => s.name).join(', ')}`)
  process.exit(1)
}
try {
  await fetch(APP, { signal: AbortSignal.timeout(3000) })
} catch {
  console.error(`No dev server at ${APP}. Start it with "npm run dev".`)
  process.exit(1)
}
await mkdir(OUT, { recursive: true })
let failed = 0
for (const state of STATES.filter(s => !wanted.length || wanted.includes(s.name))) {
  try {
    await run(state)
  } catch (err) {
    failed++
    console.error(`  ${state.name}: ${err.message}`)
  }
}
console.log(failed ? `${failed} state(s) failed` : `Saved to ${OUT}/`)
process.exit(failed ? 1 : 0)
