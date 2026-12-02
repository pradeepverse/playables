import { useEffect, useRef, useState } from 'react'
import Confetti from '../../components/Confetti'
import { say, type Phrase } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { shuffle } from '../../lib/random'
import Ellie, { type Eyes, type Mouth, type Part } from '../../components/Ellie'
import { boop, burst, centerOf, floatUp, local, rain, wiggle } from './fx'
import { ListenBadge, useFlow, useIdle, useListen, useWait } from './hooks'
import { BubbleWand, Rainbow, RubberDuck, Tub } from './props'
import p from './phrases.json'

const WASH: Record<Part, Phrase> = { nose: p.washNose, ears: p.washEars, tummy: p.washTummy, head: p.washHead, hands: p.washHands }
const NAME: Record<Part, Phrase> = { nose: p.nose, ears: p.ears, tummy: p.tummy, head: p.head, hands: p.hands }
const YOURS: Record<Part, Phrase> = { nose: p.yourNose, ears: p.yourEars, tummy: p.yourTummy, head: p.yourHead, hands: p.yourHands }

/** How much rubbing (px) cleans one part; a tap counts as a short rub. */
const RUB = 320
const TAP = 95

type Phase = 'intro' | 'wash' | 'bubbles' | 'spray' | 'done'
type Pop = { id: number; x: number; size: number; dur: number }

/**
 * Bath: Ellie is muddy in three places. "Wash the nose!": rub (or tap) the mud
 * until it sparkles, and Ellie giggles. Halfway, blow bubbles (voice or tap the
 * wand). When she's clean she sprays water everywhere and a rainbow appears.
 */
export default function Bath({ onDone }: { onDone: () => void }) {
  const wait = useWait()
  const flow = useFlow()
  const { on: listening, badge, listen, stop } = useListen()
  const scene = useRef<HTMLDivElement>(null)
  const fx = useRef<HTMLDivElement>(null)
  const ellie = useRef<HTMLDivElement>(null)
  const wand = useRef<HTMLButtonElement>(null)
  const duck = useRef<HTMLButtonElement>(null)

  const [dirty, setDirty] = useState<Part[]>(() => shuffle<Part>(['nose', 'ears', 'tummy', 'head', 'hands']).slice(0, 3))
  const mud = useRef<Record<string, number>>({})
  const [target, setTarget] = useState<Part | null>(null)
  const [phase, setPhase] = useState<Phase>('intro')
  const [mouth, setMouth] = useState<Mouth>('o')
  const [eyes, setEyes] = useState<Eyes>('open')
  const [mood, setMood] = useState('')
  const [showWand, setShowWand] = useState(false)
  const [rainbow, setRainbow] = useState(false)
  const [pops, setPops] = useState<Pop[]>([])
  const [party, setParty] = useState(0)
  const [hand, setHand] = useState<{ x: number; y: number } | null>(null)
  const cleaned = useRef(0)
  const blown = useRef(false)
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  const act = (cls: string, ms = 900) => {
    setMood(cls)
    void wait(ms).then(() => setMood((m) => (m === cls ? '' : m)))
  }

  // ---------- intro ----------

  useEffect(() => {
    dirty.forEach((d) => (mud.current[d] = 1))
    const t = flow.next()
    void (async () => {
      await wait(400)
      if (!flow.alive(t)) return
      sfx.splash()
      act('ellie--rumble', 700)
      await say(p.muddy)
      if (!flow.alive(t)) return
      setPhase('wash')
      void ask(dirty[0])
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const ask = async (part: Part) => {
    setTarget(part)
    setMouth('smile')
    await say(WASH[part])
  }

  // ---------- scrubbing ----------

  const scrub = useRef<{ id: number; x: number; y: number; dist: number } | null>(null)
  const lastGiggle = useRef(0)

  const rubAt = (clientX: number, clientY: number, amount: number) => {
    if (phaseRef.current !== 'wash' && phaseRef.current !== 'bubbles') return
    const hit = document.elementFromPoint(clientX, clientY)?.closest<SVGElement>('[data-part]')
    const part = hit?.dataset.part as Part | undefined
    if (!part || !(mud.current[part] > 0)) return
    const left = Math.max(0, mud.current[part] - amount / RUB)
    mud.current[part] = left
    ellie.current?.querySelectorAll<SVGElement>(`[data-mud="${part}"]`).forEach((g) => (g.style.opacity = String(left)))
    const now = performance.now()
    if (now - lastGiggle.current > 700) {
      lastGiggle.current = now
      sfx.giggle()
      setEyes('happy')
      setMouth('laugh')
      boop(ellie.current?.querySelector('.ellie__react'), 0.5)
      void wait(600).then(() => {
        if (phaseRef.current === 'wash' || phaseRef.current === 'bubbles') {
          setEyes('open')
          setMouth('smile')
        }
      })
    }
    if (left <= 0) void clean(part)
  }

  const bubbleAt = (clientX: number, clientY: number, n = 1) => {
    const pt = local(fx.current!, clientX, clientY)
    floatUp(fx.current, pt.x, pt.y, { emoji: 'bubble', count: n, size: 30, rise: 160, drift: 24, spread: 24, duration: 1500 })
  }

  const onDown = (e: React.PointerEvent) => {
    setHand(null)
    if ((e.target as HTMLElement).closest('button')) return
    scrub.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dist: 0 }
    bubbleAt(e.clientX, e.clientY, 2)
    sfx.bubble(1.3)
    rubAt(e.clientX, e.clientY, TAP)
  }

  const onMove = (e: React.PointerEvent) => {
    const s = scrub.current
    if (!s || s.id !== e.pointerId) return
    const d = Math.hypot(e.clientX - s.x, e.clientY - s.y)
    if (d < 4) return
    s.x = e.clientX
    s.y = e.clientY
    s.dist += d
    if (s.dist > 26) {
      s.dist = 0
      bubbleAt(e.clientX, e.clientY)
      if (Math.random() < 0.35) sfx.bubble(0.8 + Math.random())
    }
    rubAt(e.clientX, e.clientY, d)
  }

  const onUp = (e: React.PointerEvent) => {
    if (scrub.current?.id === e.pointerId) scrub.current = null
  }

  const clean = async (part: Part) => {
    const t = flow.next()
    mud.current[part] = 0
    setDirty((ds) => ds.filter((d) => d !== part))
    setTarget(null)
    cleaned.current += 1
    const pt = centerOf(fx.current!, ellie.current?.querySelector(`.ellie-pt-${part}`))
    sfx.sparkle()
    if (pt) burst(fx.current, pt.x, pt.y, { emoji: ['✨', '⭐'], count: 10, size: 26, spread: 90 })
    setMouth('laugh')
    setEyes('happy')
    act('ellie--wiggle', 800)
    await say([NAME[part], p.clean])
    if (!flow.alive(t)) return
    // Point to your own! (great for a grown-up to join in) — for the first two parts.
    if (cleaned.current <= 2) {
      await say(YOURS[part])
      if (!flow.alive(t)) return
      await wait(900)
      if (!flow.alive(t)) return
    }
    setEyes('open')
    setMouth('smile')
    const rest = dirtyRef.current.filter((d) => d !== part)
    if (rest.length === 0) return void finale()
    if (cleaned.current === 2 && !blown.current) return void bubbles(rest[0])
    void ask(rest[0])
  }

  // ---------- bubbles (voice moment) ----------

  const bubbles = async (after: Part) => {
    const t = flow.next()
    setPhase('bubbles')
    setShowWand(true)
    await wait(300)
    if (!flow.alive(t)) return
    await say(p.blowBubbles)
    if (!flow.alive(t)) return
    let lastPuff = 0
    const r = await listen(6500, (lvl) => {
      const now = performance.now()
      if (lvl > 0.08 && now - lastPuff > 140) {
        lastPuff = now
        puff(1 + Math.round(lvl * 3))
      }
    })
    if (!flow.alive(t)) return
    if (r.heard) void blowDone(after, true)
    else {
      wiggle(wand.current)
      setHand(handAt(wand.current))
      ask2.current = after
    }
  }
  const ask2 = useRef<Part | null>(null)

  const puff = (n: number) => {
    const c = centerOf(fx.current!, wand.current?.querySelector('svg'))
    if (!c) return
    floatUp(fx.current, c.x, c.y - 30, { emoji: 'bubble', count: n, size: 44, rise: 320, drift: 50, spread: 40, duration: 2600 })
    sfx.bubble(1.5)
  }

  const tapWand = () => {
    if (phaseRef.current !== 'bubbles') return
    void blowDone(ask2.current ?? dirtyRef.current[0], false)
  }

  const blowDone = async (after: Part | undefined, heard: boolean) => {
    const t = flow.next()
    stop()
    blown.current = true
    setHand(null)
    puff(5)
    spawnPops(5)
    setMouth('laugh')
    setEyes('happy')
    await say(heard ? [p.heardYou, p.bubbles] : p.bubbles)
    if (!flow.alive(t)) return
    await wait(1200)
    if (!flow.alive(t)) return
    setShowWand(false)
    setPhase('wash')
    setEyes('open')
    const next = after && dirtyRef.current.includes(after) ? after : dirtyRef.current[0]
    if (next) void ask(next)
    else void finale()
  }

  // big bubbles to pop
  const popId = useRef(0)
  const spawnPops = (n: number) => {
    const add: Pop[] = Array.from({ length: n }, () => ({
      id: ++popId.current,
      x: 8 + Math.random() * 84,
      size: 70 + Math.random() * 50,
      dur: 7 + Math.random() * 4,
    }))
    setPops((ps) => [...ps, ...add].slice(-10))
  }
  const popBubble = (b: Pop, e: React.PointerEvent) => {
    e.stopPropagation()
    sfx.bubble(0.7)
    const pt = local(fx.current!, e.clientX, e.clientY)
    burst(fx.current, pt.x, pt.y, { emoji: '💧', count: 6, size: 16, spread: 50 })
    setPops((ps) => ps.filter((x) => x.id !== b.id))
  }

  // ---------- finale ----------

  const finale = async () => {
    const t = flow.next()
    stop()
    setShowWand(false)
    setHand(null)
    setPhase('spray')
    setTarget(null)
    setMouth('o')
    act('ellie--slurp', 900)
    await wait(800)
    if (!flow.alive(t)) return
    sfx.trumpet(true)
    sfx.splash()
    setMood('ellie--spray')
    setMouth('laugh')
    setEyes('happy')
    rain(fx.current, 46)
    const tip = centerOf(fx.current!, ellie.current?.querySelector('.ellie-pt-trunk'))
    if (tip) burst(fx.current, tip.x, tip.y, { emoji: '💧', count: 14, size: 26, spread: 160, lift: 120, gravity: 140, duration: 1200 })
    setRainbow(true)
    await say(p.splash)
    if (!flow.alive(t)) return
    sfx.splash()
    rain(fx.current, 24)
    sfx.tada()
    setParty((x) => x + 1)
    spawnPops(6)
    await say(p.allClean)
    if (!flow.alive(t)) return
    setPhase('done')
    onDone()
    await wait(2600)
    if (flow.alive(t)) setMood('')
  }

  // ---------- duck & hints ----------

  const tapDuck = () => {
    sfx.duck()
    wiggle(duck.current)
    const c = centerOf(fx.current!, duck.current)
    if (c) burst(fx.current, c.x, c.y - 20, { emoji: ['💛', '🫧', '✨'], count: 5, size: 20, spread: 60 })
    void say(p.duck)
  }

  const handAt = (el: Element | null | undefined) => {
    if (!el || !scene.current) return null
    const r = el.getBoundingClientRect()
    return local(scene.current, r.left + r.width * 0.55, r.top + r.height * 0.55)
  }

  useIdle(phase === 'wash' && target !== null, (n) => {
    if (!target) return
    const zone = ellie.current?.querySelector(`.ellie-pt-${target}`)
    if (n === 1) void say(WASH[target])
    else setHand(handAt(zone))
  })

  return (
    <div
      ref={scene}
      className="ed-scene ed-bath"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className="ed-bath__tiles" />
      <div className="ed-bath__window">
        <span className="ed-bath__cloud">☁️</span>
      </div>
      <div className="ed-bath__shelf">
        <span>🧴</span>
        <span>🧽</span>
      </div>
      {rainbow && (
        <div className="ed-bath__rainbow">
          <Rainbow />
        </div>
      )}

      <div className="ed-bath__ellie">
        <Ellie ref={ellie} mouth={mouth} eyes={eyes} className={mood} mud={dirty} target={target} zones />
        <ListenBadge on={listening} badge={badge} className="ed-bath__listen" />
      </div>

      <div className="ed-bath__tub">
        <Tub />
      </div>
      <button ref={duck} type="button" className="ed-duck" onClick={tapDuck} aria-label="Duck">
        <RubberDuck />
      </button>
      {showWand && (
        <button ref={wand} type="button" className="ed-wand ed-glow" onClick={tapWand} aria-label="Bubbles">
          <BubbleWand />
        </button>
      )}

      {pops.map((b) => (
        <span
          key={b.id}
          className="ed-pop fx--bubble"
          style={{ left: `${b.x}%`, width: b.size, height: b.size, animationDuration: `${b.dur}s` }}
          onPointerDown={(e) => popBubble(b, e)}
          onAnimationEnd={() => setPops((ps) => ps.filter((x) => x.id !== b.id))}
        />
      ))}

      {hand && (
        <span className="ed-hand" style={{ left: hand.x, top: hand.y }}>
          👆
        </span>
      )}
      <div ref={fx} className="ed-fx" />
      {party > 0 && <Confetti burst={party} pieces={['💧', '⭐', '🫧', '💙']} />}
    </div>
  )
}
