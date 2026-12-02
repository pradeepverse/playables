import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Confetti from '../../components/Confetti'
import MicButton from '../../components/MicButton'
import { micSupported, saidAny, stopListening, type ListenResult } from '../../lib/listen'
import { phrases, say, type Phrase, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { pick, shuffle } from '../../lib/random'
import { useLater } from '../../lib/useLater'
import Pip, { type PipMood } from './Pip'
import p from './phrases.json'
import { ALL, CVC, LONG, gapFor, makeChoices, sillyWord, type Level, type Puzzle, type Word } from './words'
import './WakeUpWords.css'
import './WakeUp.extra.css'

type Save = { level: Level; hist: boolean[]; review: { w: string; idx: number }[]; gifts: number; vowels: number; total: number }
const STORE = 'wake-up-words'
const FRESH: Save = { level: 1, hist: [], review: [], gifts: 0, vowels: 0, total: 0 }
const JELLY = ['strawberry', 'tangerine', 'grape', 'blueberry', 'mint']
const PRAISE: Phrase[] = [phrases.greatJob, phrases.wellDone, phrases.youDidIt]

const P = p as unknown as Record<string, Phrase>
const letter = (ch: string) => P[`L_${ch}`] ?? ch
const wordLine = (w: string) => P[`W_${w}`] ?? w

/**
 * Wake-Up Words (age 5): every picture is fast asleep because its word lost a
 * letter. Tap the letter that fills the gap; the narrator spells it ("c, a, t…
 * cat!") and the picture wakes up in colour. Wrong letters wobble back (and if
 * they make another word, the picture turns into that for a silly moment).
 */
export default function WakeUpWords() {
  const later = useLater()
  const [saved, setSaved] = useState<Save>(() => ({ ...FRESH, ...load<Partial<Save>>(STORE, {}) }))
  const savedRef = useRef(saved)
  const persist = (s: Save) => {
    savedRef.current = s
    setSaved(s)
    save(STORE, s)
  }

  const [puz, setPuz] = useState<Puzzle | null>(null)
  const [colors, setColors] = useState<string[]>([])
  const [filled, setFilled] = useState(false)
  const [lit, setLit] = useState(-1)
  const [asleep, setAsleep] = useState(true)
  const [party, setParty] = useState(false)
  const [stars, setStars] = useState(0)
  const [newStar, setNewStar] = useState(false)
  const [misses, setMissesState] = useState(0)
  const missesRef = useRef(0)
  const setMisses = (n: number) => {
    missesRef.current = n
    setMissesState(n)
  }
  const [wobble, setWobble] = useState(-1)
  const [landing, setLanding] = useState(-1)
  const [silly, setSilly] = useState<Word | null>(null)
  const [mood, setMood] = useState<PipMood>('idle')
  const [micKey, setMicKey] = useState(0)
  const [micOn, setMicOn] = useState(false)
  const [confetti, setConfetti] = useState(0)
  const [parade, setParade] = useState<string[]>([])
  const [hand, setHand] = useState(false)

  const tileEls = useRef<(HTMLButtonElement | null)[]>([])
  const slotEl = useRef<HTMLSpanElement>(null)
  const token = useRef(0)
  const alive = (t: number) => t === token.current
  const busy = useRef(false)
  const recent = useRef<string[]>([])
  const round = useRef<string[]>([])
  const count = useRef(0)
  const micResolve = useRef<((r: ListenResult | null) => void) | null>(null)

  const wait = (ms: number) => new Promise<void>((r) => later(r, ms))
  const talk = (s: Sayable) => say(s)

  // ---------- choosing the next word ----------

  const choose = (): Puzzle => {
    const s = savedRef.current
    count.current++
    // A word she missed comes back after a couple of others.
    if (s.review.length && count.current % 3 === 0) {
      const r = s.review[0]
      const word = ALL.get(r.w)
      if (word) {
        persist({ ...s, review: s.review.slice(1) })
        const lv: Level = word.w.length === 4 ? 4 : r.idx === 0 ? 1 : r.idx === 2 ? 2 : 3
        return { word, idx: r.idx, level: lv, choices: makeChoices(word, r.idx, lv, 3, s.vowels) }
      }
    }
    // Now and then an easy win from level 1.
    const level: Level = s.level > 1 && count.current % 6 === 0 ? 1 : s.level
    const pool = (level === 4 ? LONG : CVC).filter((w) => !recent.current.includes(w.w))
    const word = pick(pool)
    recent.current = [word.w, ...recent.current].slice(0, 6)
    const idx = gapFor(word, level)
    const n = level === 1 && s.total < 3 ? 2 : level === 4 ? 4 : 3
    return { word, idx, level, choices: makeChoices(word, idx, level, n, s.vowels) }
  }

  const next = async () => {
    const t = ++token.current
    busy.current = false
    const z = choose()
    setPuz(z)
    setColors(shuffle(JELLY).slice(0, z.choices.length)) // all different, never a clue
    setFilled(false)
    setLit(-1)
    setAsleep(true)
    setParty(false)
    setMisses(0)
    setWobble(-1)
    setLanding(-1)
    setSilly(null)
    setMood('idle')
    setNewStar(false)
    setHand(false)
    tileEls.current = []
    await wait(350)
    if (!alive(t)) return
    sfx.snore()
    await talk([wordLine(z.word.w), p.whichLetter])
  }

  useEffect(() => {
    const t = ++token.current
    void (async () => {
      await wait(500)
      if (!alive(t)) return
      if (savedRef.current.total === 0) await talk(p.intro)
      if (alive(t)) void next()
    })()
    return () => {
      token.current++
      stopListening()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- picking a letter ----------

  const tapTile = async (i: number) => {
    if (!puz || busy.current || filled) return
    const ch = puz.choices[i]
    const ans = puz.word.w[puz.idx]
    setHand(false)
    if (ch === ans) return void land(i)

    // Wrong: wobble back, name the letter, maybe a silly swap, then a hint.
    const t = ++token.current
    const m = missesRef.current + 1
    setMisses(m)
    setWobble(i)
    setMood('think')
    sfx.boing()
    later(() => setWobble((w) => (w === i ? -1 : w)), 820)
    const other = sillyWord(puz.word, puz.idx, ch)
    if (other) {
      setSilly(other)
      sfx.giggle()
      await talk([letter(ch), p.oopsSays, wordLine(other.w)])
      if (!alive(t)) return
      setSilly(null)
    } else {
      await talk(letter(ch))
      if (!alive(t)) return
    }
    if (m === 1) await talk([p.listen, wordLine(puz.word.w)])
    else if (m === 2) await talk(p.tryThis)
    else {
      // Third miss: do it together.
      await talk(phrases.together)
      if (!alive(t)) return
      setHand(true)
      await wait(900)
      if (!alive(t)) return
      void land(puz.choices.indexOf(ans))
      return
    }
    if (alive(t)) setMood('idle')
  }

  const land = async (i: number) => {
    if (!puz) return
    const t = ++token.current
    busy.current = true
    setHand(false)
    setLanding(i)
    setMood('happy')
    sfx.whoosh()
    const tile = tileEls.current[i]
    const slot = slotEl.current
    if (tile && slot) {
      const a = tile.getBoundingClientRect()
      const b = slot.getBoundingClientRect()
      const dx = b.left + b.width / 2 - (a.left + a.width / 2)
      const dy = b.top + b.height / 2 - (a.top + a.height / 2)
      const s = Math.min(1, b.height / a.height)
      await tile
        .animate(
          [
            { transform: 'translate(0,0) scale(1)' },
            { transform: `translate(${dx * 0.6}px,${dy * 0.6 - 60}px) scale(${(1 + s) / 2}) rotate(-8deg)`, offset: 0.55 },
            { transform: `translate(${dx}px,${dy}px) scale(${s * 1.1},${s * 0.86})`, offset: 0.85 },
            { transform: `translate(${dx}px,${dy}px) scale(${s})` },
          ],
          { duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' },
        )
        .finished.catch(() => undefined)
    }
    if (!alive(t)) return
    setFilled(true)
    sfx.chime()
    await wait(250)
    if (!alive(t)) return
    // Spell it: each letter lights up as it's named, then the whole word.
    const w = puz.word.w
    for (let k = 0; k < w.length; k++) {
      setLit(k)
      sfx.note(k)
      await talk(letter(w[k]))
      if (!alive(t)) return
    }
    setLit(-1)
    wake(t)
    await talk(wordLine(w))
    if (!alive(t)) return
    await afterWake(t)
  }

  const wake = (t: number) => {
    if (!alive(t) || !puz) return
    setAsleep(false)
    setParty(true)
    sfx.yawn()
    later(() => sfx.sparkle(), 300)
    const first = missesRef.current === 0
    const s = savedRef.current
    const hist = [...s.hist, first].slice(-10)
    const isVowel = puz.idx === 1 && puz.word.w.length === 3
    const review = first ? s.review : [...s.review, { w: puz.word.w, idx: puz.idx }].slice(-8)
    persist({ ...s, hist, review, total: s.total + 1, vowels: s.vowels + (isVowel ? 1 : 0) })
    round.current = [...round.current, puz.word.e]
    setStars((n) => n + 1)
    setNewStar(true)
  }

  const afterWake = async (t: number) => {
    await talk(pick(PRAISE))
    if (!alive(t)) return

    // Every third word: say the word out loud (any sound counts).
    if (micSupported() && savedRef.current.total % 3 === 0) {
      await talk(p.sayIt)
      if (!alive(t)) return
      setMicOn(true)
      await wait(60) // let the mic button mount, then tell it to listen
      if (!alive(t)) return
      setMicKey((k) => k + 1)
      const r = await new Promise<ListenResult | null>((res) => (micResolve.current = res))
      micResolve.current = null
      setMicOn(false)
      if (!alive(t)) return
      if (r?.heard) {
        const read = saidAny(r.text, [puz!.word.w])
        if (read) setConfetti((c) => c + 1)
        await talk(read ? p.youRead : p.heardYou)
        if (!alive(t)) return
      }
    }

    // Level up after 8 of the last 10 woke on the first try.
    const s = savedRef.current
    const firsts = s.hist.filter(Boolean).length
    if (s.level < 4 && s.hist.length >= 8 && firsts >= 8) {
      persist({ ...s, level: (s.level + 1) as Level, hist: [] })
      sfx.fanfare()
      setConfetti((c) => c + 1)
      await talk(p.levelUp)
      if (!alive(t)) return
    }

    // Five stars: the present!
    if (round.current.length >= 5) {
      setParade(round.current)
      round.current = []
      setConfetti((c) => c + 1)
      sfx.tada()
      persist({ ...savedRef.current, gifts: savedRef.current.gifts + 1 })
      await talk(p.gift)
      if (!alive(t)) return
      await wait(1800)
      if (!alive(t)) return
      setParade([])
      setStars(0)
    } else {
      await wait(700)
      if (!alive(t)) return
    }
    void next()
  }

  const onMic = (r: ListenResult) => micResolve.current?.(r)
  // Tapping the picture while the mic is waiting counts too.
  const tapCard = () => {
    if (!puz) return
    if (micResolve.current) {
      stopListening()
      micResolve.current({ heard: true })
      return
    }
    if (asleep) sfx.snore()
    void talk(wordLine(puz.word.w))
  }

  // ---------- render ----------

  if (!puz) return <div className="lw-stage" />
  const ans = puz.word.w[puz.idx]
  const shown = silly ?? puz.word
  const hintIdx = misses >= 2 && !filled ? puz.choices.indexOf(ans) : -1

  return (
    <div className={`lw-stage ${party ? 'is-party' : ''}`}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="lw-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe680" />
            <stop offset=".55" stopColor="#ffc93c" />
            <stop offset="1" stopColor="#ffa91a" />
          </linearGradient>
          <linearGradient id="lw-pip-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#cbb8ff" />
            <stop offset="1" stopColor="#9c7ff5" />
          </linearGradient>
          <linearGradient id="lw-hill-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9eeae" /><stop offset="1" stopColor="#a7dd92" /></linearGradient>
          <linearGradient id="lw-hill-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fdc8c" /><stop offset="1" stopColor="#7ccb78" /></linearGradient>
          <linearGradient id="lw-hill-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fd083" /><stop offset="1" stopColor="#5db86c" /></linearGradient>
        </defs>
      </svg>

      <Scenery />

      <div className="lw-layout">
        <div className="lw-top">
          <div className="lw-progress">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={`lw-star ${i < stars ? 'is-on' : ''} ${newStar && i === stars - 1 ? 'is-new' : ''}`}>
                <svg viewBox="0 0 40 40">
                  <path className="socket" d="M20 3.5l4.9 10.1 11.1 1.5-8.1 7.7 2 11-9.9-5.4-9.9 5.4 2-11-8.1-7.7 11.1-1.5z" />
                  <ellipse className="shine" cx="15" cy="14" rx="3.4" ry="2.1" transform="rotate(-30 15 14)" />
                </svg>
              </span>
            ))}
            <span className="lw-progress__gift">🎁</span>
            {saved.gifts > 0 && <span className="lw-progress__count">{saved.gifts}</span>}
          </div>
        </div>

        <div className="lw-puzzle">
          <div className="lw-card-area">
            <div className="lw-card" style={{ '--scene': shown.scene } as CSSProperties} key={puz.word.w}>
              <button type="button" className="lw-card__scene" onClick={tapCard} aria-label={puz.word.w}>
                <div className="lw-card__rays" />
                <div className="lw-card__floor" />
                <div className={`lw-card__emoji ${asleep && !silly ? 'is-asleep' : ''} ${silly ? 'is-silly' : ''}`} key={shown.w}>
                  {shown.e}
                </div>
                {asleep && !silly && (
                  <span className="lw-zzz" aria-hidden="true">
                    <i>z</i>
                    <i>z</i>
                    <i>Z</i>
                  </span>
                )}
              </button>
              <div className="lw-card__sparkles">
                {[
                  { left: '4%', top: '12%', width: '9%' },
                  { left: '-2%', top: '52%', width: '9%', animationDelay: '-.4s' },
                  { right: '0%', top: '46%', width: '12%', animationDelay: '-.8s' },
                  { right: '12%', bottom: '0%', width: '8%', animationDelay: '-.2s' },
                  { left: '22%', bottom: '2%', width: '10%', animationDelay: '-.6s' },
                ].map((st, k) => (
                  <svg key={k} style={st} viewBox="0 0 20 20">
                    <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" />
                  </svg>
                ))}
              </div>
              <div className={`lw-pip lw-pip--${mood}`}>
                <button
                  type="button"
                  className={`lw-bubble ${misses > 0 && !filled ? 'is-hint' : ''}`}
                  onClick={() => void talk([wordLine(puz.word.w), p.whichLetter])}
                  aria-label="Say it again"
                >
                  <Speaker />
                </button>
                <Pip mood={mood} />
              </div>
            </div>
          </div>

          <div className="lw-word-area">
            <div className="lw-word">
              {[...puz.word.w].map((ch, i) => {
                const gap = i === puz.idx && !filled
                const style = party ? ({ '--c': `var(--lw-jelly-${JELLY[(i + 2) % 5]})`, animationDelay: `${-0.55 + i * 0.12}s` } as CSSProperties) : undefined
                return (
                  <span
                    key={i}
                    ref={i === puz.idx ? slotEl : undefined}
                    className={['lw-slot', gap ? 'lw-slot--empty' : '', gap && misses > 0 ? 'lw-slot--hint' : '', party ? 'party' : '', lit === i ? 'is-lit' : '', i === puz.idx && filled && !party ? 'is-landed' : ''].join(' ')}
                    style={style}
                    onClick={() => !gap && void talk(letter(ch))}
                  >
                    {gap ? (
                      <>
                        <svg className="lw-slot__dash" viewBox="0 0 86 112" preserveAspectRatio="none">
                          <rect x="3" y="3" width="80" height="106" rx="22" />
                        </svg>
                        {[1, 2, 3].map((s) => (
                          <svg key={s} className={`lw-slot__spark s${s}`} viewBox="0 0 20 20">
                            <path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" />
                          </svg>
                        ))}
                      </>
                    ) : (
                      <span className="lw-slot__glyph">{ch}</span>
                    )}
                  </span>
                )
              })}
              <svg className="lw-word__swoosh" viewBox="0 0 100 20" preserveAspectRatio="none">
                <path d="M4 6 Q50 22 92 6" fill="none" stroke="var(--lw-gold-dark)" strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d="M84 3 L94 5 L89 13" fill="none" stroke="var(--lw-gold-dark)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>
        </div>

        <div className="lw-tiles-area">
          {micOn ? (
            <div className="lw-mic">
              <MicButton startKey={micKey} onResult={onMic} />
            </div>
          ) : (
            <div className={`lw-tray ${filled ? 'is-done' : ''}`} key={puz.word.w + puz.idx}>
              {puz.choices.map((ch, i) => (
                <button
                  key={`${ch}${i}`}
                  ref={(el) => {
                    tileEls.current[i] = el
                  }}
                  type="button"
                  className={[
                    'lw-tile',
                    landing === i ? (filled ? 'is-placed' : 'is-landing') : landing >= 0 || filled ? 'is-gone' : wobble === i ? 'is-wobble' : 'is-idle',
                    hintIdx === i ? 'is-hint' : hintIdx >= 0 ? 'is-dim' : '',
                  ].join(' ')}
                  style={{ '--c': `var(--lw-jelly-${colors[i]})`, animationDelay: `${i * -0.7}s` } as CSSProperties}
                  onClick={() => void tapTile(i)}
                  aria-label={ch}
                >
                  <span className="lw-tile__glyph">{ch}</span>
                  {wobble === i && (
                    <svg className="lw-tile__shake" viewBox="0 0 160 112">
                      <path d="M14 30 Q4 56 14 82" />
                      <path d="M4 40 Q-2 56 4 72" opacity=".6" />
                      <path d="M146 30 Q156 56 146 82" />
                      <path d="M156 40 Q162 56 156 72" opacity=".6" />
                    </svg>
                  )}
                  {hand && hintIdx === i && <span className="lw-hand">👆</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {parade.length > 0 && (
        <div className="lw-parade" aria-hidden="true">
          {parade.map((e, i) => (
            <span key={i} style={{ animationDelay: `${i * 0.15}s` }}>
              {e}
            </span>
          ))}
        </div>
      )}
      {confetti > 0 && <Confetti burst={confetti} pieces={['⭐', '🎉', '✨', '💛', '🎈']} />}
    </div>
  )
}

function Speaker() {
  return (
    <svg viewBox="0 0 32 32">
      <path d="M5 12.5h4.5L16 7v18l-6.5-5.5H5a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 5 12.5z" fill="#3b2f2f" />
      <path className="wave" d="M20 11.5a6 6 0 0 1 0 9" fill="none" stroke="#3b2f2f" strokeWidth="2.6" strokeLinecap="round" />
      <path className="wave wave2" d="M23.5 8a11 11 0 0 1 0 16" fill="none" stroke="#3b2f2f" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

const CLOUD = 'M20 45a16 16 0 0 1 2-32 22 22 0 0 1 40-6 18 18 0 0 1 32 10 14 14 0 0 1 6 28z'
function Flower({ style, petal, mid }: { style: CSSProperties; petal: string; mid: string }) {
  return (
    <svg className="lw-flower" style={style} viewBox="0 0 40 40">
      <g fill={petal}>
        <circle cx="20" cy="9" r="7" />
        <circle cx="31" cy="17" r="7" />
        <circle cx="27" cy="30" r="7" />
        <circle cx="13" cy="30" r="7" />
        <circle cx="9" cy="17" r="7" />
      </g>
      <circle cx="20" cy="21" r="6" fill={mid} />
    </svg>
  )
}

function Scenery() {
  return (
    <div className="lw-scenery" aria-hidden="true">
      <svg className="lw-cloud" style={{ left: '6%', top: '17%', width: 120 }} viewBox="0 0 120 50">
        <path d={CLOUD} />
      </svg>
      <svg className="lw-cloud" style={{ right: '4%', top: '40%', width: 90, opacity: 0.7, animationDuration: '50s' }} viewBox="0 0 120 50">
        <path d={CLOUD} />
      </svg>
      <i className="lw-bokeh" style={{ left: '-12%', top: '4%', width: '46%' }} />
      <i className="lw-bokeh" style={{ right: '-18%', top: '22%', width: '56%', opacity: 0.5 }} />
      <i className="lw-bokeh" style={{ left: '30%', top: '-10%', width: '30%', opacity: 0.35 }} />
      <svg className="lw-hills" viewBox="0 0 400 200" preserveAspectRatio="none">
        <path d="M0 70 C 80 20, 160 30, 230 60 S 360 40, 400 50 L400 200 L0 200Z" fill="url(#lw-hill-a)" />
        <path d="M0 110 C 70 80, 150 90, 210 105 S 340 70, 400 95 L400 200 L0 200Z" fill="url(#lw-hill-b)" />
        <path d="M0 150 C 90 125, 190 135, 260 145 S 360 130, 400 140 L400 200 L0 200Z" fill="url(#lw-hill-c)" />
      </svg>
      <Flower style={{ left: '5%', bottom: '3%' }} petal="#fff" mid="#ffc93c" />
      <Flower style={{ right: '6%', bottom: '6%', width: 22 }} petal="#ffb3c9" mid="#fff3b0" />
      <Flower style={{ left: '38%', bottom: '1%', width: 18 }} petal="#fff" mid="#ff9838" />
    </div>
  )
}
