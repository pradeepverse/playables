import { useEffect, useRef, useState } from 'react'
import { say } from '../../../lib/speech'
import { sfx } from '../../../lib/sound'
import { KIDS } from '../kids'
import p from '../phrases.json'
import { useAlive, wait, type Ctx } from '../types'

/** End of the day: a star sticker for every child, then the home bell and "Bye bye, Miss!" */
export default function HomeTime({ ctx }: { ctx: Ctx }) {
  const alive = useAlive()
  const [stars, setStars] = useState<boolean[]>(() => KIDS.map(() => false))
  const [bell, setBell] = useState(false)
  const starsRef = useRef(stars)
  starsRef.current = stars
  const rung = useRef(false)

  useEffect(() => {
    ctx.patch('all', { arms: 'out' }) // hands out for a sticker
    ctx.onKid.current = (i) => void give(i)
    ctx.onDesk.current = (i) => void give(i)
    void say(p.hm_start)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const give = async (i: number) => {
    if (starsRef.current[i]) {
      sfx.giggle()
      return
    }
    const next = starsRef.current.map((s, j) => s || j === i)
    starsRef.current = next
    setStars(next)
    sfx.sparkle()
    ctx.patch(i, { star: true, arms: 'down', stand: true, act: 'bounce', eyes: 'happy' })
    await ctx.kidSay(i, p.k_thankYou)
    if (!alive.current) return
    ctx.patch(i, { stand: false, act: 'idle' })
    if (next.every(Boolean) && !bell) {
      setBell(true)
      await wait(300)
      void say(p.hm_bell)
    }
  }

  const ring = async () => {
    if (rung.current) return
    rung.current = true
    setBell(false)
    sfx.bell(5)
    ctx.patch('all', { stand: true, arms: 'wave', mouth: 'laugh', eyes: 'happy' })
    await wait(900)
    await ctx.kidSay('all', p.k_bye, 5)
    if (!alive.current) return
    ctx.walk('all', 'door', 220)
    await wait(9 * 220 + 1200)
    sfx.tada()
    await say(p.hm_done)
    if (alive.current) ctx.done()
  }

  return (
    <>
      <div className="mc-boardarea">
        <div className="mc-starchart">
          {KIDS.map((k, i) => (
            <span key={k.id} className={stars[i] ? 'on' : ''}>
              {stars[i] ? '⭐' : '☆'}
            </span>
          ))}
        </div>
      </div>
      {bell && (
        <button className="mc-bigbell mc-pulse" onClick={() => void ring()} aria-label="Ring the home bell">
          🔔
        </button>
      )}
    </>
  )
}
