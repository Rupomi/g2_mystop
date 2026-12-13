import { describe, expect, it } from 'vitest'
import type { Departure, Trip } from './model'
import {
  byStop, departureList, departureRows, exitChoices, exitList, favoriteList, GESTURES, glassesLine, homeSections, homeTagline, homeVisit, lastRide, LIABILITY_TEXT, liveText,
  PRIVACY_TEXT, RECENT_ARRIVAL, rideNoticeText, routeLine, settingsSummary, SOURCES_TEXT, startBar, toneTestNote, updatedLine,
} from './phoneview'
import { progressOf, rideState, type Receipt, type Ride } from './ride'

const MIN = 60_000
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 14, h, m, s).getTime()
const stop = (name: string) => ({ id: name, name, lat: 0, lon: 0 })

/** Bus 700 from Am Küchengarten at 07:47, a stop every 2 min, Steintor at 07:53. */
function trip(): Trip {
  const calls = ['Am Küchengarten', 'Schwarzer Bär', 'Goetheplatz', 'Steintor'].map((name, i) => ({
    stop: stop(name), arr: at(7, 47 + i * 2), dep: at(7, 47 + i * 2), track: '1',
  }))
  return { tripId: '1', line: 'Bus 700', mode: 'BUS', realtime: true, headsign: 'Steintor', calls }
}

function ride(t: number, extra: Partial<Ride> = {}): Ride {
  return { legs: [{ kind: 'ride', trip: trip(), boardIdx: 0, exitIdx: 3 }], dest: 'Steintor', startedAt: at(7, 44), fetchedAt: [t], confirmed: [], walkMin: 2, ...extra }
}

function live(t: number, extra: Partial<Ride> = {}) {
  const r = ride(t, extra)
  const v = rideState(r, t)
  const text = liveText(r, v.phase, progressOf(r, v, t), t, false)
  expect(JSON.stringify(text)).not.toContain('·')
  return { phase: v.phase.k, text }
}

describe('liveText', () => {
  it('names the departure and the way to the stop before boarding', () => {
    expect(live(at(7, 44))).toEqual({
      phase: 'access',
      text: { title: 'Bus 700 leaves at 07:47', minutes: 3, alarm: false, detail: 'Walk 2 min to Am Küchengarten, Bay 1' },
    })
    expect(live(at(7, 44), { walkMin: undefined }).text?.detail).toBe('From Bay 1')
    expect(live(at(7, 47) - 20_000).text).toMatchObject({ title: 'Bus 700 leaves at 07:47', minutes: 0 })
  })

  it('counts stops and minutes on board without repeating the destination', () => {
    expect(live(at(7, 48))).toEqual({
      phase: 'ride',
      text: { title: '3 stops to go', minutes: 5, alarm: false, detail: 'Arrives 07:53' },
    })
    expect(live(at(7, 49, 30))).toEqual({
      phase: 'ride',
      text: { title: '2 stops to go', minutes: 4, alarm: false, detail: 'Arrives 07:53' },
    })
  })

  it('says "Get off soon" where the alarm rests on the timetable alone (C6)', () => {
    const t = at(7, 52, 30)
    const r = ride(t)
    r.legs[0].trip.realtime = false
    const v = rideState(r, t)
    expect(v.soon).toBe(true)
    expect(liveText(r, v.phase, progressOf(r, v, t), t, false, v.soon)).toEqual({ title: 'Get off soon', minutes: null, alarm: true, soon: true, detail: 'Arrives 07:53' })
  })

  it('says to get off next one stop ahead', () => {
    expect(live(at(7, 51, 10))).toEqual({
      phase: 'warn',
      text: { title: '1 stop to go', minutes: 2, alarm: false, detail: 'Get off next, arrives 07:53' },
    })
  })

  it('puts "Get off now" in the place of the minutes during the alarm', () => {
    expect(live(at(7, 52, 30))).toEqual({
      phase: 'alarm',
      text: { title: 'Get off now', minutes: null, alarm: true, detail: 'Arrives 07:53' },
    })
  })

  it('names the next line when a change follows', () => {
    const r = ride(at(7, 48))
    const next: Trip = { ...trip(), tripId: '2', line: 'Tram 4', calls: ['Steintor', 'Kröpcke'].map((name, i) => ({ stop: stop(name), arr: at(7, 58 + i * 2), dep: at(7, 58 + i * 2) })) }
    r.legs.push({ kind: 'ride', trip: next, boardIdx: 0, exitIdx: 1 })
    r.fetchedAt.push(at(7, 48))
    const v = rideState(r, at(7, 48))
    expect(liveText(r, v.phase, progressOf(r, v, at(7, 48)), at(7, 48), false)?.detail).toBe('Arrives 07:53, then Tram 4')
  })

  it('has nothing to say after arrival', () => {
    expect(live(at(8, 30)).text).toBeNull()
  })
})

describe('routeLine', () => {
  const line = (t: number, extra: Partial<Ride> = {}) => {
    const r = ride(t, extra)
    const v = rideState(r, t)
    return { phase: v.phase.k, ...routeLine(r, v.phase, progressOf(r, v, t)) }
  }

  it('has travelled nothing while walking to the stop, and starts at "You"', () => {
    const l = line(at(7, 44))
    expect(l.stops).toEqual(['Am Küchengarten', 'Schwarzer Bär', 'Goetheplatz', 'Steintor'])
    expect(l).toMatchObject({ walking: true, position: null })
    expect(l.labels).toEqual([
      { text: 'You', at: 'you', strong: false },
      { text: 'Am Küchengarten', at: 0, strong: false },
      { text: 'Steintor', at: 3, strong: true },
    ])
  })

  it('stands at the boarding stop when there is no walk', () => {
    const l = line(at(7, 44), { walkMin: undefined })
    expect(l).toMatchObject({ walking: false, position: 0 })
    expect(l.labels).toEqual([
      { text: 'Am Küchengarten', at: 0, strong: true },
      { text: 'Steintor', at: 3, strong: true },
    ])
  })

  it('names boarding, the stop just left and the exit on board', () => {
    const l = line(at(7, 51, 10))
    expect(l).toMatchObject({ phase: 'warn', position: 2 })
    expect(l.labels).toEqual([
      { text: 'Am Küchengarten', at: 0, strong: false },
      { text: 'Goetheplatz', at: 2, strong: true },
      { text: 'Steintor', at: 3, strong: true },
    ])
  })

  it('drops the boarding stop when the name of the position would run into it', () => {
    const l = line(at(7, 49, 10))
    expect(l).toMatchObject({ position: 1 })
    expect(l.labels).toEqual([
      { text: 'Schwarzer Bär', at: 1, strong: true },
      { text: 'Steintor', at: 3, strong: true },
    ])
  })

  it('stands between the last stop and the exit during the alarm, before and after the arrival', () => {
    for (const t of [at(7, 52, 30), at(7, 53, 20)]) {
      const l = line(t)
      expect(l).toMatchObject({ phase: 'alarm', position: 2.5 })
      expect(l.labels).toEqual([
        { text: 'Am Küchengarten', at: 0, strong: false },
        { text: 'Steintor', at: 3, strong: true },
      ])
    }
  })
})

describe('rideNoticeText', () => {
  it('says that the phone stays silent, in one sentence, with the way to turn the tone on', () => {
    expect(rideNoticeText('silent')).toEqual({ title: 'Phone stays silent', text: 'Only the glasses will show “Get off”.', button: 'Turn on tone', action: 'tone', tone: 'warning' })
  })

  it('offers to allow a blocked tone', () => {
    expect(rideNoticeText('blocked')).toEqual({ title: 'Tone blocked', text: 'Tap once so the phone may beep.', button: 'Allow tone', action: 'allow', tone: 'warning' })
  })

  it('has no button where the phone cannot beep, and nothing when the tone works', () => {
    expect(rideNoticeText('unsupported')).toEqual({ title: "This phone can't beep here", text: '', button: null, action: null, tone: 'warning' })
    expect(rideNoticeText('ok')).toBeNull()
  })

  it('says that the glasses are disconnected, with what the phone can still do (B3)', () => {
    const gone = { title: 'Glasses disconnected', text: 'Your stop alert will not show.', tone: 'danger' }
    expect(rideNoticeText('lost-silent')).toEqual({ ...gone, button: 'Turn on tone', action: 'tone' })
    expect(rideNoticeText('lost-blocked')).toEqual({ ...gone, button: 'Allow tone', action: 'allow' })
    expect(rideNoticeText('lost-unsupported')).toEqual({ ...gone, button: null, action: null })
    expect(rideNoticeText('lost')).toEqual({ ...gone, text: 'The phone beeps instead.', button: null, action: null })
  })

  it('names a connected pair of glasses and stays silent otherwise', () => {
    expect(glassesLine('connected')).toBe('Glasses connected')
    expect(glassesLine('disconnected')).toBeNull()
    expect(glassesLine('unknown')).toBeNull()
  })
})

describe('updatedLine', () => {
  it('gives the time of the last update of the current leg and nothing else', () => {
    expect(updatedLine(ride(at(7, 51)), 0)).toBe('Updated 07:51')
    expect(updatedLine(ride(at(7, 51), { fetchedAt: [] }), 0)).toBe('Updated 07:44')
  })
})

describe('departures', () => {
  const dep = (line: string, from: string, time: number, more: Partial<Departure> = {}): Departure =>
    ({ tripId: line, line, headsign: 'Hauptbahnhof/ZOB', stop: stop(from), dep: time, schedDep: time, mode: 'BUS', realtime: true, ...more })
  const deps = [
    dep('Bus 700', 'Am Küchengarten', at(7, 47), { track: '1', walkM: 150 }),
    dep('Tram 10', 'Küchengarten', at(7, 48), { mode: 'TRAM', realtime: false, walkM: 300 }),
    dep('Bus 120', 'Am Küchengarten', at(7, 52), { walkM: 150, wheelchair: false }),
  ]

  it('gives each row what the line needs, with its place in the list', () => {
    const rows = departureRows(deps, at(7, 44))
    expect(rows[0]).toEqual({
      index: 0, line: 'Bus 700', headsign: 'Hauptbahnhof/ZOB', mode: 'BUS', stop: 'Am Küchengarten', stopId: 'Am Küchengarten',
      walkM: 150, time: at(7, 47), track: '1', minutes: 3, live: true, wheelchair: undefined,
    })
    expect(rows[1]).toMatchObject({ index: 1, live: false, minutes: 4, track: undefined })
    expect(rows[2]).toMatchObject({ index: 2, wheelchair: false, minutes: 8 })
  })

  it('groups by stop, soonest stop first, and keeps the order inside a stop', () => {
    const groups = byStop(departureRows(deps, at(7, 44)))
    expect(groups.map(g => [g.stop, g.walkM, g.rows.map(r => r.index)])).toEqual([
      ['Am Küchengarten', 150, [0, 2]],
      ['Küchengarten', 300, [1]],
    ])
  })

  const list = (d: Departure[], wheelchair = false) => departureList(d, at(7, 44), { walkMin: m => Math.round(m / 75), wheelchair })

  it('lists each stop with its walk, nearest first, and the minutes of each departure (B1)', () => {
    const far = dep('Tram 9', 'Schwarzer Bär', at(7, 45), { mode: 'TRAM', walkM: 450 })
    const l = list([far, ...deps])
    expect(l.groups.map(g => [g.stop, g.walk])).toEqual([['Am Küchengarten', '2 min walk'], ['Küchengarten', '4 min walk'], ['Schwarzer Bär', '6 min walk']])
    expect(l.groups[0].rows).toEqual([
      { index: 1, line: 'Bus 700', mode: 'BUS', headsign: 'Hauptbahnhof/ZOB', detail: '07:47, Bay 1', minutes: 3, timetable: false },
      { index: 3, line: 'Bus 120', mode: 'BUS', headsign: 'Hauptbahnhof/ZOB', detail: '07:52', minutes: 8, timetable: false },
    ])
  })

  it('puts the stop with the earlier departure first when the walk is the same or unknown', () => {
    const l = list([dep('Bus 100', 'B', at(7, 50)), dep('Bus 200', 'A', at(7, 46)), dep('Bus 300', 'B', at(7, 45))])
    expect(l.groups.map(g => [g.stop, g.walk, g.rows.map(r => r.line)])).toEqual([['B', undefined, ['Bus 300', 'Bus 100']], ['A', undefined, ['Bus 200']]])
  })

  it('marks timetable times and explains the mark only when one is shown', () => {
    const l = list(deps)
    expect(l.groups[1].rows[0]).toMatchObject({ line: 'Tram 10', timetable: true, detail: '07:48' })
    expect(l.legend).toBe('~ timetable only')
    expect(list([deps[0]]).legend).toBeUndefined()
  })

  it('says whether there is room for a wheelchair only with the setting on', () => {
    expect(list(deps, true).groups[0].rows[1].detail).toBe('07:52, no wheelchair space')
    expect(list([dep('Bus 1', 'A', at(7, 47), { track: '2', wheelchair: true })], true).groups[0].rows[0].detail).toBe('07:47, Bay 2, wheelchair space')
    expect(JSON.stringify(list(deps, true))).not.toContain('·')
  })
})

describe('exitChoices', () => {
  it('lists the stops after boarding with their time and count', () => {
    const c = exitChoices(trip(), 0)
    expect(c.from).toEqual({ name: 'Am Küchengarten', time: at(7, 47), track: '1' })
    expect(c.stops).toEqual([
      { index: 0, name: 'Schwarzer Bär', time: at(7, 49), count: 1 },
      { index: 1, name: 'Goetheplatz', time: at(7, 51), count: 2 },
      { index: 2, name: 'Steintor', time: at(7, 53), count: 3 },
    ])
    expect(exitChoices(trip(), 2).stops).toEqual([{ index: 0, name: 'Steintor', time: at(7, 53), count: 1 }])
  })
})

describe('start page', () => {
  const receipt = (end: number): Receipt => ({ dest: 'Steintor', start: end - 6 * MIN, end, min: 6, hints: [], inputs: 0 })

  it('tells a first visit from a returning rider and from one who just arrived', () => {
    const now = at(8, 0)
    expect(homeVisit({ favorites: 0, receipt: null, now })).toBe('first')
    expect(homeVisit({ favorites: 2, receipt: null, now })).toBe('returning')
    expect(homeVisit({ favorites: 0, receipt: receipt(now - RECENT_ARRIVAL - 1), now })).toBe('returning')
    expect(homeVisit({ favorites: 0, receipt: receipt(now - RECENT_ARRIVAL), now })).toBe('arrived')
  })

  it('sums up the settings in one line', () => {
    expect(settingsSummary({ wheelchair: false, tone: false })).toBe('Wheelchair off, tone off')
    expect(settingsSummary({ wheelchair: true, tone: true })).toBe('Wheelchair on, tone on')
  })
})

describe('Paket 3', () => {
  const receipt = (more: Partial<Receipt> = {}): Receipt => ({ dest: 'Work', start: at(7, 47), end: at(7, 52, 20), min: 6, hints: [], inputs: 0, ...more })

  it('orders the start page by who opens it (B7)', () => {
    expect(homeSections('first')).toEqual(['how', 'quick', 'favorites', 'settings'])
    expect(homeSections('arrived')).toEqual(['last', 'quick', 'favorites', 'settings', 'how'])
    expect(homeSections('returning')).toEqual(['quick', 'favorites', 'last', 'settings', 'how'])
    expect(homeTagline('first')).toBe('Tells you one stop ahead.')
    expect(homeTagline('arrived')).toBeUndefined()
    expect(homeTagline('returning')).toBeUndefined()
  })

  it('says the last ride in one row, with every line ridden', () => {
    expect(lastRide(receipt({ stop: 'Steintor', lines: ['Bus 700'] }))).toEqual({ title: 'Arrived at Steintor, 07:52', detail: 'Bus 700, 6 min' })
    expect(lastRide(receipt({ stop: 'Messe/Ost', lines: ['Bus 700', 'Line 6'], min: 31 })).detail).toBe('Bus 700, Line 6, 31 min')
    // A receipt stored before the stop and the lines were kept.
    expect(lastRide(receipt())).toEqual({ title: 'Arrived at Work, 07:52', detail: '6 min' })
  })

  it('shows a favorite as its name and destination, and where to add one (B6)', () => {
    const fav = (i: number) => ({ id: `f${i}`, name: `Fav ${i}`, dest: { name: `Stop ${i}` } })
    expect(favoriteList([])).toEqual({ head: undefined, rows: [], empty: 'No favorites yet.', addRow: false, addBar: true, full: undefined })
    const two = favoriteList([fav(1), fav(2)])
    expect(two).toMatchObject({ head: undefined, empty: undefined, addRow: true, addBar: false, full: undefined })
    expect(two.rows[0]).toEqual({ id: 'f1', title: 'Fav 1', detail: 'Stop 1' })
    expect(favoriteList([1, 2, 3, 4, 5, 6].map(fav))).toMatchObject({ head: '6 of 6', addRow: false, addBar: false, full: '6 favorites at most. Delete one to make room.' })
  })

  it('lists the exit choice as a line from where the rider boards (B5)', () => {
    const l = exitList(trip(), 0)
    expect(l.from).toEqual({ time: at(7, 47), name: 'Am Küchengarten', detail: 'You board here, Bay 1' })
    expect(l.stops).toEqual([
      { index: 0, time: at(7, 49), name: 'Schwarzer Bär', detail: '1 stop' },
      { index: 1, time: at(7, 51), name: 'Goetheplatz', detail: '2 stops' },
      { index: 2, time: at(7, 53), name: 'Steintor', detail: '3 stops' },
    ])
    const t = trip()
    t.calls[0].track = undefined
    expect(exitList(t, 0).from.detail).toBe('You board here')
  })

  it('says why a connection cannot be started (B9)', () => {
    expect(startBar('loading')).toEqual({ ready: false, hint: 'Finding the next connection…' })
    expect(startBar(null)).toEqual({ ready: false, hint: 'Finding the next connection…' })
    expect(startBar('error')).toEqual({ ready: false, hint: 'No connection to the timetable service' })
    expect(startBar({ k: 'nolocation' })).toEqual({ ready: false, hint: 'Turn on location or pick a start stop' })
    expect(startBar({ k: 'walk', min: 4, via: 'location' })).toEqual({ ready: false, hint: 'You can walk there' })
    expect(startBar({ k: 'none', via: 'location' })).toEqual({ ready: false, hint: 'No connection found' })
    expect(startBar({ k: 'ok', journeys: [], via: 'location' } as never)).toEqual({ ready: true, hint: '' })
  })

  it('keeps the new texts free of separators', () => {
    const all = JSON.stringify([GESTURES, PRIVACY_TEXT, SOURCES_TEXT, LIABILITY_TEXT, toneTestNote(null), toneTestNote('waiting'), lastRide(receipt({ lines: ['A', 'B'] })), favoriteList([]), exitList(trip(), 0)])
    expect(all).not.toContain('·')
    expect(toneTestNote(null)).toBe('Lock the phone after the tap. Three beeps mean it works.')
  })
})
