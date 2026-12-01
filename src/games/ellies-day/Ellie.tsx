import { useEffect, useId, useMemo, useRef, type Ref } from 'react'
import raw from './ellie.svg?raw'
import './Ellie.css'

export type Mouth = 'smile' | 'laugh' | 'o' | 'chew' | 'sad'
export type Eyes = 'open' | 'happy' | 'closed'
export type Part = 'nose' | 'ears' | 'tummy' | 'head' | 'hands'

// ---------- extra layers drawn into the artwork ----------

/** A soft, irregular mud splat as an SVG path (deterministic per seed). */
function blob(cx: number, cy: number, r: number, seed: number): string {
  const n = 9
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const k = 0.72 + 0.28 * Math.abs(Math.sin(seed * 12.9898 + i * 78.233))
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.85]
  })
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${mid(pts[n - 1], pts[0]).map((v) => v.toFixed(1)).join(' ')}`
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n])
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`
  }
  return `${d}Z`
}

function mud(part: Part, spots: [number, number, number][]): string {
  const splats = spots
    .map(([x, y, r], i) => {
      const seed = x * 0.37 + y * 0.11 + i
      return `<path d="${blob(x, y, r, seed)}" fill="url(#bb-g-mud)" stroke="#6b4527" stroke-width="2.5"/>
        <circle cx="${x + r * 0.9}" cy="${y + r * 0.7}" r="${(r * 0.18).toFixed(1)}" fill="#8b5e3c"/>
        <circle cx="${x - r * 0.95}" cy="${y - r * 0.5}" r="${(r * 0.13).toFixed(1)}" fill="#8b5e3c"/>
        <ellipse cx="${x - r * 0.25}" cy="${y - r * 0.35}" rx="${(r * 0.3).toFixed(1)}" ry="${(r * 0.14).toFixed(1)}" fill="#c08a5c" opacity=".7"/>`
    })
    .join('')
  return `<g class="ed-mud" data-mud="${part}">${splats}</g>`
}

const MUD_DEFS = `<radialGradient id="bb-g-mud" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#a87445"/><stop offset=".6" stop-color="#8b5a33"/><stop offset="1" stop-color="#6e4526"/></radialGradient>`

// Invisible hit areas (for scrubbing) and anchor points (for flying food, sparkles…).
const ZONES = `<g class="ed-zones" fill="transparent">
  <ellipse data-part="ears" cx="70" cy="165" rx="54" ry="88"/>
  <ellipse data-part="ears" cx="330" cy="165" rx="54" ry="88"/>
  <circle data-part="head" cx="200" cy="118" r="82"/>
  <ellipse data-part="tummy" cx="200" cy="322" rx="62" ry="46"/>
  <circle data-part="hands" cx="120" cy="300" r="36"/>
  <circle data-part="hands" cx="280" cy="300" r="36"/>
  <ellipse data-part="nose" cx="214" cy="212" rx="44" ry="44"/>
</g>
<g class="ed-points" fill="none">
  <circle class="ellie-pt-mouth" cx="194" cy="252" r="2"/>
  <circle class="ellie-pt-trunk" cx="266" cy="30" r="2"/>
  <circle class="ellie-pt-lap" cx="200" cy="300" r="2"/>
  <circle class="ellie-pt-head" cx="214" cy="92" r="2"/>
  <circle class="ellie-pt-ears" cx="62" cy="196" r="2"/>
  <circle class="ellie-pt-nose" cx="204" cy="204" r="2"/>
  <circle class="ellie-pt-tummy" cx="200" cy="320" r="2"/>
  <circle class="ellie-pt-hands" cx="120" cy="300" r="2"/>
</g>`

/** Inserts `add` just before the `</g>` that closes the group preceding `marker`. */
function beforeClose(svg: string, marker: string, add: string): string {
  const at = svg.indexOf(marker)
  if (at < 0) return svg
  const close = svg.lastIndexOf('</g>', at)
  return svg.slice(0, close) + add + svg.slice(close)
}
function before(svg: string, marker: string, add: string): string {
  const at = svg.indexOf(marker)
  return at < 0 ? svg : svg.slice(0, at) + add + svg.slice(at)
}

const INNER = (() => {
  let s = raw.slice(raw.indexOf('>') + 1, raw.lastIndexOf('</svg>'))
  s = s.replace('<defs>', `<defs>${MUD_DEFS}`)
  s = beforeClose(s, '<g class="bb-legs">', mud('tummy', [[200, 322, 26], [176, 300, 11]]))
  s = beforeClose(s, '<g class="bb-arm bb-arm-right">', mud('hands', [[120, 304, 17]]))
  s = beforeClose(s, '<g class="bb-head">', mud('hands', [[280, 304, 17]]))
  s = beforeClose(s, '<g class="bb-ear bb-ear-right">', mud('ears', [[60, 196, 22], [82, 120, 10]]))
  s = beforeClose(s, '<g class="bb-skull">', mud('ears', [[340, 196, 22], [318, 120, 10]]))
  s = before(s, '<g class="bb-tuft"', mud('head', [[214, 94, 26], [176, 84, 12]]))
  s = beforeClose(s, '<g class="bb-trunk-up"', mud('nose', [[204, 204, 15], [214, 232, 9]]))
  // zones + points go at the end of bb-whole, so they hop with her
  const end = s.lastIndexOf('</g>')
  return s.slice(0, end) + ZONES + s.slice(end)
})()

// Scene "moods" (classes) → the rig's actions.
const ACTIONS: Record<string, { cls?: string; mood?: string; trunk?: 'up'; spray?: boolean }> = {
  'ellie--wave': { cls: 'bb-hop' },
  'ellie--rumble': { cls: 'bb-giggle' },
  'ellie--wiggle': { cls: 'bb-giggle' },
  'ellie--munch': { cls: 'bb-chewing' },
  'ellie--full': { mood: 'surprised' },
  'ellie--burp': { mood: 'surprised', cls: 'bb-hop' },
  'ellie--dance': { cls: 'bb-hopping' },
  'ellie--slurp': { trunk: 'up' },
  'ellie--spray': { cls: 'bb-hopping', trunk: 'up', spray: true },
  'ellie--sleepy': { mood: 'sleepy' },
  'ellie--sad': { mood: 'sad' },
}

type Props = {
  mouth?: Mouth
  eyes?: Eyes
  /** A scene mood/action, e.g. 'ellie--dance' (see ACTIONS). */
  className?: string
  /** Which parts are muddy (bath). The scene fades them by setting style.opacity. */
  mud?: Part[]
  /** A muddy part to pulse ("wash the nose!"). */
  target?: Part | null
  /** Show scrub hit areas (bath). */
  zones?: boolean
  /** Pupils follow the child's finger (default on). */
  follow?: boolean
  onClick?: () => void
  ref?: Ref<HTMLDivElement>
}

/**
 * Ellie, a baby elephant: original artwork (inline SVG) with a CSS rig for
 * moods, blinking, breathing, ear flaps, hops, giggles and chewing. Her eyes
 * follow the child's finger.
 */
export default function Ellie({ mouth = 'smile', eyes = 'open', className = '', mud: dirty = [], target = null, zones = false, follow = true, onClick, ref }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const html = useMemo(
    () => INNER.replace(/id="bb-/g, `id="bb-${uid}-`).replace(/url\(#bb-/g, `url(#bb-${uid}-`).replace(/href="#bb-/g, `href="#bb-${uid}-`),
    [uid],
  )
  const svg = useRef<SVGSVGElement>(null)
  const a = ACTIONS[className] ?? {}

  // Eyes follow the finger: pupils shift up to ±6 units toward the last touch.
  useEffect(() => {
    if (!follow) return
    let raf = 0
    let back = 0
    const look = (x: number, y: number) => {
      const el = svg.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const ex = r.left + r.width * 0.5
      const ey = r.top + r.height * 0.42
      const dx = x - ex
      const dy = y - ey
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / (r.width * 0.8))
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--bb-gaze-x', `${((dx / d) * 6 * k).toFixed(2)}px`)
        el.style.setProperty('--bb-gaze-y', `${((dy / d) * 5 * k).toFixed(2)}px`)
      })
      window.clearTimeout(back)
      back = window.setTimeout(() => {
        el.style.setProperty('--bb-gaze-x', '0px')
        el.style.setProperty('--bb-gaze-y', '0px')
      }, 2500)
    }
    const onPointer = (e: PointerEvent) => look(e.clientX, e.clientY)
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('pointermove', onPointer)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(back)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [follow])

  const classes = ['bb-char', a.cls ?? '', zones ? 'ed-has-zones' : '', ...dirty.map((d) => `ed-dirty-${d}`), target ? `ed-target-${target}` : '']
  return (
    <div ref={ref} className={`ellie ${className}`} onClick={onClick}>
      <div className="ellie__react">
        <svg
          ref={svg}
          viewBox="0 0 400 400"
          className={classes.join(' ')}
          data-mouth={a.cls === 'bb-chewing' ? 'chew' : mouth}
          data-eyes={eyes}
          data-brows={a.mood === 'surprised' ? 'up' : a.mood === 'sad' ? 'sad' : eyes === 'happy' ? 'happy' : 'neutral'}
          data-trunk={a.trunk ?? 'down'}
          data-mood={a.mood}
          data-spray={a.spray ? '' : undefined}
          data-tear={a.mood === 'sad' ? '' : undefined}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  )
}
