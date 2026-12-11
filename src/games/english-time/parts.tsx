import { useEffect, useMemo, useRef, useState } from 'react'
import Confetti from '../../components/Confetti'
import { say } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { pick } from '../../lib/random'
import p from './phrases.json'
import { GREET_TURNS, KILI, NAME, PRAISE, PRAISE_SHORT, SONG_KILI, type Day } from './days'
import { Talk } from './engines'
import { PicButton, useAlive, useListen, useRoom, wait } from './room'
import { isQuestion, kiliAnswers, norm, type Opt } from './talk'

type Done = { onDone: () => void }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// ---------------- 1. Hello song, then she sings back, then a real "how are you" chat ----------------

const SING: Opt = { pic: '🎵', keys: [] }

export function Hello({ onDone }: Done) {
  const room = useRoom()
  const alive = useAlive()
  const [phase, setPhase] = useState<'kili' | 'me' | 'greet'>('kili')
  const [line, setLine] = useState(-1)
  const [acting, setActing] = useState(0)

  const L = useListen(async (h) => {
    room.hop()
    sfx.sparkle()
    await room.kiliSay(h.quiet ? KILI.okayLater : KILI.lovelySong)
    if (alive.current) setPhase('greet')
    return 'next'
  })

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
      setPhase('me')
      void L.ask(KILI.singToMe, [SING])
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
      <div className="et-stage et-song">
        <div className="et-grid">
          <PicButton pic="🎵" size="l" onTap={() => L.tap(SING)} hint={L.hint} />
        </div>
        {L.mic}
      </div>
    )
  const cur = SONG_KILI[line]
  return (
    <div className="et-stage et-song">
      <div className="et-song__acts">
        {SONG_KILI.map((s, n) => (
          <span key={s.line} className={n === line ? 'on' : n < line ? 'past' : ''}>
            {s.act}
          </span>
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

// ---------------- 3. New words: Kili shows a picture and asks "What is this?" ----------------

export function Words({ day, onDone }: { day: Day } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [got, setGot] = useState<boolean[]>(() => day.words.map(() => false))
  const iRef = useRef(0)
  const opts = useMemo<Opt[]>(() => day.words.map((w) => ({ pic: w.pic, keys: [w.word, `${w.word}s`] })), [day])

  const show = (n: number, first = false) => {
    setI(n)
    iRef.current = n
    void L.ask(first ? KILI.newWords : n === 1 ? KILI.andThis : KILI.whatIsThis, [opts[n]])
  }
  useEffect(() => show(0, true), []) // eslint-disable-line react-hooks/exhaustive-deps

  const L = useListen(
    async (h) => {
      const n = iRef.current
      const w = day.words[n].word
      const named = !h.tapped && h.opt?.pic === day.words[n].pic
      let line: string | string[]
      if (named) line = [`Yes! ${cap(w)}!`, pick(PRAISE_SHORT)]
      else if (h.text && isQuestion(h.text) && !norm(h.text).includes(norm(w))) line = ['Good question!', `This is… ${w}!`]
      else if (h.text) line = h.text.trim().split(/\s+/).length <= 3 ? `${cap(h.text.trim())}? Ooh! We call this… ${w}!` : `Ooh! We call this… ${w}!`
      else if (h.tapped || h.quiet) line = `This is… ${w}!`
      else line = [`${cap(w)}!`, pick(PRAISE_SHORT)]
      if (named || (!h.tapped && !h.quiet)) sfx.chime()
      setGot((g) => g.map((v, j) => v || j === n))
      room.hop()
      await room.kiliSay(line)
      if (!alive.current) return 'next'
      if (n + 1 < day.words.length) show(n + 1)
      else onDone()
      return 'next'
    },
    { maxQuiet: 1 },
  )

  return (
    <div className="et-stage et-words">
      <div className="et-wordcards">
        {day.words.map((w, n) => (
          <button
            key={w.word}
            className={`et-word ${n === i ? 'et-word--on' : ''} ${got[n] ? 'et-word--said' : ''} ${n === i && L.hint ? 'et-pulse' : ''}`}
            onClick={() => (n === i ? L.tap(opts[n]) : got[n] && void room.kiliSay(w.word))}
          >
            <span className="et-word__pic">{w.pic}</span>
          </button>
        ))}
      </div>
      {L.mic}
    </div>
  )
}

// ---------------- 5. Show time: Kili asks, she answers on stage (recorded); then a sticker ----------------

const STICKERS = ['🦄', '🌈', '🦋', '🌸', '🍭', '🐬', '🚀', '👑', '🐼', '🍓', '⭐', '🎀']

export function Show({ day, onDone }: { day: Day; onDone: (sticker: string) => void }) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [phase, setPhase] = useState<'lines' | 'clap' | 'sticker' | 'cert'>('lines')
  const [sticker, setSticker] = useState<string | null>(null)
  const clips = useRef<Blob[]>([])
  const urls = useRef<string[]>([])
  const iRef = useRef(0)
  const [playing, setPlaying] = useState(false)

  const askItem = (n: number) => {
    setI(n)
    iRef.current = n
    void L.ask(day.show[n].ask, [{ pic: day.show[n].pic, keys: [] }])
  }

  const L = useListen(
    async (h) => {
      if (h.audio) clips.current.push(h.audio)
      const line = h.quiet ? KILI.okayLater : h.text && isQuestion(h.text) ? kiliAnswers(h.text) : h.tapped ? pick(PRAISE_SHORT) : pick(PRAISE)
      if (!h.quiet) {
        sfx.clap()
        room.hop()
      }
      await room.kiliSay(line)
      if (!alive.current) return 'next'
      const n = iRef.current
      if (n + 1 < day.show.length) {
        askItem(n + 1)
        return 'next'
      }
      setPhase('clap')
      sfx.fanfare()
      ;[0, 250, 500, 750, 1000].forEach((d) => window.setTimeout(() => sfx.clap(), d))
      await room.kiliSay([KILI.clap, pick(PRAISE)])
      if (!alive.current) return 'next'
      await say(p.pickSticker)
      if (alive.current) setPhase('sticker')
      return 'next'
    },
    { record: true },
  )

  useEffect(() => {
    void (async () => {
      sfx.bell(2)
      await room.kiliSay(KILI.showTime)
      if (alive.current) askItem(0)
    })()
    return () => urls.current.forEach((u) => URL.revokeObjectURL(u))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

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

  const item = day.show[i]
  return (
    <div className="et-stage et-showtime">
      <div className="et-curtain et-curtain--l" />
      <div className="et-curtain et-curtain--r" />
      <div className="et-spot" />
      {phase === 'lines' && item && (
        <div className="et-sayit et-sayit--big">
          <div className="et-grid">
            <PicButton pic={item.pic} size="l" onTap={() => L.tap({ pic: item.pic, keys: [] })} hint={L.hint} />
          </div>
          {L.mic}
        </div>
      )}
      {phase === 'lines' && i >= 0 && (
        <div className="et-showdots">
          {day.show.map((_, n) => (
            <span key={n} className={n < i ? 'on' : n === i ? 'now' : ''}>
              ⭐
            </span>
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
                <button className="et-btn" onClick={() => void playBack()} disabled={playing} aria-label="Hear my show">
                  {playing ? '🔊' : '▶️'}
                </button>
              )}
              <button className="et-btn et-btn--go et-pulse" onClick={() => onDone(sticker)} aria-label="Back to the map">
                🗺️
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
