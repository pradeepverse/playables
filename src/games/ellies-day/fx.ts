/**
 * Particles (emoji, soap bubbles, drops) animated with the Web Animations API
 * straight on a layer element, so a burst of 20 never re-renders React.
 * The layer must be an empty, position:absolute/relative element that React
 * never renders children into.
 */

const MAX = 70
export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

type BurstOpts = {
  /** One emoji, a list to pick from, or 'bubble' for a drawn soap bubble. */
  emoji: string | string[]
  count?: number
  /** How far they fly, in px. */
  spread?: number
  /** Font size in px. */
  size?: number
  /** Extra upward lift (px); negative falls. */
  lift?: number
  /** How far they drop at the end (px). */
  gravity?: number
  duration?: number
}

function make(layer: HTMLElement, x: number, y: number, emoji: string, size: number): HTMLElement {
  const el = document.createElement('span')
  if (emoji === 'bubble') {
    el.className = 'fx fx--bubble'
    el.style.width = el.style.height = `${size}px`
  } else {
    el.className = 'fx'
    el.textContent = emoji
    el.style.fontSize = `${size}px`
  }
  el.style.left = `${x - size / 2}px`
  el.style.top = `${y - size / 2}px`
  layer.appendChild(el)
  return el
}

const pickOne = (e: string | string[]) => (Array.isArray(e) ? e[Math.floor(Math.random() * e.length)] : e)

/** Converts page coordinates to the layer's own coordinates. */
export function local(layer: HTMLElement, clientX: number, clientY: number) {
  const r = layer.getBoundingClientRect()
  return { x: clientX - r.left, y: clientY - r.top }
}

/** Center of an element, in the layer's coordinates. */
export function centerOf(layer: HTMLElement, el: Element | null | undefined) {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return local(layer, r.left + r.width / 2, r.top + r.height / 2)
}

/** A burst flying out in all directions from (x, y), in layer coordinates. */
export function burst(layer: HTMLElement | null, x: number, y: number, o: BurstOpts) {
  if (!layer) return
  const calm = reducedMotion()
  const count = Math.min(calm ? 3 : (o.count ?? 10), MAX - layer.childElementCount)
  const spread = o.spread ?? 110
  const duration = o.duration ?? 900
  for (let i = 0; i < count; i++) {
    const size = (o.size ?? 34) * (0.75 + Math.random() * 0.5)
    const el = make(layer, x, y, pickOne(o.emoji), size)
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.6
    const d = spread * (0.55 + Math.random() * 0.45)
    const dx = Math.cos(a) * d
    const dy = Math.sin(a) * d - (o.lift ?? 30)
    const g = o.gravity ?? 40
    el.animate(
      [
        { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${(Math.random() - 0.5) * 60}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx * 1.1}px,${dy + g}px) scale(.85) rotate(${(Math.random() - 0.5) * 90}deg)`, opacity: 0 },
      ],
      { duration: duration * (0.85 + Math.random() * 0.3), easing: 'cubic-bezier(.2,.75,.35,1)' },
    ).onfinish = () => el.remove()
  }
}

/** Things that float up and sway (bubbles, hearts, Z's). */
export function floatUp(layer: HTMLElement | null, x: number, y: number, o: BurstOpts & { rise?: number; drift?: number }) {
  if (!layer) return
  const count = Math.min(reducedMotion() ? 1 : (o.count ?? 1), MAX - layer.childElementCount)
  for (let i = 0; i < count; i++) {
    const size = (o.size ?? 34) * (0.7 + Math.random() * 0.6)
    const sx = x + (Math.random() - 0.5) * (o.spread ?? 30)
    const el = make(layer, sx, y, pickOne(o.emoji), size)
    const rise = (o.rise ?? 260) * (0.7 + Math.random() * 0.5)
    const sway = (o.drift ?? 30) * (Math.random() < 0.5 ? -1 : 1)
    el.animate(
      [
        { transform: 'translate(0,0) scale(.3)', opacity: 0 },
        { transform: `translate(${sway * 0.5}px,${-rise * 0.2}px) scale(1)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${-sway * 0.5}px,${-rise * 0.6}px) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${sway}px,${-rise}px) scale(1.05)`, opacity: 0 },
      ],
      { duration: (o.duration ?? 2600) * (0.8 + Math.random() * 0.4), easing: 'ease-out', delay: i * 90 },
    ).onfinish = () => el.remove()
  }
}

/** Drops falling from the top of the layer (a shower). */
export function rain(layer: HTMLElement | null, count = 30, emoji: string | string[] = '💧') {
  if (!layer) return
  const w = layer.clientWidth
  const h = layer.clientHeight
  const n = Math.min(reducedMotion() ? 6 : count, MAX - layer.childElementCount)
  for (let i = 0; i < n; i++) {
    const el = make(layer, Math.random() * w, -40, pickOne(emoji), 24 + Math.random() * 18)
    el.animate(
      [
        { transform: 'translate(0,0)', opacity: 0.95 },
        { transform: `translate(${(Math.random() - 0.5) * 60}px,${h + 80}px)`, opacity: 0.8 },
      ],
      { duration: 900 + Math.random() * 900, delay: Math.random() * 900, easing: 'cubic-bezier(.5,0,1,1)', fill: 'backwards' },
    ).onfinish = () => el.remove()
  }
}

/** A quick squash-and-stretch on any element (a tap reaction). */
export function boop(el: Element | null | undefined, strength = 1) {
  if (!el || reducedMotion()) return
  const s = 0.12 * strength
  el.animate(
    [
      { transform: 'scale(1,1)' },
      { transform: `scale(${1 + s},${1 - s})` },
      { transform: `scale(${1 - s * 0.5},${1 + s * 0.6})` },
      { transform: 'scale(1,1)' },
    ],
    { duration: 420, easing: 'ease-out' },
  )
}

/** Gentle "tap me" wiggle. */
export function wiggle(el: Element | null | undefined) {
  if (!el || reducedMotion()) return
  el.animate(
    [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg) scale(1.08)' }, { transform: 'rotate(9deg) scale(1.08)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }],
    { duration: 700, easing: 'ease-in-out' },
  )
}

/**
 * Flies a copy of `fromEl` along an arc to (tx, ty) in layer coordinates,
 * resolving when it lands. X moves linearly and Y eases up then down, so the
 * path is a natural throw.
 */
export function throwTo(layer: HTMLElement | null, fromEl: HTMLElement | null, tx: number, ty: number, ms = 650): Promise<void> {
  if (!layer || !fromEl) return Promise.resolve()
  const start = centerOf(layer, fromEl)!
  const r = fromEl.getBoundingClientRect()
  const outer = document.createElement('div')
  outer.className = 'fx-throw'
  outer.style.left = `${start.x}px`
  outer.style.top = `${start.y}px`
  const inner = fromEl.cloneNode(true) as HTMLElement
  inner.classList.add('fx-throw__item')
  inner.style.width = `${r.width}px`
  inner.style.height = `${r.height}px`
  const mid = document.createElement('div')
  mid.appendChild(inner)
  outer.appendChild(mid)
  layer.appendChild(outer)
  const dx = tx - start.x
  const dy = ty - start.y
  const peak = Math.min(dy, 0) - 120
  const duration = reducedMotion() ? 200 : ms
  outer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration, easing: 'linear', fill: 'forwards' })
  mid.animate(
    [
      { transform: 'translateY(0)', easing: 'cubic-bezier(.3,.7,.6,1)' },
      { transform: `translateY(${peak}px)`, offset: 0.45, easing: 'cubic-bezier(.4,0,.8,.5)' },
      { transform: `translateY(${dy}px)` },
    ],
    { duration, fill: 'forwards' },
  )
  const spin = inner.animate(
    [{ transform: 'translate(-50%,-50%) rotate(0) scale(1)' }, { transform: 'translate(-50%,-50%) rotate(200deg) scale(.45)' }],
    { duration, easing: 'ease-in', fill: 'forwards' },
  )
  return spin.finished.then(
    () => outer.remove(),
    () => outer.remove(),
  )
}
