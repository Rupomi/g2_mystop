// The app's clock. Live it is Date.now(); in demo mode it runs faster from the moment
// the demo started, so a whole ride fits into two minutes at the desk.

let t0 = 0
let start = 0
let speed = 1

/** Runs the clock `factor` times fast; `from` (epoch ms) moves its start, e.g. to 07:40 for screenshots. */
export function setSpeed(factor: number, from?: number) {
  t0 = Date.now()
  start = from ?? t0
  speed = factor
}

export const now = () => (speed === 1 ? Date.now() : start + (Date.now() - t0) * speed)

/** Real milliseconds until clock time `t`. */
export const realDelay = (t: number) => Math.max(0, (t - now()) / speed)

export const isAccelerated = () => speed !== 1

/** Clock seconds per real second. */
export const clockRate = () => speed
