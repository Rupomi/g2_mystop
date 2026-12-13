import type { LiveText, RouteLabel, RouteLine } from '../phoneview'

export const esc = (s: string | number) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** Share of the line that the dotted walk to the first stop takes. */
const WALK = 0.16

const name = (l: RouteLabel, more = '', style = '') =>
  `<span class="sp-route__name${l.strong ? ' is-strong' : ''}${more}"${style ? ` style="${style}"` : ''}>${esc(l.text)}</span>`

/**
 * The names under the line. The first starts under the first mark and the exit ends under its
 * dot. The name of the position starts at its ring up to the middle of the line and ends there
 * beyond it, so it always grows into the longer side.
 */
function routeNames(line: RouteLine, share: (stop: number) => number) {
  const exit = line.stops.length - 1
  const you = line.labels.find(l => l.at === 'you')
  const board = line.labels.find(l => l.at === 0)
  const here = line.labels.find(l => typeof l.at === 'number' && l.at > 0 && l.at < exit)
  const last = line.labels.find(l => l.at === exit && exit > 0)
  const out: string[] = []
  if (you) out.push(name(you, ' is-you', `--at:${WALK}`))
  if (here) {
    const at = share(here.at as number)
    const end = at > 0.5
    out.push(`<span class="sp-route__lead${end ? ' is-end' : ''}" style="--at:${at.toFixed(4)}">${board ? name(board) : ''}${end ? name(here, ' is-here') : ''}</span>`)
    if (!end) out.push(name(here, ' is-here'))
  } else if (board) out.push(name(board))
  if (last) out.push(name(last, ' is-exit'))
  return `<div class="sp-route__names">${out.join('')}</div>`
}

/** The current leg as a line: stops as dots, the travelled part strong, the rider as a ring, the exit as the orange dot. */
function routeLine(line: RouteLine) {
  const exit = line.stops.length - 1
  const from = line.walking ? WALK : 0
  const share = (stop: number) => (exit ? from + ((1 - from) * stop) / exit : 1)
  const pct = (stop: number) => `${(share(stop) * 100).toFixed(2)}%`
  const marks: string[] = []
  if (line.walking) marks.push(`<i class="sp-route__walk" style="width:${from * 100}%"></i>`)
  marks.push(`<i class="sp-route__rail" style="left:${from * 100}%"></i>`)
  const position = line.position
  if (position) marks.push(`<i class="sp-route__done" style="left:${from * 100}%;width:${((share(position) - from) * 100).toFixed(2)}%"></i>`)
  for (let stop = 0; stop < exit; stop++) {
    marks.push(`<i class="sp-route__stop${position !== null && stop <= position ? ' is-done' : ''}" style="left:${pct(stop)}"></i>`)
  }
  marks.push('<i class="sp-route__exit"></i>')
  if (position !== null) marks.push(`<i class="sp-route__here" style="left:${pct(position)}"></i>`)
  return `<div class="sp-route" aria-hidden="true"><div class="sp-route__line">${marks.join('')}</div>${routeNames(line, share)}</div>`
}

/**
 * The live block in the dark head of the ride screen: two lines of text with the minutes beside
 * them, over the route line. In the alarm the title takes the size of the minutes.
 */
export function liveBlock(text: LiveText | null, line: RouteLine, link: string | null = null) {
  if (!text) return ''
  const value = text.minutes === null ? '' : `<span class="sp-ride__value">${text.minutes}<small>min</small></span>`
  return `<div class="sp-ride${text.alarm ? ' is-alarm' : ''}${text.soon ? ' is-soon' : ''}">
    <div class="sp-ride__top"><div class="sp-ride__text"><strong class="sp-ride__title">${esc(text.title)}</strong><p>${esc(text.detail)}</p></div>${value}</div>
    ${routeLine(line)}
    ${link ? `<p class="sp-ride__link">${esc(link)}</p>` : ''}
  </div>`
}
