import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Confetti from '../../components/Confetti'
import MicButton from '../../components/MicButton'
import Character from '../../components/chennai/Character'
import { say, sayKid, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { pick } from '../../lib/random'
import { useLater } from '../../lib/useLater'
import Kid from './Kid'
import { KIDS, type Mischief } from './kids'
import { seat, spotPos, usePortrait, type Scene, type Spot } from './layout'
import { CALM, type Ctx, type KidState, type PeriodId, type Progress, type Who } from './types'
import { Food } from './Food'
import Attendance from './periods/Attendance'
import Lesson from './periods/Lesson'
import PT from './periods/PT'
import Tiffin from './periods/Tiffin'
import Library from './periods/Library'
import HomeTime from './periods/HomeTime'
import p from './phrases.json'
import './Kid.css'
import './MyClass.css'

const STORE = 'my-class'

const PERIODS: { id: PeriodId; icon: string; name: Sayable }[] = [
  { id: 'attendance', icon: '📋', name: p.p_attendance },
  { id: 'lesson', icon: '🔤', name: p.p_lesson },
  { id: 'pt', icon: '🤸', name: p.p_pt },
  { id: 'tiffin', icon: '🍱', name: p.p_tiffin },
  { id: 'library', icon: '📚', name: p.p_library },
  { id: 'home', icon: '⭐', name: p.p_home },
]

type Phase = 'bell' | 'arrive' | 'noisy' | 'greet' | 'hub' | 'leaving' | PeriodId

const fresh = (at: KidState['at']): KidState => ({ at, stand: false, act: 'idle', arms: 'down', mouth: 'smile', eyes: 'open' })

const MISCHIEF_LOOK: Record<Mischief, Partial<KidState>> = {
  sleep: { act: 'sleep', eyes: 'closed', mouth: 'o', bubble: '💤' },
  dance: { act: 'dance', stand: true, mouth: 'laugh', eyes: 'happy', bubble: '🎵' },
  hiccup: { act: 'hiccup', mouth: 'o', eyes: 'wide', bubble: 'hic!' },
  window: { act: 'idle', bubble: '🐦' },
  eat: { arms: 'hold', mouth: 'talk', held: '🍌' },
  plane: { arms: 'raise', mouth: 'laugh', eyes: 'happy' },
  handup: { stand: true, arms: 'raise', mouth: 'talk', bubble: '🙋' },
  chat: { mouth: 'talk', bubble: '💬' },
}

export default function MyClass() {
  const later = useLater()
  const portrait = usePortrait()
  const [progress, setProgress] = useState<Progress>(() => load(STORE, { day: 1, done: [], letter: 0 }))
  const [phase, setPhase] = useState<Phase>('bell')
  const [scene, setScene] = useState<Scene>('class')
  const [kids, setKids] = useState<KidState[]>(() => KIDS.map(() => fresh('door')))
  const [burst, setBurst] = useState(0)
  const [micKey, setMicKey] = useState(0)
  const kidsRef = useRef(kids)
  kidsRef.current = kids
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const onKid = useRef<((i: number) => void) | null>(null)
  const onDesk = useRef<((i: number) => void) | null>(null)
  const fixes = useRef(0)

  const ids = (who: Who) => (who === 'all' ? KIDS.map((_, i) => i) : typeof who === 'number' ? [who] : who)

  const patch = useCallback((who: Who, part: Partial<KidState>) => {
    const set = new Set(ids(who))
    setKids((ks) => ks.map((k, i) => (set.has(i) ? { ...k, ...part } : k)))
  }, [])

  const walk = useCallback(
    (who: Who, at: Spot, step = 0) => {
      ids(who).forEach((i, n) => {
        const go = () => {
          patch(i, { at, act: 'walk', bubble: undefined })
          later(() => setKids((ks) => ks.map((k, j) => (j === i && k.act === 'walk' ? { ...k, act: 'idle' } : k))), 1650)
        }
        if (step) later(go, n * step)
        else go()
      })
    },
    [later, patch],
  )

  const kidSay = useCallback(
    async (who: Who, line: Sayable, voices = 1) => {
      patch(who, { mouth: 'talk' })
      await sayKid(line, { voices })
      patch(who, { mouth: 'smile' })
    },
    [patch],
  )

  const saveProgress = useCallback((part: Partial<Progress>) => {
    setProgress((pr) => {
      const next = { ...pr, ...part }
      save(STORE, next)
      return next
    })
  }, [])

  // ---------- intro: bell → kids rush in → clap → "Good morning, teacher!" ----------

  useEffect(() => {
    if (phase !== 'bell') return
    later(() => phaseRef.current === 'bell' && void say(p.intro), 500)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const ringBell = () => {
    if (phase !== 'bell') return
    sfx.bell(4)
    setPhase('arrive')
    void say(p.hereTheyCome)
    setKids(KIDS.map(() => fresh('door')))
    walk('all', 'seat', 260)
    later(() => {
      // Total chaos (the fun kind).
      const wild: [number, Mischief][] = [[5, 'dance'], [2, 'chat'], [8, 'chat'], [6, 'plane'], [4, 'hiccup'], [3, 'dance']]
      wild.forEach(([i, m]) => patch(i, { ...MISCHIEF_LOOK[m], mischief: m }))
      patch([0, 1, 7], { mouth: 'talk', stand: true })
      setPhase('noisy')
      sfx.giggle()
      later(() => sfx.giggle(), 700)
      void say(p.noisy)
    }, 9 * 260 + 1700)
  }

  const clap = () => {
    sfx.clap()
    const ph = phaseRef.current
    const wanderers = kidsRef.current.map((k, i) => (k.at === 'window' ? i : -1)).filter((i) => i >= 0)
    if (wanderers.length) walk(wanderers, 'seat')
    patch('all', { ...CALM, arms: 'shh', mouth: 'o', eyes: 'wide', stand: ph === 'noisy' })
    if (ph === 'noisy') {
      setPhase('greet')
      later(async () => {
        patch('all', { arms: 'down', mouth: 'smile', eyes: 'open' })
        await kidSay('all', p.k_goodMorning, 5)
        if (phaseRef.current !== 'greet') return
        await say(p.sayBack)
        if (phaseRef.current === 'greet') setMicKey((k) => k + 1)
      }, 900)
    } else {
      void kidSay('all', p.k_shh, 4)
      later(() => patch('all', { arms: 'down', mouth: 'smile', eyes: 'open' }), 1600)
    }
  }

  const greeted = async () => {
    if (phaseRef.current !== 'greet') return
    setPhase('hub')
    sfx.chime()
    await say(p.sitDown)
    patch('all', { stand: false })
    await kidSay('all', p.k_thankYou, 5)
    if ((phaseRef.current as Phase) === 'hub') void say(p.pickPeriod)
  }

  // ---------- the timetable hub, with mischief ----------

  useEffect(() => {
    if (phase !== 'hub') return
    let stopped = false
    const tick = () => {
      if (stopped || phaseRef.current !== 'hub') return
      const ks = kidsRef.current
      const busy = ks.filter((k) => k.mischief).length
      if (busy < 2 && Math.random() < 0.55) {
        const free = ks.map((_, i) => i).filter((i) => !ks[i].mischief && ks[i].at === 'seat' && ks[i].act !== 'walk')
        if (free.length) {
          const i = pick(free)
          const m: Mischief = Math.random() < 0.6 ? KIDS[i].quirk : pick(['sleep', 'dance', 'hiccup', 'window', 'eat', 'plane', 'chat'] as Mischief[])
          startMischief(i, m)
        }
      }
      if (ks.some((k) => k.mischief === 'sleep')) sfx.snore()
      if (ks.some((k) => k.mischief === 'eat')) sfx.munch()
      later(tick, 3200)
    }
    later(tick, 4500)
    return () => void (stopped = true)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const startMischief = (i: number, m: Mischief) => {
    if (m === 'window') {
      walk(i, 'window')
      later(() => patch(i, { ...MISCHIEF_LOOK.window, mischief: 'window' }), 1700)
      patch(i, { mischief: 'window' })
      return
    }
    if (m === 'chat') {
      const row = Math.floor(i / 3)
      const friend = i % 3 < 2 ? i + 1 : i - 1
      if (Math.floor(friend / 3) !== row || kidsRef.current[friend].mischief || kidsRef.current[friend].at !== 'seat') return
      patch([i, friend], { ...MISCHIEF_LOOK.chat, mischief: 'chat' })
      sfx.giggle()
      return
    }
    if (m === 'sleep') sfx.yawn()
    patch(i, { ...MISCHIEF_LOOK[m], mischief: m })
  }

  const fixKid = async (i: number) => {
    const k = kidsRef.current[i]
    const m = k.mischief
    if (!m) {
      // A happy hello: hear their name.
      sfx.giggle()
      patch(i, { act: 'bounce', eyes: 'happy' })
      later(() => patch(i, { act: 'idle', eyes: 'open' }), 1000)
      void say(KIDS[i].name)
      return
    }
    sfx.pop()
    const whoAll = m === 'chat' ? kidsRef.current.map((x, j) => (x.mischief === 'chat' ? j : -1)).filter((j) => j >= 0) : [i]
    patch(whoAll, { ...CALM, eyes: 'wide', stand: m === 'handup' || m === 'sleep' })
    if (m === 'window') walk(i, 'seat')
    if (m === 'hiccup') patch(i, { held: '🥛' })
    const line = m === 'sleep' ? p.k_awake : m === 'hiccup' ? p.k_hic : m === 'handup' ? p.k_knowIt : p.k_sorry
    await kidSay(whoAll, line, whoAll.length)
    patch(whoAll, { ...CALM })
    fixes.current++
    if (fixes.current % 4 === 0) {
      sfx.sparkle()
      void say(p.goodTeacher)
    }
  }

  const planeKid = kids.findIndex((k) => k.mischief === 'plane')

  // ---------- periods ----------

  const startPeriod = (id: PeriodId) => {
    if (phaseRef.current !== 'hub') return
    sfx.chime()
    void say(PERIODS.find((x) => x.id === id)!.name)
    const wanderers = kidsRef.current.map((k, i) => (k.at !== 'seat' ? i : -1)).filter((i) => i >= 0)
    if (wanderers.length) walk(wanderers, 'seat')
    patch('all', { ...CALM })
    setPhase('leaving')
    later(() => {
      setKids((ks) => ks.map((k) => ({ ...k, ...CALM, at: 'seat' })))
      setPhase(id)
    }, 1200)
  }

  const finishPeriod = useCallback(() => {
    const id = phaseRef.current as PeriodId
    onKid.current = null
    onDesk.current = null
    sfx.fanfare()
    setBurst((b) => b + 1)
    if (id === 'home') {
      saveProgress({ day: progress.day + 1, done: [] })
      setScene('class')
      setPhase('bell')
      setKids(KIDS.map(() => fresh('door')))
      return
    }
    saveProgress({ done: [...new Set([...progress.done, id])] })
    setPhase('hub')
    setScene('class')
    setKids(KIDS.map(() => ({ ...fresh('seat') })))
    void (async () => {
      await say(p.periodDone)
      if (phaseRef.current === 'hub') void say(p.pickPeriod)
    })()
  }, [progress, saveProgress])

  const ctx: Ctx = {
    kids, patch, walk, kidSay, setScene, onKid, onDesk, later, progress, saveProgress, done: finishPeriod,
  }

  const tapKid = (i: number) => {
    if (onKid.current) return onKid.current(i)
    if (phase === 'hub') return void fixKid(i)
    if (phase === 'noisy') {
      sfx.boing()
      void say(p.noisy)
    }
  }
  const tapDesk = (i: number) => {
    if (onDesk.current) return onDesk.current(i)
    tapKid(i)
  }

  const next = PERIODS.find((x) => !progress.done.includes(x.id))?.id
  const showClap = phase === 'noisy' || phase === 'hub'

  const room = useMemo(() => <Backdrop scene={scene} />, [scene])

  return (
    <div className={`mc mc--${scene} ${portrait ? 'mc--portrait' : 'mc--landscape'}`}>
      {room}

      {scene === 'class' &&
        KIDS.map((_, i) => {
          const s = seat(i, portrait)
          const k = kids[i]
          return (
            <div
              key={`desk${i}`}
              className="mc-desk"
              style={{ left: `${s.x}%`, top: `${s.y}%`, zIndex: Math.round(s.y * 3) + 1 }}
              onPointerDown={() => tapDesk(i)}
            >
              <div className="mc-desk__top">
                {k.desk && <span className="mc-desk__thing">{k.desk}</span>}
                {k.plate &&
                  Array.from({ length: k.plate.n }, (_, n) => (
                    <span key={n} className="mc-desk__food">
                      <Food kind={k.plate!.food} />
                    </span>
                  ))}
              </div>
            </div>
          )
        })}

      {kids.map((k, i) => {
        const pos = spotPos(k.at, i, scene, portrait)
        const atDesk = scene === 'class' && (k.at === 'seat' || k.at === 'hide')
        const cls = [
          'mc-slot',
          atDesk && 'mc-slot--seated',
          atDesk && k.stand && 'mc-slot--stand',
          k.at === 'hide' && 'mc-slot--hide',
          k.at === 'door' && 'mc-slot--door',
          k.act === 'walk' && 'mc-slot--walking',
        ]
          .filter(Boolean)
          .join(' ')
        const z = k.act === 'walk' ? 400 : Math.round(pos.y * 3) + (atDesk ? 0 : 2)
        return (
          <div
            key={KIDS[i].id}
            className={cls}
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, zIndex: z, ['--kid-delay' as string]: `${-i * 0.37}s` } as CSSProperties}
            onPointerDown={() => tapKid(i)}
          >
            <Kid look={KIDS[i].look} act={k.act} arms={k.arms} mouth={k.mouth} eyes={k.eyes} />
            {k.held && <span className="mc-held">{k.held}</span>}
            {k.star && <span className="mc-star">⭐</span>}
          </div>
        )
      })}

      {/* Thought/speech bubbles float above everything (a desk in front must not hide them). */}
      {kids.map((k, i) => {
        if (!k.bubble) return null
        const pos = spotPos(k.at, i, scene, portrait)
        const atDesk = scene === 'class' && k.at === 'seat'
        const cls = ['mc-slot mc-slot--ghost', atDesk && 'mc-slot--seated', atDesk && k.stand && 'mc-slot--stand', k.act === 'walk' && 'mc-slot--walking']
          .filter(Boolean)
          .join(' ')
        return (
          <div key={`b${i}`} className={cls} style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
            <span className={`mc-bubble ${k.mischief ? 'mc-bubble--naughty' : ''}`}>{k.bubble}</span>
          </div>
        )
      })}

      {planeKid >= 0 && (phase === 'hub' || phase === 'noisy') && (
        <button className="mc-plane" aria-label="paper plane" onPointerDown={() => void fixKid(planeKid)}>
          ✈️
        </button>
      )}

      {/* ---------- the chalkboard ---------- */}
      {scene === 'class' && (phase === 'hub' || phase === 'leaving' || phase === 'greet' || phase === 'bell' || phase === 'arrive' || phase === 'noisy') && (
        <div className="mc-boardarea">
          {phase === 'hub' || phase === 'leaving' ? (
            <div className="mc-timetable">
              {PERIODS.map((x) => (
                <button
                  key={x.id}
                  className={`mc-tile ${x.id === next ? 'mc-tile--next' : ''}`}
                  onClick={() => startPeriod(x.id)}
                >
                  <span className="mc-tile__icon">{x.icon}</span>
                  {progress.done.includes(x.id) && <span className="mc-tile__star">⭐</span>}
                </button>
              ))}
            </div>
          ) : (
            <div className="mc-chalk-title">
              {phase === 'bell' ? '🔔' : phase === 'greet' ? '☀️ Good morning!' : '🙉'}
              <small>Day {progress.day}</small>
            </div>
          )}
        </div>
      )}

      {phase === 'bell' && (
        <button className="mc-bigbell" onClick={ringBell} aria-label="Ring the bell">
          🔔
        </button>
      )}

      {phase === 'greet' && (
        <div className="mc-greet">
          <MicButton startKey={micKey} words={false} maxMs={7000} onResult={(r) => r.heard && void greeted()} />
          <button className="mc-btn mc-btn--wave" onClick={() => void greeted()} aria-label="Say good morning">
            👋
          </button>
        </div>
      )}

      {showClap && (
        <div className="mc-tray">
          <button className={`mc-clap ${phase === 'noisy' ? 'mc-pulse' : ''}`} onClick={clap} aria-label="Clap for quiet">
            👏
          </button>
        </div>
      )}

      {phase === 'attendance' && <Attendance ctx={ctx} />}
      {phase === 'lesson' && <Lesson ctx={ctx} />}
      {phase === 'pt' && <PT ctx={ctx} />}
      {phase === 'tiffin' && <Tiffin ctx={ctx} />}
      {phase === 'library' && <Library ctx={ctx} />}
      {phase === 'home' && <HomeTime ctx={ctx} />}

      {burst > 0 && <Confetti key={burst} burst={burst} pieces={['⭐', '🎉', '✏️', '📚', '🍎', '✨']} />}
    </div>
  )
}

/** The rooms: Chennai school classroom, playground, library. Pure CSS + a few emoji. */
function Backdrop({ scene }: { scene: Scene }) {
  if (scene === 'ground')
    return (
      <div className="mc-bg mc-bg--ground">
        <div className="mc-sun" />
        <div className="mc-tree mc-tree--a" />
        <div className="mc-tree mc-tree--b" />
        <div className="mc-flag">🚩</div>
        <div className="mc-ground" />
        <div className="mc-ground__ring" />
        <div className="mc-squirrel">
          <Character who="squirrel" follow={false} />
        </div>
      </div>
    )
  if (scene === 'library')
    return (
      <div className="mc-bg mc-bg--library">
        <div className="mc-libwall" />
        <div className="mc-mat" />
      </div>
    )
  return (
    <div className="mc-bg mc-bg--class">
      <div className="mc-wall" />
      <div className="mc-floor" />
      <div className="mc-board" />
      <div className="mc-window">
        <div className="mc-window__sky" />
        <div className="mc-window__neem" />
        <div className="mc-window__bars" />
        <div className="mc-window__crow">
          <Character who="crow" follow={false} />
        </div>
      </div>
      <div className="mc-fan">
        <div className="mc-fan__blades" />
      </div>
      <div className="mc-clock">🕘</div>
    </div>
  )
}
