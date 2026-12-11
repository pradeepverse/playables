import { useEffect, useRef, useState } from 'react'
import Confetti from '../../components/Confetti'
import MicButton from '../../components/MicButton'
import { say } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { pick } from '../../lib/random'
import p from './phrases.json'
import { GREET_TURNS, KILI, NAME, PRAISE, PRAISE_SHORT, SONG_KILI, SONG_ME, type Day } from './days'
import { Talk } from './engines'
import { SayIt, useAlive, useRoom, wait } from './room'

type Done = { onDone: () => void }

// ---------------- 1. Hello song + greeting ----------------

export function Hello({ onDone }: Done) {
  const room = useRoom()
  const alive = useAlive()
  const [phase, setPhase] = useState<'kili' | 'me' | 'greet'>('kili')
  const [line, setLine] = useState(-1)
  const [acting, setActing] = useState(0)

  useEffect(() => {
    void (async () => {
      await room.kiliSay(KILI.hello)
      void say(p.tapAction)
      await wait(1800)
      for (let n = 0; n < SONG_KILI.length; n++) {
        if (!alive.current) return
        setLine(n)
        sfx.note(n * 2)
        await room.kiliSay(SONG_KILI[n].line)
      }
      if (!alive.current) return
      await say(p.singAlong)
      if (alive.current) setPhase('me')
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const act = () => {
    sfx.pop()
    room.hop()
    setActing((a) => a + 1)
  }

  if (phase === 'greet') return <Talk turns={GREET_TURNS(new Date().getHours())} onDone={onDone} />
  if (phase === 'me')
    return (
      <div className="et-stage">
        <SayIt line={SONG_ME.map((s) => s.line)} pic="🎵" onDone={() => setPhase('greet')} />
      </div>
    )
  const cur = SONG_KILI[line]
  return (
    <div className="et-stage et-song">
      <div className="et-song__lines">
        {SONG_KILI.map((s, n) => (
          <p key={s.line} className={n === line ? 'on' : n < line ? 'past' : ''}>
            {s.act} {s.line}
          </p>
        ))}
      </div>
      {cur && (
        <button key={acting} className="et-bigact et-pulse" onClick={act} aria-label="Do the action">
          {cur.act}
        </button>
      )}
    </div>
  )
}

// ---------------- 3. New words + sentence of the day ----------------

export function Words({ day, onDone }: { day: Day } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [said, setSaid] = useState<boolean[]>(() => day.words.map(() => false))
  const [micKey, setMicKey] = useState(0)
  const [sentence, setSentence] = useState(-1)
  const busy = useRef(true)

  const show = async (n: number) => {
    setI(n)
    busy.current = true
    await room.kiliSay(day.words[n].word)
    if (!alive.current) return
    busy.current = false
    setMicKey((k) => k + 1)
  }
  useEffect(() => {
    void (async () => {
      await room.kiliSay(KILI.newWords)
      if (alive.current) void show(0)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const got = async (n: number) => {
    if (busy.current || n !== i) {
      // Tapping any card says its word again.
      if (!busy.current) void room.kiliSay(day.words[n].word)
      return
    }
    busy.current = true
    sfx.chime()
    room.spoke()
    setSaid((s) => s.map((v, j) => v || j === n))
    await room.kiliSay(pick(PRAISE_SHORT))
    if (!alive.current) return
    if (n + 1 < day.words.length) return void show(n + 1)
    await room.kiliSay(KILI.sentence)
    if (alive.current) setSentence(0)
  }

  if (sentence >= 0)
    return (
      <div className="et-stage">
        <SayIt
          key={sentence}
          line={day.sentence}
          pic={day.icon}
          onDone={() => onDone()}
        />
      </div>
    )
  return (
    <div className="et-stage et-words">
      <div className="et-wordcards">
        {day.words.map((w, n) => (
          <button key={w.word} className={`et-word ${n === i ? 'et-word--on' : ''} ${said[n] ? 'et-word--said' : ''}`} onClick={() => void got(n)}>
            <span className="et-word__pic">{w.pic}</span>
            <span className="et-word__text">{w.word}</span>
          </button>
        ))}
      </div>
      <MicButton startKey={micKey} words={false} maxMs={6000} onResult={(r) => r.heard && void got(i)} />
    </div>
  )
}

// ---------------- 5. Show time: on stage, alone, recorded; then a sticker ----------------

const STICKERS = ['🦄', '🌈', '🦋', '🌸', '🍭', '🐬', '🚀', '👑', '🐼', '🍓', '⭐', '🎀']

export function Show({ day, onDone }: { day: Day; onDone: (sticker: string) => void }) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [phase, setPhase] = useState<'lines' | 'clap' | 'sticker' | 'cert'>('lines')
  const [sticker, setSticker] = useState<string | null>(null)
  const clips = useRef<Blob[]>([])
  const urls = useRef<string[]>([])
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    void (async () => {
      sfx.bell(2)
      await room.kiliSay([KILI.showTime, KILI.byYourself])
      if (alive.current) setI(0)
    })()
    return () => urls.current.forEach((u) => URL.revokeObjectURL(u))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const next = async (audio?: Blob) => {
    if (audio) clips.current.push(audio)
    if (i + 1 < day.show.length) return setI(i + 1)
    setPhase('clap')
    sfx.fanfare()
    ;[0, 250, 500, 750, 1000].forEach((d) => window.setTimeout(() => sfx.clap(), d))
    await room.kiliSay([KILI.clap, pick(PRAISE)])
    if (!alive.current) return
    await say(p.pickSticker)
    if (alive.current) setPhase('sticker')
  }

  const choose = async (s: string) => {
    if (sticker) return
    setSticker(s)
    sfx.tada()
    room.hop()
    if (day.n === 20) {
      await wait(900)
      if (!alive.current) return
      setPhase('cert')
      await room.kiliSay(KILI.certificate)
    }
  }

  const playBack = async () => {
    if (playing || !clips.current.length) return
    setPlaying(true)
    for (const blob of clips.current) {
      if (!alive.current) return
      const url = URL.createObjectURL(blob)
      urls.current.push(url)
      await new Promise<void>((res) => {
        const a = new Audio(url)
        a.onended = () => res()
        a.onerror = () => res()
        a.play().catch(() => res())
      })
    }
    if (!alive.current) return
    setPlaying(false)
    room.hop()
    void room.kiliSay(pick(PRAISE))
  }

  return (
    <div className="et-stage et-showtime">
      <div className="et-curtain et-curtain--l" />
      <div className="et-curtain et-curtain--r" />
      <div className="et-spot" />
      {phase === 'lines' && i >= 0 && (
        <SayIt key={i} line={day.show[i].say} pic={day.show[i].pic} model={false} record big onDone={(a) => void next(a)} />
      )}
      {phase === 'lines' && i >= 0 && (
        <div className="et-showdots">
          {day.show.map((_, n) => (
            <span key={n} className={n < i ? 'on' : n === i ? 'now' : ''}>⭐</span>
          ))}
        </div>
      )}
      {phase === 'clap' && <div className="et-doing">👏</div>}
      {(phase === 'sticker' || phase === 'cert') && (
        <div className="et-stickers">
          {!sticker ? (
            STICKERS.map((s) => (
              <button key={s} className="et-sticker" onClick={() => void choose(s)}>
                {s}
              </button>
            ))
          ) : (
            <div className="et-after">
              <span className="et-after__sticker">{sticker}</span>
              {clips.current.length > 0 && (
                <button className="et-btn" onClick={() => void playBack()} disabled={playing}>
                  {playing ? '🔊' : '▶️'} <span>{playing ? '…' : 'My show'}</span>
                </button>
              )}
              <button className="et-btn et-btn--go et-pulse" onClick={() => onDone(sticker)}>
                🗺️ <span>Done!</span>
              </button>
            </div>
          )}
        </div>
      )}
      {phase === 'cert' && (
        <div className="et-cert" onClick={() => setPhase('sticker')}>
          <div className="et-cert__paper">
            <span className="et-cert__medal">🏅</span>
            <h2>{NAME}</h2>
            <p>Super English Speaker</p>
            <span className="et-cert__stars">⭐⭐⭐⭐⭐</span>
          </div>
        </div>
      )}
      {(phase === 'clap' || phase === 'cert') && <Confetti burst={phase === 'cert' ? 2 : 1} pieces={['⭐', '🎉', '🎤', '✨', '💖']} />}
    </div>
  )
}
