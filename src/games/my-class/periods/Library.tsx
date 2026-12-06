import { useEffect, useRef, useState } from 'react'
import { say } from '../../../lib/speech'
import { sfx } from '../../../lib/sound'
import { shuffle } from '../../../lib/random'
import { KIDS } from '../kids'
import p from '../phrases.json'
import { useAlive, wait, type Ctx } from '../types'

const BOOKS = [
  { id: 'elephant', pic: '🐘', color: '#9fb4ff', line: p.k_b_elephant },
  { id: 'rocket', pic: '🚀', color: '#ff9f9f', line: p.k_b_rocket },
  { id: 'fish', pic: '🐟', color: '#7fd6e8', line: p.k_b_fish },
  { id: 'flower', pic: '🌸', color: '#ffc2e2', line: p.k_b_flower },
  { id: 'train', pic: '🚂', color: '#ffd36e', line: p.k_b_train },
  { id: 'lion', pic: '🦁', color: '#ffb36b', line: p.k_b_lion },
  { id: 'moon', pic: '🌙', color: '#b9a3ff', line: p.k_b_moon },
  { id: 'turtle', pic: '🐢', color: '#9be29b', line: p.k_b_turtle },
]
const ROUNDS = 5

/** Library: a child comes up wanting a book (thought bubble); find the matching cover on the shelf. */
export default function Library({ ctx }: { ctx: Ctx }) {
  const alive = useAlive()
  const plan = useRef(
    (() => {
      const kids = shuffle(KIDS.map((_, i) => i)).slice(0, ROUNDS)
      const books = shuffle(BOOKS).slice(0, ROUNDS)
      return kids.map((kid, r) => ({ kid, book: books[r] }))
    })(),
  )
  const [round, setRound] = useState(-1)
  const [given, setGiven] = useState<string[]>([])
  const [wiggle, setWiggle] = useState<string | null>(null)
  const busy = useRef(true)
  const roundRef = useRef(round)
  roundRef.current = round

  useEffect(() => {
    ctx.setScene('library')
    ctx.patch('all', { at: 'group', act: 'squat', stand: true })
    ctx.onKid.current = (i) => {
      const r = plan.current[roundRef.current]
      if (r && r.kid === i && !busy.current) void ask()
      else sfx.giggle()
    }
    void (async () => {
      await say(p.lb_start)
      ctx.patch('all', { arms: 'raise' })
      sfx.giggle()
      await wait(900)
      next(0)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const ask = async () => {
    const r = plan.current[roundRef.current]
    busy.current = true
    await ctx.kidSay(r.kid, r.book.line)
    busy.current = false
  }

  const next = (n: number) => {
    if (!alive.current) return
    const r = plan.current[n]
    ctx.patch('all', { arms: 'down' })
    roundRef.current = n
    setRound(n)
    ctx.walk(r.kid, 'front')
    ctx.later(() => {
      ctx.patch(r.kid, { bubble: r.book.pic, act: 'idle' })
      void ask()
    }, 1700)
  }

  const take = async (id: string) => {
    const r = plan.current[round]
    if (!r || busy.current) return
    if (id !== r.book.id) {
      sfx.boing()
      setWiggle(id)
      ctx.later(() => setWiggle(null), 500)
      return void ask()
    }
    busy.current = true
    sfx.chime()
    setGiven((g) => [...g, id])
    ctx.patch(r.kid, { bubble: undefined, held: r.book.pic, arms: 'hold', eyes: 'happy', act: 'bounce' })
    await ctx.kidSay(r.kid, p.k_thankYou)
    if (!alive.current) return
    ctx.walk(r.kid, 'group')
    ctx.later(() => ctx.patch(r.kid, { act: 'squat', eyes: 'open' }), 1700)
    await wait(1700)
    if (round + 1 < ROUNDS) return next(round + 1)
    ctx.patch('all', { arms: 'hold', held: '📖', act: 'squat' })
    plan.current.forEach((x) => ctx.patch(x.kid, { held: x.book.pic }))
    sfx.sparkle()
    await say(p.lb_done)
    if (alive.current) ctx.done()
  }

  return (
    <div className="mc-shelf">
      {[0, 1].map((row) => (
        <div key={row} className="mc-shelf__row">
          {BOOKS.slice(row * 4, row * 4 + 4).map((b) => (
            <button
              key={b.id}
              className={`mc-book ${given.includes(b.id) ? 'mc-book--gone' : ''} ${wiggle === b.id ? 'mc-wiggle' : ''}`}
              style={{ background: b.color }}
              onClick={() => void take(b.id)}
              aria-label={`${b.id} book`}
            >
              <span>{b.pic}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
