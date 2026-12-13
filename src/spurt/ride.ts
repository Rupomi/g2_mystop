import type { AccessStatus, LiveText, TripBar } from '../phoneview'

export const esc = (s: string | number) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/**
 * D3: the whole trip as one bar in the dark head of the ride: walks dashed, rides full, a
 * gap of 4 px at each change, the travelled part bright, a ring at "now" and the orange dot
 * (the end of the logo's route) at the end. Under it "Now" and "Next".
 */
export function progressBar(bar: TripBar) {
  const active = Math.max(0, bar.parts.findIndex(p => p.done < 1))
  const parts = bar.parts.map((p, i) => {
    const ring = i === active && bar.at < 1 ? `<b class="tbar__now" style="left:${(p.done * 100).toFixed(1)}%"></b>` : ''
    return `<span class="tbar__part tbar__part--${p.kind}" style="flex:${p.share.toFixed(4)} 1 0"><i style="width:${(p.done * 100).toFixed(1)}%"></i>${ring}</span>`
  })
  return `<div class="tbar">
    <div class="tbar__track" aria-hidden="true">${parts.join('')}<span class="tbar__end"></span></div>
    <dl class="tbar__text"><dt>Now</dt><dd>${esc(bar.now)}</dd>${bar.next ? `<dt>Next</dt><dd>${esc(bar.next)}</dd>` : ''}</dl>
  </div>`
}

const value = (n: number | string, approx = false) => `${approx ? '<i aria-label="about">~</i>' : ''}${esc(n)}<small>min</small>`

/** D2: on the way to a stop: one sentence, then walk, departure and buffer side by side. */
export function accessPanel(s: AccessStatus) {
  return `<div class="rpanel rpanel--${s.state}" role="status">
    <p class="rpanel__say">${esc(s.say)}${s.next ? `<span>${esc(s.next)}</span>` : ''}</p>
    <dl class="rpanel__vals">
      <div><dt>Walk</dt><dd>${value(s.walk)}</dd></div>
      <div><dt>${esc(s.leaves)}</dt><dd>${value(s.departs, s.approx)}${s.late ? `<b class="rpanel__late">+${s.late}</b>` : ''}</dd></div>
      <div class="rpanel__buffer"><dt>Buffer</dt><dd>${value(s.buffer)}</dd></div>
    </dl>
  </div>`
}

/** On board and at the alarm: the minutes large, the count and the next stop beside them. */
export function livePanel(text: LiveText | null) {
  if (!text) return ''
  const v = text.minutes === null ? '' : `<span class="rpanel__value">${value(text.minutes)}</span>`
  return `<div class="rpanel${text.alarm ? ' is-alarm' : ''}${text.soon ? ' is-soon' : ''}" role="status">
    <div class="rpanel__top"><div class="rpanel__text"><strong>${esc(text.title)}</strong><p>${esc(text.detail)}</p></div>${v}</div>
  </div>`
}
