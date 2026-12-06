import { useEffect, useRef, useState } from 'react'
import MicButton from '../../../components/MicButton'
import { numberPhrase, say } from '../../../lib/speech'
import { sfx } from '../../../lib/sound'
import { randInt } from '../../../lib/random'
import Kid, { FACE } from '../Kid'
import { KIDS } from '../kids'
import p from '../phrases.json'
import { useAlive, wait, type Ctx } from '../types'

/** The register: tap a face (or call the name into the mic), the child stands: "Present, Miss!" */
export default function Attendance({ ctx }: { ctx: Ctx }) {
  const alive = useAlive()
  const [ticked, setTicked] = useState<boolean[]>(() => KIDS.map(() => false))
  const [calling, setCalling] = useState<number | null>(null)
  const [micKey] = useState(0)
  const busy = useRef(true)
  const hiding = useRef(randInt(3, 8))
  const seeking = useRef<number | null>(null)
  const tickedRef = useRef(ticked)
  tickedRef.current = ticked

  useEffect(() => {
    ctx.patch(hiding.current, { at: 'hide' })
    void (async () => {
      await wait(900)
      if (!alive.current) return
      await say([p.att_start, p.att_mic])
      busy.current = false
    })()
    ctx.onKid.current = (i) => call(i)
    ctx.onDesk.current = (i) => {
      if (seeking.current === null) return call(i)
      if (i === seeking.current) return void found(i)
      sfx.boing()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const tick = (i: number) => {
    sfx.chalk()
    later(() => sfx.chalk(), 120)
    setTicked((t) => t.map((v, j) => v || j === i))
  }
  const later = ctx.later

  const call = async (i: number) => {
    if (busy.current || tickedRef.current[i] || seeking.current !== null) return
    busy.current = true
    setCalling(i)
    sfx.pop()
    await say(KIDS[i].name)
    if (!alive.current) return
    if (i === hiding.current) {
      seeking.current = i
      sfx.giggle()
      await say(p.att_hiding)
      busy.current = false
      return
    }
    ctx.patch(i, { stand: true, arms: 'raise', eyes: 'happy' })
    await ctx.kidSay(i, p.k_present)
    if (!alive.current) return
    tick(i)
    ctx.patch(i, { stand: false, arms: 'down', eyes: 'open' })
    after()
  }

  const found = async (i: number) => {
    seeking.current = null
    busy.current = true
    sfx.slideUp()
    ctx.patch(i, { at: 'seat', stand: true, act: 'bounce', arms: 'raise', eyes: 'happy' })
    await ctx.kidSay(i, p.k_peekaboo)
    if (!alive.current) return
    tick(i)
    ctx.patch(i, { stand: false, act: 'idle', arms: 'down', eyes: 'open' })
    after()
  }

  const after = async () => {
    setCalling(null)
    const left = tickedRef.current.filter((t) => !t).length - 1 // this tick hasn't landed yet
    if (left > 0) {
      busy.current = false
      return
    }
    await wait(500)
    await say(p.att_count)
    for (let n = 0; n < KIDS.length; n++) {
      if (!alive.current) return
      ctx.patch(n, { stand: true, act: 'bounce', eyes: 'happy' })
      sfx.note(n)
      await say(numberPhrase(n + 1))
      ctx.patch(n, { stand: false, act: 'idle', eyes: 'open' })
    }
    if (!alive.current) return
    ctx.patch('all', { stand: true, arms: 'up', mouth: 'laugh' })
    await say(p.att_all)
    if (alive.current) ctx.done()
  }

  const nextUnticked = () => ticked.findIndex((t, i) => !t && i !== seeking.current)

  return (
    <>
      <div className="mc-boardarea">
        <div className="mc-register">
          {KIDS.map((k, i) => (
            <button key={k.id} className={`mc-reg ${calling === i ? 'mc-reg--calling' : ''}`} onClick={() => void call(i)}>
              <span className="mc-reg__face">
                <Kid look={k.look} crop={FACE} eyes={ticked[i] ? 'happy' : 'open'} />
              </span>
              <span className="mc-reg__box">{ticked[i] ? '✔' : ''}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mc-tray">
        <MicButton
          startKey={micKey}
          words={false}
          maxMs={6000}
          className="mc-mic"
          onResult={(r) => {
            const i = nextUnticked()
            if (r.heard && i >= 0) void call(i)
          }}
        />
      </div>
    </>
  )
}
