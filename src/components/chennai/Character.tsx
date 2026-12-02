import { useEffect, useId, useMemo, useRef } from 'react'
import nila from './nila.svg?raw'
import squirrel from './squirrel.svg?raw'
import crow from './crow.svg?raw'
import cow from './cow.svg?raw'
import puppy from './puppy.svg?raw'
import parrot from './parrot.svg?raw'
import paati from './paati.svg?raw'
import thatha from './thatha.svg?raw'
import amma from './amma.svg?raw'
import './nila.css'
import './animals.css'
import './family.css'

/**
 * Nila's world: original Chennai characters drawn as inline SVG rigs (Nila,
 * and as they're added, her family and the local animals). Every rig takes the
 * same data attributes: data-mouth, data-eyes, data-arms, data-mood, plus a
 * hop class, and a --<prefix>-gaze-x/y pair for the eyes.
 */
export type Who = 'nila' | 'paati' | 'thatha' | 'amma' | 'squirrel' | 'crow' | 'cow' | 'puppy' | 'parrot'
export type Mouth = 'smile' | 'laugh' | 'o' | 'sad'
export type Eyes = 'open' | 'happy' | 'closed'
export type Arms = 'down' | 'wave' | 'up' | 'hold' | 'give' | 'hug'

type Rig = { raw: string; root: string; prefix: string; gaze: [number, number]; animal?: boolean; gazeVar?: string; hop?: [string, string] }

const RIGS: Record<Who, Rig> = {
  nila: { raw: nila, root: 'ni-char', prefix: 'ni', gaze: [5, 4] },
  paati: { raw: paati, root: 'pa-char', prefix: 'pa', gaze: [4, 3], gazeVar: '--gaze', hop: ['fam-bounce', 'fam-nodding'] },
  thatha: { raw: thatha, root: 'th-char', prefix: 'th', gaze: [4, 3], gazeVar: '--gaze', hop: ['fam-bounce', 'fam-nodding'] },
  amma: { raw: amma, root: 'am-char', prefix: 'am', gaze: [4, 3], gazeVar: '--gaze', hop: ['fam-bounce', 'fam-nodding'] },
  squirrel: { raw: squirrel, root: 'sq-char', prefix: 'sq', gaze: [4, 3], animal: true },
  crow: { raw: crow, root: 'cr-char', prefix: 'cr', gaze: [4, 3], animal: true },
  cow: { raw: cow, root: 'co-char', prefix: 'co', gaze: [4, 3], animal: true },
  puppy: { raw: puppy, root: 'pu-char', prefix: 'pu', gaze: [4, 3], animal: true },
  parrot: { raw: parrot, root: 'pr-char', prefix: 'pr', gaze: [4, 3], animal: true },
}

function parse(raw: string) {
  const open = raw.slice(0, raw.indexOf('>') + 1)
  const viewBox = /viewBox="([^"]+)"/.exec(open)?.[1] ?? '0 0 300 300'
  const inner = raw.slice(raw.indexOf('>') + 1, raw.lastIndexOf('</svg>'))
  return { viewBox, inner }
}

export default function Character({
  who,
  mouth = 'smile',
  eyes = 'open',
  arms = 'down',
  mood,
  hop = false,
  follow = true,
  className = '',
}: {
  who: Who
  mouth?: Mouth
  eyes?: Eyes
  arms?: Arms
  /** e.g. 'sad' (droop), 'surprised' */
  mood?: string
  /** true = one hop, 'loop' = keep hopping */
  hop?: boolean | 'loop'
  /** eyes follow the child's finger */
  follow?: boolean
  className?: string
}) {
  const rig = RIGS[who]
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { viewBox, html } = useMemo(() => {
    const { viewBox, inner } = parse(rig.raw)
    const re = new RegExp(`(id="|url\\(#|href="#)${rig.prefix}-`, 'g')
    return { viewBox, html: inner.replace(re, `$1${rig.prefix}-${uid}-`) }
  }, [rig, uid])
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!follow) return
    let back = 0
    const look = (e: PointerEvent) => {
      const el = svg.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height * 0.3)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / (r.width * 1.2))
      el.style.setProperty(`${rig.gazeVar ?? `--${rig.prefix}-gaze`}-x`, `${((dx / d) * rig.gaze[0] * k).toFixed(2)}px`)
      el.style.setProperty(`${rig.gazeVar ?? `--${rig.prefix}-gaze`}-y`, `${((dy / d) * rig.gaze[1] * k).toFixed(2)}px`)
      window.clearTimeout(back)
      back = window.setTimeout(() => {
        el.style.setProperty(`${rig.gazeVar ?? `--${rig.prefix}-gaze`}-x`, '0px')
        el.style.setProperty(`${rig.gazeVar ?? `--${rig.prefix}-gaze`}-y`, '0px')
      }, 2500)
    }
    window.addEventListener('pointerdown', look)
    return () => {
      window.clearTimeout(back)
      window.removeEventListener('pointerdown', look)
    }
  }, [follow, rig])

  const [one, loop] = rig.hop ?? [`${rig.prefix}-hop`, `${rig.prefix}-hopping`]
  const hopClass = hop === 'loop' ? loop : hop ? one : ''
  return (
    <svg
      ref={svg}
      viewBox={viewBox}
      className={`${rig.root} ${hopClass} ${className}`}
      data-mouth={rig.animal && mouth === 'laugh' ? 'open' : mouth}
      data-eyes={eyes}
      data-arms={arms}
      data-mood={mood}
      data-brows={mood === 'surprised' ? 'up' : mood === 'sad' ? 'sad' : undefined}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
