import { useEffect, useRef, useState } from 'react'
import { numberPhrase, say, type Phrase } from '../../../lib/speech'
import { sfx } from '../../../lib/sound'
import { randInt } from '../../../lib/random'
import Kid, { type KidAct, type KidArms } from '../Kid'
import { KIDS } from '../kids'
import p from '../phrases.json'
import { useAlive, wait, type Ctx } from '../types'

type Move = { id: string; line: Phrase; arms: KidArms; act: KidAct; /** alternate with standing on each count */ pulse?: boolean }
const MOVES: Move[] = [
  { id: 'up', line: p.mv_up, arms: 'up', act: 'idle' },
  { id: 'out', line: p.mv_out, arms: 'out', act: 'wobble' },
  { id: 'jump', line: p.mv_jump, arms: 'up', act: 'jump' },
  { id: 'toes', line: p.mv_toes, arms: 'down', act: 'squat', pulse: true },
  { id: 'wave', line: p.mv_wave, arms: 'wave', act: 'idle' },
]
const CARD_KID = KIDS[4].look

/** Playground P.T.: pick a move card, blow the whistle, the class copies (one is always a bit late). */
export default function PT({ ctx }: { ctx: Ctx }) {
  const alive = useAlive()
  const [chosen, setChosen] = useState<Move | null>(null)
  const [done, setDone] = useState<string[]>([])
  const busy = useRef(true)

  useEffect(() => {
    ctx.setScene('ground')
    ctx.patch('all', { at: 'group', act: 'walk', stand: true })
    ctx.later(() => ctx.patch('all', { act: 'idle' }), 1200)
    sfx.whistle()
    ctx.onKid.current = (i) => {
      sfx.giggle()
      ctx.patch(i, { act: 'bounce', eyes: 'happy' })
      ctx.later(() => ctx.patch(i, { act: 'idle', eyes: 'open' }), 1000)
    }
    void (async () => {
      await say([p.pt_start, p.pt_pick])
      busy.current = false
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (m: Move) => {
    if (busy.current) return
    sfx.pop()
    setChosen(m)
    void say([m.line, p.pt_whistle])
  }

  const whistle = async () => {
    if (busy.current) return
    sfx.whistle()
    const m = chosen
    if (!m) return void say(p.pt_pick)
    busy.current = true
    setChosen(null)
    const late = randInt(0, KIDS.length - 1)
    const others = KIDS.map((_, i) => i).filter((i) => i !== late)
    for (let n = 1; n <= 3; n++) {
      if (!alive.current) return
      const on = !m.pulse || n % 2 === 1
      const pose = on ? { arms: m.arms, act: m.act, mouth: 'laugh' as const } : { arms: 'down' as const, act: 'idle' as const }
      ctx.patch(others, pose)
      ctx.later(() => ctx.patch(late, n === 1 ? { ...pose, act: m.act === 'idle' ? 'wobble' : pose.act } : pose), 450)
      sfx.note(n * 2)
      await say(numberPhrase(n))
      await wait(250)
    }
    if (!alive.current) return
    ctx.patch('all', { arms: 'down', act: 'idle', mouth: 'smile', eyes: 'happy' })
    sfx.chime()
    const all = [...new Set([...done, m.id])]
    setDone(all)
    if (all.length >= 4) {
      await say(p.pt_done)
      if (alive.current) ctx.done()
      return
    }
    await say(p.pt_pick)
    busy.current = false
  }

  return (
    <>
      <div className="mc-cards">
        {MOVES.map((m) => (
          <button key={m.id} className={`mc-card ${chosen?.id === m.id ? 'mc-card--on' : ''}`} onClick={() => choose(m)}>
            <Kid look={CARD_KID} arms={m.arms} act={m.act === 'wobble' ? 'idle' : m.act} mouth="laugh" />
            {done.includes(m.id) && <span className="mc-card__tick">✔</span>}
          </button>
        ))}
      </div>
      <div className="mc-tray">
        <button className={`mc-whistle ${chosen ? 'mc-pulse' : ''}`} onClick={() => void whistle()} aria-label="Blow the whistle">
          <svg viewBox="0 0 100 70" aria-hidden="true">
            <path d="M10 30 Q10 8 34 8 L90 8 L90 26 L60 26 Q64 34 62 44 Q56 64 34 64 Q10 64 10 40Z" fill="#c9d3dd" stroke="#4a3b5c" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="35" cy="38" r="12" fill="#8a97a6" stroke="#4a3b5c" strokeWidth="4" />
            <path d="M90 17 Q98 30 84 40" fill="none" stroke="#e84a5f" strokeWidth="4" />
          </svg>
        </button>
      </div>
    </>
  )
}
