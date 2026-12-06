import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { say } from '../../../lib/speech'
import { sfx } from '../../../lib/sound'
import p from '../phrases.json'
import { useAlive, wait, type Ctx } from '../types'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const PICS = ['🍎', '⚽', '🐱', '🐶', '🐘', '🐟', '🍇', '🏠', '🍦', '🏺', '🪁', '🦁', '🥭', '🪺', '🍊', '🦜', '👑', '🐰', '☀️', '🐯', '☂️', '🎻', '⌚', '🎶', '🪀', '🦓']
const FONT = '"Fredoka Variable", "Fredoka", ui-rounded, sans-serif'
const W = 400
const H = 200
const LX = 140 // letter centre
const LY = 108

/** Dots inside the letter's shape, sampled from a hidden canvas. */
function sample(letter: string): [number, number][] {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  if (!g) return []
  g.font = `700 180px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(letter, LX, LY)
  const data = g.getImageData(0, 0, W, H).data
  const out: [number, number][] = []
  const step = 15
  for (let y = step / 2; y < H; y += step)
    for (let x = 40; x < 260; x += step) if (data[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 160) out.push([x, y])
  return out
}

/** Chalkboard ABC: trace the dotted letter, then the whole class chants "A for apple!" */
export default function Lesson({ ctx }: { ctx: Ctx }) {
  const alive = useAlive()
  const [round, setRound] = useState(0)
  const index = (ctx.progress.letter + round) % 26
  const letter = LETTERS[index]
  const line = (p as unknown as Record<string, { en: string; ta?: string }>)[`L_${letter}`]
  const [dots, setDots] = useState<[number, number][]>([])
  const [lit, setLit] = useState<Set<number>>(new Set())
  const [trail, setTrail] = useState<string>('')
  const [solved, setSolved] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const drawing = useRef(false)
  const newStroke = useRef(true)
  const lastChalk = useRef(0)
  const started = useRef(false)

  useEffect(() => {
    if (!started.current) {
      started.current = true
      ctx.onKid.current = (i) => {
        sfx.giggle()
        ctx.patch(i, { act: 'bounce' })
        ctx.later(() => ctx.patch(i, { act: 'idle' }), 1000)
      }
      ctx.patch(0, { arms: 'raise', stand: true }) // Kavin always knows
      ctx.later(() => ctx.patch(0, { arms: 'down', stand: false }), 2500)
      void say(p.les_start)
    }
    setSolved(false)
    setLit(new Set())
    setTrail('')
    let cancelled = false
    void document.fonts.load(`700 180px ${FONT}`).finally(() => !cancelled && setDots(sample(letter)))
    return () => void (cancelled = true)
  }, [letter]) // eslint-disable-line react-hooks/exhaustive-deps

  const toSvg = (e: PointerEvent) => {
    const m = svg.current?.getScreenCTM()
    if (!m) return null
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [pt.x, pt.y] as const
  }

  const draw = (e: PointerEvent) => {
    if (!drawing.current || solved) return
    const q = toSvg(e)
    if (!q) return
    const [x, y] = q
    setTrail((t) => `${t}${newStroke.current ? ' M' : ' L'}${x.toFixed(0)} ${y.toFixed(0)}`)
    newStroke.current = false
    const now = performance.now()
    if (now - lastChalk.current > 110) {
      lastChalk.current = now
      sfx.chalk()
    }
    let changed = false
    const next = new Set(lit)
    dots.forEach(([dx, dy], i) => {
      if (!next.has(i) && Math.hypot(dx - x, dy - y) < 19) {
        next.add(i)
        changed = true
      }
    })
    if (!changed) return
    setLit(next)
    if (dots.length && next.size / dots.length >= 0.82) void win()
  }

  const win = async () => {
    if (solved) return
    setSolved(true)
    drawing.current = false
    sfx.tada()
    await say(line)
    if (!alive.current) return
    await say(p.les_class)
    if (!alive.current) return
    ctx.patch('all', { stand: true, eyes: 'happy' })
    await ctx.kidSay('all', line, 5)
    if (!alive.current) return
    ctx.patch('all', { stand: false, eyes: 'open' })
    if (round < 2) {
      await wait(400)
      setRound((r) => r + 1)
      return
    }
    ctx.saveProgress({ letter: (ctx.progress.letter + 3) % 26 })
    await say(p.les_done)
    if (alive.current) ctx.done()
  }

  return (
    <div className="mc-boardarea">
      <svg
        ref={svg}
        className="mc-trace"
        viewBox={`0 0 ${W} ${H}`}
        onPointerDown={(e) => {
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          drawing.current = true
          newStroke.current = true
          draw(e)
        }}
        onPointerMove={draw}
        onPointerUp={() => (drawing.current = false)}
        onPointerCancel={() => (drawing.current = false)}
      >
        <text
          x={LX}
          y={LY}
          textAnchor="middle"
          dominantBaseline="central"
          className={`mc-trace__letter ${solved ? 'mc-trace__letter--done' : ''}`}
          style={{ fontFamily: FONT }}
        >
          {letter}
        </text>
        {!solved &&
          dots.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={lit.has(i) ? 6 : 4.5} className={lit.has(i) ? 'mc-dot mc-dot--lit' : 'mc-dot'} />
          ))}
        <path d={trail.trim()} className="mc-trace__chalk" />
        {solved && (
          <text x={310} y={112} textAnchor="middle" dominantBaseline="central" className="mc-trace__pic">
            {PICS[index]}
          </text>
        )}
        {!solved && (
          <text x={310} y={112} textAnchor="middle" dominantBaseline="central" className="mc-trace__hand">
            ☝️
          </text>
        )}
      </svg>
      <div className="mc-lesson-dots">
        {[0, 1, 2].map((r) => (
          <span key={r} className={r < round || (r === round && solved) ? 'on' : ''}>⭐</span>
        ))}
      </div>
    </div>
  )
}
