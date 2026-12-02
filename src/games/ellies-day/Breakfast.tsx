import { useEffect, useRef, useState, type ReactNode } from 'react'
import Confetti from '../../components/Confetti'
import { say, type Phrase } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { shuffle } from '../../lib/random'
import Ellie, { type Eyes, type Mouth } from '../../components/Ellie'
import { boop, burst, centerOf, local, throwTo, wiggle } from './fx'
import { ListenBadge, useFlow, useIdle, useListen, useWait } from './hooks'
import { Idli } from './props'
import p from './phrases.json'

type Food = { id: string; emoji?: string; name: Phrase; want?: Phrase }

const FOODS: Food[] = [
  { id: 'banana', emoji: '🍌', name: p.banana, want: p.wantsBanana },
  { id: 'apple', emoji: '🍎', name: p.apple, want: p.wantsApple },
  { id: 'mango', emoji: '🥭', name: p.mango, want: p.wantsMango },
  { id: 'grapes', emoji: '🍇', name: p.grapes, want: p.wantsGrapes },
  { id: 'milk', emoji: '🥛', name: p.milk, want: p.wantsMilk },
  { id: 'carrot', emoji: '🥕', name: p.carrot, want: p.wantsCarrot },
  { id: 'watermelon', emoji: '🍉', name: p.watermelon, want: p.wantsWatermelon },
]
const IDLI: Food = { id: 'idli', name: p.idli }
const FULL_AT = 5

type Phase = 'hello' | 'feed' | 'blow' | 'full' | 'done'

/**
 * Breakfast: say hi to Ellie, then feed her. The first bites are free choice;
 * then she asks for one food ("Ellie wants milk!"); a hot idli needs blowing on;
 * after five bites she's full, burps, and dances.
 */
export default function Breakfast({ first, onDone }: { first: boolean; onDone: () => void }) {
  const wait = useWait()
  const flow = useFlow()
  const { on: listening, badge, listen, stop } = useListen()
  const fx = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const ellie = useRef<HTMLDivElement>(null)
  const plateEls = useRef<(HTMLButtonElement | null)[]>([])
  const deck = useRef<Food[]>(shuffle(FOODS))
  const busy = useRef(false)

  const [phase, setPhase] = useState<Phase>('hello')
  const [plates, setPlatesState] = useState<(Food | null)[]>([null, null, null])
  // Async flows read plates after awaits, so keep a ref in step with the state.
  const platesRef = useRef(plates)
  const setPlates = (next: (Food | null)[] | ((ps: (Food | null)[]) => (Food | null)[])) => {
    const v = typeof next === 'function' ? next(platesRef.current) : next
    platesRef.current = v
    setPlatesState(v)
  }
  const [want, setWant] = useState<string | null>(null)
  const [hot, setHot] = useState(false)
  const [mouth, setMouth] = useState<Mouth>('smile')
  const [eyes, setEyes] = useState<Eyes>('open')
  const [mood, setMood] = useState('')
  const [misses, setMisses] = useState(0)
  const [hand, setHand] = useState<{ x: number; y: number } | null>(null)
  const [party, setParty] = useState(0)
  const fed = useRef(0)
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  const draw = (): Food => {
    if (deck.current.length === 0) deck.current = shuffle(FOODS)
    return deck.current.pop()!
  }

  /** Ellie reacts with her whole body for a moment. */
  const act = (cls: string, ms = 900) => {
    setMood(cls)
    void wait(ms).then(() => setMood((m) => (m === cls ? '' : m)))
  }

  // ---------- hello ----------

  useEffect(() => {
    const t = flow.next()
    void (async () => {
      await wait(500)
      if (!flow.alive(t)) return
      act('ellie--wave', 1600)
      sfx.trumpet()
      await say(first ? [p.goodMorning, p.thisIsEllie] : p.goodMorning)
      if (!flow.alive(t)) return
      await say(p.sayHi)
      if (!flow.alive(t)) return
      const r = await listen(6000)
      if (!flow.alive(t)) return
      void greet(r.heard)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const greet = async (heard: boolean) => {
    const t = flow.next()
    stop()
    setPhase('feed')
    sfx.trumpet(true)
    act('ellie--wave', 1800)
    setMouth('laugh')
    setEyes('happy')
    await say(heard ? [p.heardYou, p.hiHi] : p.hiHi)
    if (!flow.alive(t)) return
    setMouth('o')
    setEyes('open')
    sfx.rumble()
    act('ellie--rumble', 1000)
    setPlates([draw(), draw(), draw()])
    await say([p.hungry, p.feedEllie])
    if (flow.alive(t)) setMouth('smile')
  }

  // ---------- feeding ----------

  const tapEllie = () => {
    if (phaseRef.current === 'hello') return void greet(false)
    boop(ellie.current?.querySelector('.ellie__react'))
    sfx.giggle()
  }

  const tapPlate = async (i: number) => {
    const food = plates[i]
    const el = plateEls.current[i]
    if (!food || busy.current || (phaseRef.current !== 'feed' && phaseRef.current !== 'blow')) {
      wiggle(el)
      return
    }
    setHand(null)
    if (food.id === 'idli' && hot) return void blow(true)
    if (want && food.id !== want) {
      // Not the one she asked for: name it, then ask again. Never "no".
      sfx.boing()
      wiggle(el)
      setMisses((m) => m + 1)
      const wanted = plates.find((f) => f?.id === want)
      wiggle(plateEls.current[plates.findIndex((f) => f?.id === want)])
      void say([food.name, wanted?.want ?? wanted?.name ?? p.feedEllie])
      return
    }
    await eat(i, food)
  }

  const eat = async (i: number, food: Food) => {
    const t = flow.next()
    busy.current = true
    setWant(null)
    setMisses(0)
    setMouth('o')
    sfx.whoosh()
    const layer = fx.current
    const mouthPt = centerOf(layer!, ellie.current?.querySelector('.ellie-pt-mouth'))
    const item = plateEls.current[i]?.querySelector<HTMLElement>('.ed-food')
    const flight = throwTo(layer, item ?? null, mouthPt?.x ?? 0, mouthPt?.y ?? 0, 620)
    setPlates((ps) => ps.map((f, k) => (k === i ? null : f)))
    await flight
    if (!flow.alive(t)) return
    sfx.chomp()
    sfx.munch()
    setMouth('chew')
    setEyes('happy')
    act('ellie--munch', 900)
    if (mouthPt) burst(layer, mouthPt.x, mouthPt.y, { emoji: ['✨', food.emoji ?? '✨'], count: 6, size: 20, spread: 70 })
    fed.current += 1
    const n = fed.current
    await say([food.name, p.yum])
    if (!flow.alive(t)) return
    setMouth('smile')
    setEyes('open')
    busy.current = false

    if (n >= FULL_AT) return void full()

    // Refill the plate; a hot idli arrives on the third refill.
    const next = n === 3 ? IDLI : draw()
    setPlates((ps) => ps.map((f, k) => (k === i ? next : f)))
    if (next.id === 'idli') {
      setHot(true)
      setPhase('blow')
      await wait(500)
      if (!flow.alive(t)) return
      setMouth('o')
      await say([p.idli, p.hot])
      if (!flow.alive(t)) return
      const r = await listen(6000)
      if (!flow.alive(t)) return
      if (r.heard) void blow(false)
      else setHand(handOver(i))
      return
    }
    if (n >= 2) {
      // From the third bite on, Ellie asks for something on the table.
      await wait(400)
      if (!flow.alive(t)) return
      const choices = platesRef.current.filter((f): f is Food => !!f && f.id !== 'idli')
      const w = choices[Math.floor(Math.random() * choices.length)]
      setWant(w.id)
      await say(w.want ?? w.name)
    }
  }

  /** Blow on the hot idli (by voice or by tapping it). */
  const blow = async (tapped: boolean) => {
    const t = flow.next()
    stop()
    setHand(null)
    const i = platesRef.current.findIndex((f) => f?.id === 'idli')
    const c = centerOf(fx.current!, plateEls.current[i])
    sfx.whoosh()
    if (c) burst(fx.current, c.x, c.y - 30, { emoji: '💨', count: 7, size: 34, spread: 90, lift: 50 })
    setHot(false)
    setPhase('feed')
    setMouth('laugh')
    await say(tapped ? p.cool : [p.heardYou, p.cool])
    if (!flow.alive(t)) return
    setMouth('smile')
    setWant('idli')
  }

  const full = async () => {
    const t = flow.next()
    setPhase('full')
    setWant(null)
    setPlates([null, null, null])
    setMouth('o')
    act('ellie--full', 2400)
    await say(p.full)
    if (!flow.alive(t)) return
    sfx.burp()
    act('ellie--burp', 900)
    await wait(500)
    if (!flow.alive(t)) return
    setMouth('laugh')
    setEyes('happy')
    sfx.giggle()
    await say(p.burp)
    if (!flow.alive(t)) return
    sfx.tada()
    setParty((x) => x + 1)
    setMood('ellie--dance')
    const c = centerOf(fx.current!, ellie.current)
    if (c) burst(fx.current, c.x, c.y, { emoji: ['💛', '⭐', '✨'], count: 14, spread: 180 })
    await say(p.allGone)
    if (!flow.alive(t)) return
    setPhase('done')
    onDone()
    await wait(2500)
    if (flow.alive(t)) {
      setMood('')
      setEyes('open')
      setMouth('smile')
    }
  }

  // ---------- gentle hints when nothing happens ----------

  const handOver = (i: number) => {
    const el = plateEls.current[i]
    if (!el || !scene.current) return null
    const r = el.getBoundingClientRect()
    const pt = local(scene.current, r.left + r.width * 0.6, r.top + r.height * 0.55)
    return pt
  }

  useIdle(phase === 'feed' || phase === 'blow', (n) => {
    if (busy.current) return
    const target = want ?? (hot ? 'idli' : null)
    const i = target ? plates.findIndex((f) => f?.id === target) : Math.floor(Math.random() * 3)
    wiggle(plateEls.current[i])
    if (n === 1) void say(target === 'idli' ? p.hot : (plates.find((f) => f?.id === want)?.want ?? p.feedEllie))
    else setHand(handOver(i))
  })

  const pressScene = (e: React.PointerEvent) => {
    setHand(null)
    // Any touch on empty space gets a tiny sparkle, so mashing always does something.
    if ((e.target as HTMLElement).closest('button, .ellie')) return
    const pt = local(fx.current!, e.clientX, e.clientY)
    burst(fx.current, pt.x, pt.y, { emoji: '✨', count: 3, size: 18, spread: 40, lift: 10 })
  }

  const wantFood = want ? (plates.find((f) => f?.id === want) ?? (want === 'idli' ? IDLI : null)) : null
  const hintIdx = misses >= 2 && want ? plates.findIndex((f) => f?.id === want) : -1

  return (
    <div ref={scene} className="ed-scene ed-kitchen" onPointerDown={pressScene}>
      <div className="ed-kitchen__window">
        <div className="ed-kitchen__sun" />
        <div className="ed-kitchen__cloud" />
      </div>
      <div className="ed-kitchen__shelf">
        <span>🍯</span>
        <span>🪴</span>
      </div>

      <div className="ed-kitchen__ellie">
        <Ellie ref={ellie} mouth={mouth} eyes={eyes} className={mood} onClick={tapEllie} />
        <ListenBadge on={listening} badge={badge} className="ed-kitchen__listen" />
        {wantFood && (
          <div className="ed-think" key={wantFood.id}>
            <span className="ed-think__dot ed-think__dot--1" />
            <span className="ed-think__dot ed-think__dot--2" />
            <div className="ed-think__cloud">{wantFood.emoji ? <span>{wantFood.emoji}</span> : <Idli hot={false} />}</div>
          </div>
        )}
      </div>

      <div className="ed-table">
        <div className="ed-plates">
          {plates.map((f, i) => (
            <button
              key={i}
              ref={(el) => {
                plateEls.current[i] = el
              }}
              type="button"
              className={`ed-plate ${i === hintIdx ? 'ed-glow' : ''}`}
              onClick={() => void tapPlate(i)}
              aria-label={f ? f.id : 'empty plate'}
            >
              {f && <FoodArt key={`${f.id}-${fed.current}`} food={f} hot={hot} />}
            </button>
          ))}
        </div>
      </div>

      {hand && (
        <span className="ed-hand" style={{ left: hand.x, top: hand.y }}>
          👆
        </span>
      )}
      <div ref={fx} className="ed-fx" />
      {party > 0 && <Confetti burst={party} pieces={['🍌', '🍎', '⭐', '💛', '🥭']} />}
    </div>
  )
}

function FoodArt({ food, hot }: { food: Food; hot: boolean }): ReactNode {
  return (
    <span className={`ed-food ${food.id === 'idli' ? 'ed-food--idli' : ''}`}>
      {food.emoji ?? <Idli hot={hot} />}
    </span>
  )
}
