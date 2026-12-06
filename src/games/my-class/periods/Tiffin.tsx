import { useEffect, useRef, useState } from 'react'
import { numberPhrase, say, type Sayable } from '../../../lib/speech'
import { sfx } from '../../../lib/sound'
import { pick, randInt, shuffle } from '../../../lib/random'
import { Food } from '../Food'
import { KIDS } from '../kids'
import p from '../phrases.json'
import { useAlive, wait, type Ctx, type FoodKind } from '../types'

const FOODS: FoodKind[] = ['idli', 'vada', 'dosa', 'laddu']
const NAMES: Record<FoodKind, { en: string; ta?: string }> = { idli: p.f_idli, vada: p.f_vada, dosa: p.f_dosa, laddu: p.f_laddu }

type Ask = { kid: number; food: FoodKind; n: number }

/** Tiffin time: a few children forgot their lunch; share from the teacher's tiffin carrier, counting out each piece. */
export default function Tiffin({ ctx }: { ctx: Ctx }) {
  const alive = useAlive()
  const asks = useRef<Ask[]>([])
  const [round, setRound] = useState(-1)
  const [given, setGiven] = useState(0)
  const [wiggle, setWiggle] = useState<FoodKind | null>(null)
  const busy = useRef(true)

  useEffect(() => {
    const who = shuffle(KIDS.map((_, i) => i)).slice(0, 4)
    const counts = [...shuffle([1, 2, 3]), randInt(3, 4)]
    asks.current = who.map((kid, r) => ({ kid, food: pick(FOODS), n: counts[r] }))
    ctx.patch('all', { desk: '🍱' })
    ctx.onKid.current = (i) => {
      const a = asks.current[roundRef.current]
      if (a && a.kid === i && !busy.current) void ask(a)
      else sfx.giggle()
    }
    void (async () => {
      await say(p.tf_start)
      if (!alive.current) return
      ctx.patch('all', { desk: '🍛' })
      ctx.patch(who, { desk: undefined })
      sfx.munch()
      await wait(400)
      await say(p.tf_share)
      startRound(0)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const roundRef = useRef(round)
  roundRef.current = round

  const ask = async (a: Ask) => {
    busy.current = true
    await ctx.kidSay(a.kid, [p.k_iWant, numberPhrase(a.n), NAMES[a.food], p.k_please] as Sayable)
    busy.current = false
  }

  const startRound = (r: number) => {
    if (!alive.current) return
    const a = asks.current[r]
    setRound(r)
    setGiven(0)
    ctx.patch(a.kid, { stand: true, mouth: 'sad', bubble: '🍽️', plate: { food: a.food, n: 0 } })
    void ask(a)
  }

  const give = async (f: FoodKind) => {
    const a = asks.current[round]
    if (!a || busy.current) return
    if (f !== a.food) {
      sfx.boing()
      setWiggle(f)
      ctx.later(() => setWiggle(null), 500)
      busy.current = true
      await ctx.kidSay(a.kid, p.k_notThat)
      await ask(a)
      return
    }
    const n = given + 1
    setGiven(n)
    sfx.pop()
    ctx.patch(a.kid, { plate: { food: f, n } })
    busy.current = true
    await say(numberPhrase(n))
    if (!alive.current) return
    if (n < a.n) {
      busy.current = false
      return
    }
    ctx.patch(a.kid, { bubble: undefined, mouth: 'laugh', eyes: 'happy', act: 'bounce' })
    sfx.munch()
    await ctx.kidSay(a.kid, p.k_yummy)
    if (!alive.current) return
    ctx.patch(a.kid, { stand: false, act: 'idle', eyes: 'open' })
    if (round + 1 < asks.current.length) {
      busy.current = false
      return startRound(round + 1)
    }
    await say(p.tf_eat)
    ctx.patch('all', { mouth: 'talk', arms: 'hold' })
    sfx.munch()
    await wait(800)
    sfx.munch()
    await wait(900)
    if (!alive.current) return
    ctx.patch('all', { mouth: 'smile', arms: 'down', plate: undefined, desk: undefined })
    sfx.burp()
    await wait(500)
    sfx.giggle()
    ctx.patch('all', { mouth: 'laugh', eyes: 'happy' })
    await say(p.tf_done)
    if (alive.current) ctx.done()
  }

  const a = asks.current[round]
  return (
    <div className="mc-boardarea">
      <div className="mc-carrier">
        {a && (
          <div className="mc-want">
            {Array.from({ length: a.n }, (_, i) => (
              <span key={i} className={i < given ? 'mc-want__got' : ''}>
                <Food kind={a.food} />
              </span>
            ))}
          </div>
        )}
        <div className="mc-foods">
          {FOODS.map((f) => (
            <button key={f} className={`mc-foodbtn ${wiggle === f ? 'mc-wiggle' : ''}`} onClick={() => void give(f)} aria-label={f}>
              <Food kind={f} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
