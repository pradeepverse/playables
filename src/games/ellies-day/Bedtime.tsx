import { useEffect, useRef, useState } from 'react'
import { say, type Phrase } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import Ellie, { type Eyes, type Mouth } from '../../components/Ellie'
import { burst, centerOf, floatUp, local, throwTo, wiggle } from './fx'
import { ListenBadge, useFlow, useIdle, useListen, useWait } from './hooks'
import { BedBack, BedFront, Blanket, Cup, Lamp, Moon, Star, Toothbrush } from './props'
import p from './phrases.json'

type Step = 'intro' | 'brush' | 'teddy' | 'blanket' | 'lamp' | 'busy' | 'sing' | 'night'
const ASK: Partial<Record<Step, Phrase>> = { brush: p.brushTeeth, teddy: p.whereTeddy, blanket: p.blanketOn, lamp: p.lightsOff }

// "Twinkle, Twinkle, Little Star" (traditional): each star tap plays the next note.
const C = 523.25, D = 587.33, E = 659.25, F = 698.46, G = 783.99, A = 880
const TWINKLE = [C, C, G, G, A, A, G, F, F, E, E, D, D, C, G, G, F, F, E, E, D, G, G, F, F, E, E, D, C, C, G, G, A, A, G, F, F, E, E, D, D, C]
const STARS = [
  { x: 14, y: 12, s: 11 }, { x: 34, y: 7, s: 9 }, { x: 52, y: 15, s: 12 }, { x: 70, y: 8, s: 9 },
  { x: 86, y: 18, s: 11 }, { x: 24, y: 26, s: 8 }, { x: 62, y: 28, s: 8 },
]

/**
 * Bedtime: Ellie is sleepy. Brush her teeth, give her teddy, pull up the
 * blanket, switch off the lamp. Then the room fills with stars that play a
 * lullaby when tapped (or twinkle when you sing), and Ellie falls asleep.
 */
export default function Bedtime({ onDone }: { onDone: () => void }) {
  const wait = useWait()
  const flow = useFlow()
  const { on: listening, badge, listen, stop } = useListen()
  const scene = useRef<HTMLDivElement>(null)
  const fx = useRef<HTMLDivElement>(null)
  const ellie = useRef<HTMLDivElement>(null)
  const brushEl = useRef<HTMLButtonElement>(null)
  const teddyEl = useRef<HTMLButtonElement>(null)
  const blanketEl = useRef<HTMLButtonElement>(null)
  const lampEl = useRef<HTMLButtonElement>(null)

  const [step, setStep] = useState<Step>('intro')
  const [mouth, setMouth] = useState<Mouth>('o')
  const [eyes, setEyes] = useState<Eyes>('open')
  const [mood, setMood] = useState('')
  const [brushing, setBrushing] = useState<{ x: number; y: number } | null>(null)
  const [hasTeddy, setHasTeddy] = useState(false)
  const [covered, setCovered] = useState(false)
  const [dark, setDark] = useState(false)
  const sky = useRef<HTMLDivElement>(null)
  const [hand, setHand] = useState<{ x: number; y: number } | null>(null)
  const note = useRef(0)
  const stepRef = useRef(step)
  stepRef.current = step

  const ask = async (s: Step) => {
    setStep(s)
    setHand(null)
    const line = ASK[s]
    if (line) await say(line)
  }

  // ---------- intro ----------

  useEffect(() => {
    const t = flow.next()
    void (async () => {
      await wait(500)
      if (!flow.alive(t)) return
      sfx.yawn()
      setMood('ellie--sleepy')
      setMouth('o')
      await say(p.sleepy)
      if (!flow.alive(t)) return
      setMouth('smile')
      void ask('brush')
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- each step ----------

  const tapBrush = async () => {
    if (stepRef.current !== 'brush') return void wiggle(brushEl.current)
    const t = flow.next()
    setStep('busy')
    const m = centerOf(scene.current!, ellie.current?.querySelector('.ellie-pt-mouth'))
    if (!m) return
    setBrushing(m)
    setMouth('laugh')
    sfx.brush()
    const f = m // the fx layer covers the scene exactly
    floatUp(fx.current, f.x, f.y, { emoji: 'bubble', count: 6, size: 22, rise: 120, spread: 50 })
    await say(p.brushBrush)
    if (!flow.alive(t)) return
    sfx.brush()
    await wait(700)
    if (!flow.alive(t)) return
    setBrushing(null)
    sfx.sparkle()
    burst(fx.current, f.x, f.y, { emoji: '✨', count: 6, size: 20, spread: 60 })
    await ask('teddy')
  }

  const tapTeddy = async () => {
    if (stepRef.current !== 'teddy') return void wiggle(teddyEl.current)
    const t = flow.next()
    setStep('busy')
    const lap = centerOf(fx.current!, ellie.current?.querySelector('.ellie-pt-lap'))
    sfx.slideUp()
    await throwTo(fx.current, teddyEl.current?.querySelector<HTMLElement>('.ed-teddy__art') ?? null, lap?.x ?? 0, lap?.y ?? 0, 700)
    if (!flow.alive(t)) return
    setHasTeddy(true)
    setMouth('laugh')
    setEyes('happy')
    sfx.squeak()
    if (lap) floatUp(fx.current, lap.x, lap.y - 40, { emoji: ['💛', '💗'], count: 4, size: 30, rise: 180 })
    await say(p.teddy)
    if (!flow.alive(t)) return
    setEyes('open')
    setMouth('smile')
    await ask('blanket')
  }

  const tapBlanket = async () => {
    if (stepRef.current !== 'blanket') return void wiggle(blanketEl.current)
    const t = flow.next()
    setStep('busy')
    setCovered(true)
    sfx.whoosh()
    setEyes('happy')
    await say(p.cozy)
    if (!flow.alive(t)) return
    setEyes('open')
    sfx.yawn()
    await ask('lamp')
  }

  const tapLamp = async () => {
    if (stepRef.current !== 'lamp') return void wiggle(lampEl.current)
    const t = flow.next()
    setStep('sing')
    sfx.click()
    setDark(true)
    setEyes('closed')
    setMouth('chew')
    await wait(900)
    if (!flow.alive(t)) return
    sfx.sparkle()
    await say(p.stars)
    if (!flow.alive(t)) return
    await say(p.sing)
    if (!flow.alive(t)) return
    const r = await listen(8000, (l) => sky.current?.style.setProperty('--lvl', l.toFixed(3)))
    if (!flow.alive(t)) return
    sky.current?.style.setProperty('--lvl', '0')
    void goodnight(r.heard)
  }

  const goodnight = async (heard: boolean) => {
    const t = flow.next()
    stop()
    setStep('night')
    sfx.musicBox(C * 2)
    if (heard) {
      document.querySelectorAll('.ed-sky-star').forEach((el) => {
        const c = centerOf(fx.current!, el)
        if (c) burst(fx.current, c.x, c.y, { emoji: '✨', count: 3, size: 16, spread: 40 })
      })
      await say(p.heardYou)
      if (!flow.alive(t)) return
    }
    await say(p.nightNight)
    if (!flow.alive(t)) return
    await wait(2500)
    if (flow.alive(t)) onDone()
  }

  // Lullaby stars: every tap plays the next note of the tune.
  const tapStar = (e: React.MouseEvent) => {
    sfx.musicBox(TWINKLE[note.current % TWINKLE.length])
    note.current++
    wiggle(e.currentTarget)
    const c = centerOf(fx.current!, e.currentTarget)
    if (c) burst(fx.current, c.x, c.y, { emoji: '✨', count: 4, size: 18, spread: 50, lift: 0 })
    if (stepRef.current === 'sing' && note.current >= 4) void goodnight(false)
  }

  // Sleeping: soft snores and floating Z's.
  useEffect(() => {
    if (step !== 'night' && step !== 'sing') return
    const z = () => {
      const c = centerOf(fx.current!, ellie.current?.querySelector('.ellie-pt-head'))
      if (c) floatUp(fx.current, c.x + 40, c.y - 10, { emoji: ['💤', 'Z'], count: 1, size: 34, rise: 140, drift: 30, duration: 3000 })
      if (step === 'night') sfx.snore()
    }
    const id = window.setInterval(z, 3800)
    return () => window.clearInterval(id)
  }, [step])

  // ---------- hints ----------

  const targetEl = () =>
    ({ brush: brushEl, teddy: teddyEl, blanket: blanketEl, lamp: lampEl })[stepRef.current as 'brush']?.current ?? null

  useIdle(['brush', 'teddy', 'blanket', 'lamp'].includes(step), (n) => {
    const el = targetEl()
    wiggle(el)
    const line = ASK[stepRef.current]
    if (n === 1 && line) void say(line)
    else if (el && scene.current) {
      const r = el.getBoundingClientRect()
      setHand(local(scene.current, r.left + r.width * 0.55, r.top + r.height * 0.55))
    }
  })

  const glow = (s: Step) => (step === s ? 'ed-glow' : '')

  return (
    <div ref={scene} className={`ed-scene ed-bedroom ${dark ? 'ed-bedroom--dark' : ''}`} onPointerDown={() => setHand(null)}>
      <div className="ed-bedroom__window">
        <div className="ed-bedroom__moon">
          <Moon />
        </div>
      </div>

      <div className="ed-bedroom__shelf ed-bedroom__shelf--left">
        <div className="ed-cup">
          <Cup />
        </div>
        <button ref={brushEl} type="button" className={`ed-brush ${brushing ? 'ed-brush--away' : ''} ${glow('brush')}`} onClick={() => void tapBrush()} aria-label="Toothbrush">
          <Toothbrush />
        </button>
      </div>

      <div className="ed-bedroom__shelf ed-bedroom__shelf--right">
        {!hasTeddy && (
          <button ref={teddyEl} type="button" className={`ed-teddy ${glow('teddy')}`} onClick={() => void tapTeddy()} aria-label="Teddy">
            <span className="ed-teddy__art">🧸</span>
          </button>
        )}
      </div>

      <button ref={lampEl} type="button" className={`ed-lamp ${glow('lamp')}`} onClick={() => void tapLamp()} aria-label="Lamp">
        <Lamp on={!dark} />
      </button>

      <div className="ed-bed">
        <div className="ed-bed__backwrap">
          <BedBack />
        </div>
        <div className="ed-bed__ellie">
          <Ellie ref={ellie} mouth={mouth} eyes={eyes} className={mood} />
          <ListenBadge on={listening} badge={badge} className="ed-bed__listen" />
        </div>
        <div className="ed-bed__frontwrap">
          <BedFront />
        </div>
        {hasTeddy && <span className="ed-bed__teddy">🧸</span>}
        <button
          ref={blanketEl}
          type="button"
          className={`ed-blanket ${covered ? 'ed-blanket--up' : ''} ${glow('blanket')}`}
          onClick={() => void tapBlanket()}
          aria-label="Blanket"
        >
          <Blanket />
        </button>
      </div>

      {brushing && (
        <span className="ed-brushing" style={{ left: brushing.x, top: brushing.y }}>
          <Toothbrush />
        </span>
      )}

      <div className="ed-night" aria-hidden="true" />
      {dark && (
        <div ref={sky} className="ed-sky">
          {STARS.map((s, i) => (
            <button
              key={i}
              type="button"
              className="ed-sky-star"
              style={{ left: `${s.x}%`, top: `${s.y}%`, '--s': s.s, animationDelay: `${i * 0.18}s` } as React.CSSProperties}
              onClick={tapStar}
              aria-label="Star"
            >
              <Star />
            </button>
          ))}
        </div>
      )}

      {hand && (
        <span className="ed-hand" style={{ left: hand.x, top: hand.y }}>
          👆
        </span>
      )}
      <div ref={fx} className="ed-fx" />
    </div>
  )
}
