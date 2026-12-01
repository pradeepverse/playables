import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Critter, { type CritterMood } from '../../components/Critter'
import Confetti from '../../components/Confetti'
import MicButton from '../../components/MicButton'
import { saidAny, stopListening, type ListenResult } from '../../lib/listen'
import { phrases, say, textOf, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { shuffle } from '../../lib/random'
import { useLater } from '../../lib/useLater'
import p from './phrases.json'
import { scenes, type Decor, type Item, type Scene } from './scenes'
import './HelpPets.css'

type Phase = 'house' | 'choose' | 'voice' | 'rescued'
type Progress = { rescued: string[]; plays: number }

const STORE = 'help-the-pets'

export default function HelpPets() {
  const later = useLater()
  const [progress, setProgress] = useState<Progress>(() => load(STORE, { rescued: [], plays: 0 }))
  const [phase, setPhase] = useState<Phase>('house')
  const [scene, setScene] = useState<Scene>(scenes[0])
  const [items, setItems] = useState<Item[]>([])
  const [misses, setMisses] = useState(0)
  const [wobble, setWobble] = useState<{ i: number; n: number } | null>(null)
  const [flying, setFlying] = useState<{ i: number; dx: number; dy: number } | null>(null)
  const [got, setGot] = useState(false)
  const [listenKey, setListenKey] = useState(0)
  const [noMic, setNoMic] = useState(false)
  const [burst, setBurst] = useState(0)
  const [newFriend, setNewFriend] = useState<string | null>(null)
  const [hopping, setHopping] = useState<string | null>(null)

  const friendRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  // Each flow (a scene step, a rescue) gets a token; an older flow stops when a newer one starts.
  const token = useRef(0)
  const quietTries = useRef(0)
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  // The animal's last line, so she can hear it again (tap the animal or 🔊).
  const lastLine = useRef<Sayable | null>(null)
  const talkId = useRef(0)
  const [talking, setTalking] = useState(false)
  const talk = useCallback(async (line: Sayable) => {
    lastLine.current = line
    const id = ++talkId.current
    setTalking(true)
    await say(line)
    if (id === talkId.current) setTalking(false)
  }, [])

  const nextScene = useMemo(() => {
    const fresh = scenes.find((s) => !progress.rescued.includes(s.id))
    return fresh ?? scenes[progress.plays % scenes.length]
  }, [progress])

  // ---------- house ----------

  const greeted = useRef(false)
  useEffect(() => {
    if (phase !== 'house') return
    const t = ++token.current
    if (newFriend) {
      const done = progress.rescued.length === scenes.length && progress.plays === scenes.length
      void say(done ? [p.newFriend, p.allDone] : [p.newFriend, p.ringBell])
    } else if (!greeted.current) {
      greeted.current = true
      // Browsers block sound until the first tap, so this may be silent until then.
      later(() => t === token.current && void say([p.welcome, p.ringBell]), 400)
    }
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const tapFriend = (s: Scene) => {
    sfx.pop()
    setHopping(s.id)
    later(() => setHopping((h) => (h === s.id ? null : h)), 1300)
    void say([s.word, s.magic])
  }

  // ---------- a scene ----------

  const startScene = useCallback(
    async (s: Scene) => {
      const t = ++token.current
      sfx.whoosh()
      // The very first rescues are easier: only two choices.
      const easy = progress.plays < 3
      const correct = s.items.find((i) => i.correct)!
      const others = s.items.filter((i) => !i.correct).slice(0, easy ? 1 : 2)
      setScene(s)
      setItems(shuffle([correct, ...others]))
      setMisses(0)
      setWobble(null)
      setFlying(null)
      setGot(false)
      setNoMic(false)
      setNewFriend(null)
      quietTries.current = 0
      setPhase('choose')
      if (t === token.current) void talk([s.ask, s.need])
    },
    [progress.plays, talk],
  )

  const pickItem = async (item: Item, i: number) => {
    if (phaseRef.current !== 'choose' || flying) return
    if (!item.correct) {
      sfx.boing()
      setWobble({ i, n: Date.now() })
      setMisses((m) => m + 1)
      // Name what she picked (free vocabulary), then ask again.
      void talk([p.thatIs, item.name, scene.need])
      return
    }
    const t = ++token.current
    sfx.chime()
    const card = cardRefs.current[i]?.getBoundingClientRect()
    const friend = friendRef.current?.getBoundingClientRect()
    const dx = card && friend ? friend.left + friend.width * 0.75 - (card.left + card.width / 2) : 0
    const dy = card && friend ? friend.top + friend.height * 0.6 - (card.top + card.height / 2) : -200
    setFlying({ i, dx, dy })
    later(() => {
      setGot(true)
      sfx.pop()
    }, 650)
    await talk(scene.yes)
    if (t !== token.current) return
    setPhase('voice')
    await talk([scene.lead, scene.magic])
    if (t !== token.current) return
    setListenKey((k) => k + 1)
  }

  const rescue = async (how: 'voice' | 'tap', text?: string) => {
    if (phaseRef.current !== 'voice') return
    const t = ++token.current
    stopListening()
    setPhase('rescued')
    sfx.fanfare()
    setBurst((b) => b + 1)
    const first = !progress.rescued.includes(scene.id)
    const updated: Progress = {
      rescued: first ? [...progress.rescued, scene.id] : progress.rescued,
      plays: progress.plays + 1,
    }
    setProgress(updated)
    save(STORE, updated)

    const magicText = textOf(scene.magic, 'en')
    if (how === 'voice' && saidAny(text, [magicText, ...magicText.split(/[ ,!]+/).filter((w) => w.length > 2)])) {
      await talk([p.youSaid, scene.magic, phrases.wellDone])
    } else if (how === 'voice') {
      // Celebrate the attempt, then model the words (a recast).
      await talk([p.iHeardYou, scene.magic])
    } else {
      await talk(scene.magic)
    }
    if (t !== token.current) return
    await talk(scene.thanks)
    if (t !== token.current) return
    later(() => {
      if (t !== token.current) return
      setNewFriend(first ? scene.id : null)
      setPhase('house')
    }, 1400)
  }

  const onListen = async (r: ListenResult) => {
    if (phaseRef.current !== 'voice') return
    if (r.heard) return void rescue('voice', r.text)
    const t = token.current
    if (r.reason === 'no-mic') {
      setNoMic(true)
      return void talk(p.tapWord)
    }
    // Quiet: say it with her once and listen again, then just leave the tap option.
    quietTries.current += 1
    if (quietTries.current === 1) {
      await talk([p.together, scene.magic])
      if (t === token.current && phaseRef.current === 'voice') setListenKey((k) => k + 1)
    } else {
      void talk(p.tapWord)
    }
  }

  const repeat = async () => {
    const line = lastLine.current ?? (phase === 'voice' ? [scene.lead, scene.magic] : [scene.ask, scene.need])
    const listening = phaseRef.current === 'voice'
    if (listening) stopListening() // so the mic doesn't hear the narrator
    const t = token.current
    await talk(line)
    if (listening && t === token.current && phaseRef.current === 'voice') setListenKey((k) => k + 1)
  }

  // ---------- render ----------

  if (phase === 'house') {
    return (
      <House
        progress={progress}
        next={nextScene}
        newFriend={newFriend}
        hopping={hopping}
        onFriend={tapFriend}
        onBell={() => void startScene(nextScene)}
      />
    )
  }

  const rescued = phase === 'rescued'
  const mood: CritterMood = rescued ? 'celebrating' : got ? 'surprised' : 'sad'
  const [from, to] = scene.pos ?? ['ground', 'ground']
  const decor = [...(scene.decor ?? []), ...((rescued ? scene.after : scene.before) ?? [])]
  const correct = scene.items.find((i) => i.correct)!

  return (
    <div className={`pets pets--${phase}`}>
      <div className={`scene scene--${scene.bg} ${rescued ? 'scene--saved' : ''}`}>
        <div className="scene__hills" />
        {scene.bg === 'snow' && !rescued && <Snow />}
        {decor.map((d, k) => (
          <DecorEmoji key={`${d.e}-${d.x}-${k}`} d={d} />
        ))}

        <div
          ref={friendRef}
          role="button"
          aria-label="Say it again"
          onClick={() => void repeat()}
          className={`friend friend--${rescued ? to : from} ${rescued && from !== to ? 'friend--moving' : ''} ${talking ? 'friend--talking' : ''}`}
        >
          <Critter kind={scene.kind} colors={scene.colors} mood={mood} dirty={scene.dirty && !rescued} />
          {got && (
            <span className="friend__got">
              <ItemArt item={correct} small />
            </span>
          )}
          {rescued && <Burst key={burst} emoji={scene.effect} />}
        </div>

        <button type="button" className={`again ${talking ? 'again--on' : ''}`} aria-label="Say it again" onClick={() => void repeat()}>
          🔊
        </button>

        {scene.bg === 'night' && <div className={`scene__dark ${rescued ? 'scene__dark--lit' : ''}`} />}

        <button className="bubble" type="button" onClick={() => void repeat()}>
          {phase === 'voice' ? (
            <span className="bubble__say">🗣️</span>
          ) : rescued ? (
            <span>💖</span>
          ) : misses > 0 || got ? (
            <ItemArt item={correct} small />
          ) : (
            <span className="bubble__q">❓</span>
          )}
        </button>
      </div>

      <div className="tray">
        {phase === 'choose' &&
          items.map((item, i) => (
            <button
              key={`${scene.id}-${i}`}
              ref={(el) => {
                cardRefs.current[i] = el
              }}
              type="button"
              className={[
                'card-pick',
                wobble?.i === i ? 'card-pick--nope' : '',
                item.correct && misses >= 2 ? 'card-pick--hint' : '',
                flying && flying.i === i ? 'card-pick--fly' : '',
                flying && flying.i !== i ? 'card-pick--fade' : '',
              ].join(' ')}
              style={flying?.i === i ? ({ '--dx': `${flying.dx}px`, '--dy': `${flying.dy}px` } as CSSProperties) : undefined}
              onAnimationEnd={() => wobble?.i === i && setWobble(null)}
              onClick={() => void pickItem(item, i)}
            >
              <ItemArt item={item} />
            </button>
          ))}

        {phase === 'voice' && (
          <div className="speak">
            {!noMic && <MicButton startKey={listenKey} onResult={(r) => void onListen(r)} />}
            <button type="button" className="magic" onClick={() => void rescue('tap')}>
              <span className="magic__sparkle">✨</span>
              {textOf(scene.magic, 'en')}
            </button>
          </div>
        )}
      </div>

      {rescued && <Confetti burst={burst} pieces={[scene.effect, '⭐', '✨', '💛']} />}
    </div>
  )
}

// ---------- pieces ----------

function House({
  progress,
  next,
  newFriend,
  hopping,
  onFriend,
  onBell,
}: {
  progress: Progress
  next: Scene
  newFriend: string | null
  hopping: string | null
  onFriend: (s: Scene) => void
  onBell: () => void
}) {
  return (
    <div className="house">
      <div className="house__window">
        <span>☀️</span>
      </div>
      <div className="house__friends">
        {scenes.map((s) => {
          const here = progress.rescued.includes(s.id)
          return here ? (
            <button
              key={s.id}
              type="button"
              className={`cushion ${s.id === newFriend ? 'cushion--new' : ''} ${s.id === hopping ? 'cushion--hop' : ''}`}
              onClick={() => onFriend(s)}
            >
              <Critter kind={s.kind} colors={s.colors} mood={s.id === hopping || s.id === newFriend ? 'celebrating' : 'happy'} />
            </button>
          ) : (
            <div key={s.id} className="cushion cushion--empty">
              ❓
            </div>
          )
        })}
      </div>
      <button type="button" className="bell" onClick={onBell} aria-label="Help a friend">
        <span className="bell__icon">🔔</span>
        <span className="bell__friend">
          <Critter kind={next.kind} colors={next.colors} mood="sad" />
        </span>
      </button>
      {newFriend && <Confetti burst={1} pieces={['💛', '⭐', '🎉', '✨']} />}
    </div>
  )
}

function ItemArt({ item, small = false }: { item: Item; small?: boolean }) {
  if (item.balloon) {
    return (
      <svg className="balloon" viewBox="0 0 60 100" aria-hidden="true">
        <path d="M30 70 Q24 84 32 98" stroke="#4A3B5C" strokeWidth="2" fill="none" />
        <ellipse cx="30" cy="36" rx="24" ry="30" fill={item.balloon} />
        <path d="M26 66 L34 66 L30 72Z" fill={item.balloon} />
        <ellipse cx="22" cy="24" rx="6" ry="9" fill="#fff" opacity=".45" />
      </svg>
    )
  }
  const n = small ? 1 : (item.count ?? 1)
  return (
    <span className={`item ${n > 1 ? 'item--many' : ''}`} style={{ '--scale': small ? 1 : (item.scale ?? 1) } as CSSProperties}>
      {Array.from({ length: n }, (_, k) => (
        <span key={k}>{item.emoji}</span>
      ))}
    </span>
  )
}

function DecorEmoji({ d }: { d: Decor }) {
  return (
    <span className={`decor ${d.cls ?? ''}`} style={{ left: `${d.x}%`, bottom: `${d.y}%`, fontSize: `${d.s}cqmin` }} aria-hidden="true">
      {d.e}
    </span>
  )
}

function Burst({ emoji }: { emoji: string }) {
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: 10 }, (_, k) => (
        <span key={k} style={{ '--a': `${k * 36}deg`, animationDelay: `${(k % 3) * 0.08}s` } as CSSProperties}>
          {emoji}
        </span>
      ))}
    </span>
  )
}

function Snow() {
  const flakes = useMemo(
    () => Array.from({ length: 18 }, (_, k) => ({ k, left: Math.random() * 100, delay: Math.random() * 4, dur: 3 + Math.random() * 3 })),
    [],
  )
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <span key={f.k} style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, animationDuration: `${f.dur}s` }}>
          ❄️
        </span>
      ))}
    </div>
  )
}
