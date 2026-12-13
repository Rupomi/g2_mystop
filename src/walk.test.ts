import { describe, expect, it } from 'vitest'
import type { Step } from './model'
import { changeHint, decodePolyline, metres, moves, turnWord, walkAt } from './walk'

const step = (street: string, pts: [number, number][], dir = 'CONTINUE', lv: [number, number] = [0, 0], m?: number): Step => ({
  dir, street, lv, pts,
  m: m ?? pts.slice(1).reduce((n, q, i) => n + Math.hypot((q[0] - pts[i][0]) * 111_200, (q[1] - pts[i][1]) * 68_000), 0),
})

// South 33 m, east 54 m (Limmerstraße), south 90 m (Am Küchengarten): a left and a right turn.
const P: [number, number][] = [[52.3702, 9.715], [52.3699, 9.715], [52.3699, 9.7158], [52.3691, 9.716]]

describe('walk step by step (F-35)', () => {
  it('decodes polylines', () => {
    // Google's example, precision 5.
    expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@', 5)).toEqual([[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]])
  })

  it('works out the turns from the shape of the way', () => {
    expect(turnWord(180, 90)).toBe('Left')
    expect(turnWord(90, 170)).toBe('Right')
    expect(turnWord(0, 10)).toBe('Straight on')
    expect(turnWord(0, -40)).toBe('Slight left')
    expect(turnWord(null, 10)).toBe('Go on')
  })

  it('one move per street; short bits melt into the piece before', () => {
    const ms = moves([
      step('', [P[0], P[1]]),
      step('Limmerstraße', [P[1], P[2]]),
      step('', [P[2], [52.36989, 9.71581]], 'CONTINUE', [0, 0], 3),
      step('Am Küchengarten', [[52.36989, 9.71581], P[3]]),
    ])
    expect(ms.map(m => m.say)).toEqual(['Start', 'Left · Limmerstraße', 'Right · Am Küchengarten'])
  })

  it('stairs and lifts are moves of their own and take up the short way after them', () => {
    const ms = moves([
      step('', [[52.3751, 9.7337], [52.3752, 9.734]]),
      step('', [[52.3752, 9.734], [52.3753, 9.7341]], 'STAIRS', [0, -1], 12),
      step('', [[52.3753, 9.7341], [52.3756, 9.7345]], 'CONTINUE', [-1, -1], 40),
      step('', [], 'ELEVATOR', [-1, 0], 0),
    ])
    expect(ms.map(m => [m.say, m.m])).toEqual([['Start', 23], ['Stairs down', 52], ['Lift up', 0]])
    expect(changeHint(ms)).toBe('Stairs down · then Lift up')
    expect(changeHint(moves([step('A', [P[0], P[1]])]))).toBe('')
  })

  it('finds the move the rider is on and the metres left on it', () => {
    const ms = moves([step('', [P[0], P[1]]), step('Limmerstraße', [P[1], P[2]]), step('Am Küchengarten', [P[2], P[3]])])
    expect(walkAt(ms, null)).toEqual({ i: 0, left: ms[0].m, off: 0 })
    // Halfway along Limmerstraße.
    const at = walkAt(ms, { lat: 52.3699, lon: 9.7154 })!
    expect(at.i).toBe(1)
    expect(at.left).toBeGreaterThan(20)
    expect(at.left).toBeLessThan(35)
    expect(at.off).toBe(0)
    expect(walkAt([], null)).toBeNull()
  })

  it('rounds metres the way they are said', () => {
    expect(metres(123)).toBe('120 m')
    expect(metres(47)).toBe('45 m')
    expect(metres(1)).toBe('5 m')
  })
})
