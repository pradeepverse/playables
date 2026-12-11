import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Confetti from '../../components/Confetti'
import { say, stopSpeaking, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { DAYS, WEEKS, type Day, type Step } from './days'
import { StepView } from './engines'
import { Hello, Show, Words } from './parts'
import { Kili, RoomCtx, textLine, type KiliLook, type Room } from './room'
import p from './phrases.json'
import './EnglishTime.css'

const STORE = 'english-time'
type Progress = { stickers: Record<number, string>; said: number }

const PARTS = [
  { id: 'hello', icon: '🎵', name: 'Hello' },
  { id: 'warm', icon: '🤸', name: 'Warm-up' },
  { id: 'words', icon: '🆕', name: 'Words' },
  { id: 'main', icon: '🎲', name: 'Game' },
  { id: 'show', icon: '🎤', name: 'Show' },
] as const

export default function EnglishTime() {
  const [progress, setProgress] = useState<Progress>(() => load(STORE, { stickers: {}, said: 0 }))
  const [day, setDay] = useState<Day | null>(null)
  const [part, setPart] = useState(0)
  const [sub, setSub] = useState(0)
  const [kili, setKili] = useState<KiliLook>({ talking: false, hop: 0 })
  const [burst, setBurst] = useState(0)
  const talkId = useRef(0)

  const keep = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((pr) => {
      const next = fn(pr)
      save(STORE, next)
      return next
    })
  }, [])

  const room: Room = useMemo(
    () => ({
      kiliSay: async (line: Sayable, opts = {}) => {
        const id = ++talkId.current
        setKili((k) => ({ ...k, talking: true, mood: opts.mood, as: opts.as, bubble: textLine(line) }))
        await say(line)
        if (id === talkId.current) setKili((k) => ({ ...k, talking: false }))
      },
      hop: () => setKili((k) => ({ ...k, hop: k.hop + 1 })),
      spoke: () => keep((pr) => ({ ...pr, said: pr.said + 1 })),
    }),
    [keep],
  )

  // ---------- the map ----------
  const next = DAYS.find((d) => !progress.stickers[d.n]) ?? DAYS[DAYS.length - 1]
  const greeted = useRef(false)
  useEffect(() => {
    if (day) return
    setKili((k) => ({ ...k, as: undefined, mood: undefined, bubble: undefined }))
    if (!greeted.current) {
      greeted.current = true
      window.setTimeout(() => void say(p.pickDay), 500)
    }
  }, [day])

  const openDay = (d: Day) => {
    sfx.pop()
    stopSpeaking()
    setPart(0)
    setSub(0)
    setDay(d)
  }

  const nextPart = () => {
    sfx.chime()
    setSub(0)
    setPart((n) => n + 1)
  }

  const finishDay = (sticker: string) => {
    if (!day) return
    keep((pr) => ({ ...pr, stickers: { ...pr.stickers, [day.n]: sticker } }))
    setBurst((b) => b + 1)
    setDay(null)
    void say([p.dayDone])
  }

  if (!day)
    return (
      <RoomCtx.Provider value={room}>
        <div className="et et--map">
          <div className="et-maphead">
            <span className="et-title">🗣️ English Time</span>
            <span className="et-count" title="Sentences said">
              💬 {progress.said}
            </span>
          </div>
          <div className="et-weeks">
            {WEEKS.map((w) => (
              <div key={w.n} className="et-week">
                <button className="et-week__head" onClick={() => void room.kiliSay([w.title, w.goal])}>
                  <span>{w.icon}</span>
                  <small>Week {w.n}</small>
                </button>
                <div className="et-days">
                  {DAYS.filter((d) => Math.ceil(d.n / 5) === w.n).map((d) => {
                    const st = progress.stickers[d.n]
                    return (
                      <button
                        key={d.n}
                        className={`et-day ${st ? 'et-day--done' : ''} ${d.n === next.n ? 'et-day--next' : ''} ${d.big ? 'et-day--big' : ''}`}
                        onClick={() => openDay(d)}
                      >
                        <span className="et-day__icon">{d.icon}</span>
                        <span className="et-day__n">{d.n}</span>
                        {st && <span className="et-day__sticker">{st}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="et-mapkili">
            <Kili look={kili} />
          </div>
          {burst > 0 && <Confetti key={burst} burst={burst} pieces={['⭐', '🎉', '🦜', '💬', '✨']} />}
        </div>
      </RoomCtx.Provider>
    )

  const steps: Step[] = [day.warm, ...day.main]
  return (
    <RoomCtx.Provider value={room}>
      <div className="et et--day">
        <div className="et-dayhead">
          <button className="et-iconbtn" aria-label="Back to the map" onClick={() => (stopSpeaking(), setDay(null))}>
            🗺️
          </button>
          <span className="et-dayhead__title">
            {day.icon} Day {day.n}: {day.title}
          </span>
          <div className="et-parts">
            {PARTS.map((x, n) => (
              <span key={x.id} className={`et-part ${n < part ? 'et-part--done' : n === part ? 'et-part--on' : ''}`} title={x.name}>
                {n < part ? '⭐' : x.icon}
              </span>
            ))}
          </div>
          <span className="et-count">💬 {progress.said}</span>
        </div>

        <div className="et-main">
          {part === 0 && <Hello key="hello" onDone={nextPart} />}
          {part === 1 && <StepView key={`warm${day.n}`} step={day.warm} onDone={nextPart} />}
          {part === 2 && <Words key="words" day={day} onDone={nextPart} />}
          {part === 3 && (
            <StepView
              key={`main${sub}`}
              step={steps[1 + sub]}
              onDone={() => (sub + 1 < day.main.length ? (sfx.chime(), setSub(sub + 1)) : nextPart())}
            />
          )}
          {part === 4 && <Show key="show" day={day} onDone={finishDay} />}
        </div>

        <div className="et-kiliwrap">
          <Kili look={kili} />
        </div>
      </div>
    </RoomCtx.Provider>
  )
}
