import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Confetti from '../../components/Confetti'
import Critter from '../../components/Critter'
import Ellie from '../../components/Ellie'
import { say, sayAlong, stopSpeaking, type Phrase } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { useLater } from '../../lib/useLater'
import { BOOKS, type Actor, type Book, type Page, type Prop, type Scene } from './books'
import { bare, isTricky, soundsOf, type Sound } from './phonics'
import p from './phrases.json'
import meadow from './scenes/meadow.svg?raw'
import pond from './scenes/pond.svg?raw'
import kitchen from './scenes/kitchen.svg?raw'
import forest from './scenes/forest.svg?raw'
import homefront from './scenes/homefront.svg?raw'
import ckitchen from './scenes/ckitchen.svg?raw'
import terrace from './scenes/terrace.svg?raw'
import beach from './scenes/beach.svg?raw'
import Character, { type Who } from '../../components/chennai/Character'
import { Appalam, BananaLeaf, Bin, Jasmine, Kolam, PaperCup, PlasticBag, PowderBowl, RicePlate, SambarPot, Tumbler, type KolamState } from './chennaiProps'
import './StoryTime.css'
import './StoryTime.extra.css'

const ID = 'story-time'
const P = p as unknown as Record<string, Phrase>
const fill = (svg: string) => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')
const SCENES: Record<Scene, string> = {
  meadow: fill(meadow),
  pond: fill(pond),
  home: fill(kitchen),
  forest: fill(forest),
  homefront: fill(homefront),
  ckitchen: fill(ckitchen),
  terrace: fill(terrace),
  beach: fill(beach),
}
/** width ÷ height of each Chennai character's drawing */
const ASPECT: Record<Who, number> = { nila: 300 / 480, paati: 0.5, thatha: 0.5, amma: 0.5, squirrel: 1, crow: 1, cow: 1, puppy: 1, parrot: 1 }
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'ee', 'oo', 'ai', 'oa', 'igh', 'ar', 'or', 'ur', 'ow', 'oi'])

type Saved = { stars: Record<string, number>; seen: boolean }
type Sounding = { k: number; sounds: Sound[] | null; now: number } // now: -1 none yet, 99 = blend
type Turn = { dir: 'next' | 'prev'; p: number; anim: boolean }

/**
 * Story Time: three original picture books for a 5-year-old learning to read
 * with phonics. Two pages side by side (phone landscape), a real 3D page curl,
 * tap any word to hear it sounded out (s-u-n… sun!), or ▶ to hear the page read
 * with the words lighting up.
 */
export default function StoryTime() {
  const [saved, setSaved] = useState<Saved>(() => ({ stars: {}, seen: false, ...load<Partial<Saved>>(ID, {}) }))
  const [book, setBook] = useState<Book | null>(null)
  const persist = (s: Saved) => {
    setSaved(s)
    save(ID, s)
  }

  return (
    <div className="st-root">
      {book ? (
        <Reader
          key={book.id}
          book={book}
          onShelf={() => {
            stopSpeaking()
            setBook(null)
          }}
          onFinish={() => persist({ ...saved, stars: { ...saved.stars, [book.id]: Math.min(3, (saved.stars[book.id] ?? 0) + 1) } })}
          firstTime={!saved.seen}
          onSeen={() => persist({ ...saved, seen: true })}
        />
      ) : (
        <Shelf stars={saved.stars} onOpen={setBook} />
      )}
      <div className="st-rotate" aria-hidden="true">
        <span className="st-rotate__phone">📱</span>
        <span className="st-rotate__arrow">↻</span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- bookshelf

function Shelf({ stars, onOpen }: { stars: Record<string, number>; onOpen: (b: Book) => void }) {
  const later = useLater()
  useEffect(() => {
    later(() => void say(p.pickBook), 500)
  }, [later])
  const open = (b: Book) => {
    sfx.pop()
    void say(P[`t_${b.id}`])
    later(() => onOpen(b), 650)
  }
  return (
    <main className="bk-shelf-screen">
      <div className="bk-shelf">
        <div className="bk-shelf__books">
          {BOOKS.map((b) => (
            <button key={b.id} type="button" className="bk-cover-card st-cover" style={{ '--c1': b.color } as CSSProperties} onClick={() => open(b)} aria-label={b.title}>
              <div className="bk-cover-card__face">
                <div className="st-cover__art">
                  <Art page={b.pages[b.pages.length - 1]} still />
                </div>
                <div className="bk-cover-card__title">{b.title}</div>
              </div>
              {(stars[b.id] ?? 0) > 0 && (
                <div className="bk-award">
                  <div className="bk-award__tails" />
                  <div className="bk-award__rosette" />
                  <div className="bk-award__star">
                    <span className="st-award__n">{'★'.repeat(stars[b.id])}</span>
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
        <div className="bk-shelf__plank" />
      </div>
    </main>
  )
}

// ---------------------------------------------------------------- the book

function Reader({ book, onShelf, onFinish, firstTime, onSeen }: { book: Book; onShelf: () => void; onFinish: () => void; firstTime: boolean; onSeen: () => void }) {
  const later = useLater()
  const n = book.pages.length // spreads 0..n-1 are story pages, n is "The end"
  const wholeWords = new Set((book.whole ?? []).map((w) => w.toLowerCase()))
  const [page, setPage] = useState(0)
  const [turn, setTurn] = useState<Turn | null>(null)
  const [readIdx, setReadIdx] = useState<number | null>(null)
  const [sounding, setSounding] = useState<Sounding | null>(null)
  const [party, setParty] = useState(0)
  const spread = useRef<HTMLDivElement>(null)
  const flow = useRef(0)
  const finished = useRef(false)

  const wait = (ms: number) => new Promise<void>((r) => later(r, ms))
  const stopAll = () => {
    flow.current++
    stopSpeaking()
    setReadIdx(null)
    setSounding(null)
  }

  useEffect(() => {
    if (firstTime) {
      later(() => void say(p.tapWords), 900)
      onSeen()
    }
    return () => stopSpeaking()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Reaching "The end": a star, confetti, and the moral.
  useEffect(() => {
    if (page !== n || finished.current) return
    finished.current = true
    onFinish()
    later(() => {
      sfx.tada()
      setParty((x) => x + 1)
      void say([p.theEnd, P[`m_${book.id}`], p.wellRead])
    }, 400)
  }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  // ----- reading & sounding out

  const readPage = async () => {
    if (readIdx !== null) return stopAll()
    stopAll()
    const t = flow.current
    setReadIdx(-1)
    await sayAlong(P[`s_${book.id}_${page}`] ?? book.pages[page].text, (i) => t === flow.current && setReadIdx(i))
    if (t === flow.current) setReadIdx(null)
  }

  const soundOut = async (k: number, token: string) => {
    stopAll()
    const t = flow.current
    const w = bare(token)
    const whole = P[`w_${w.toLowerCase()}`] ?? w
    if (isTricky(w) || wholeWords.has(w.toLowerCase()) || w.length < 2) {
      setSounding({ k, sounds: null, now: 99 })
      await say(whole)
    } else {
      const sounds = soundsOf(w)
      for (let j = 0; j < sounds.length; j++) {
        if (t !== flow.current) return
        setSounding({ k, sounds, now: j })
        await say(P[`ph_${sounds[j].ph}`] ?? sounds[j].g)
        await wait(140)
      }
      if (t !== flow.current) return
      setSounding({ k, sounds, now: -1 })
      await wait(380)
      if (t !== flow.current) return
      setSounding({ k, sounds, now: 99 })
      await say(whole)
    }
    await wait(900)
    if (t === flow.current) setSounding(null)
  }

  // ----- turning pages

  const endTurn = () => {
    if (!turn) return
    setPage((x) => x + (turn.dir === 'next' ? 1 : -1))
    setTurn(null)
  }

  // Drag a corner to turn by hand; a tap just turns.
  const dragStart = (dir: 'next' | 'prev', e: React.PointerEvent) => {
    if (turn || (dir === 'next' ? page >= n : page <= 0)) return
    e.preventDefault()
    stopAll()
    const box = spread.current!.getBoundingClientRect()
    const pw = box.width / 2
    const x0 = e.clientX
    let pp = dir === 'next' ? 0 : 1
    setTurn({ dir, p: pp, anim: false })
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0
      pp = dir === 'next' ? Math.min(1, Math.max(0, -dx / (pw * 1.6))) : Math.min(1, Math.max(0, 1 - dx / (pw * 1.6)))
      spread.current?.style.setProperty('--bk-p', String(pp))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      const el = spread.current
      if (!el) return
      if (Math.abs(pp - (dir === 'next' ? 0 : 1)) < 0.02) {
        // a tap
        el.style.removeProperty('--bk-p')
        sfx.whoosh()
        setTurn({ dir, p: dir === 'next' ? 0 : 1, anim: true })
        return
      }
      const commit = dir === 'next' ? pp > 0.25 : pp < 0.75
      const target = commit ? (dir === 'next' ? 1 : 0) : dir === 'next' ? 0 : 1
      sfx.whoosh()
      el.style.transition = '--bk-p 420ms cubic-bezier(.3,.1,.3,1)'
      el.style.setProperty('--bk-p', String(target))
      el.addEventListener(
        'transitionend',
        () => {
          el.style.transition = ''
          el.style.removeProperty('--bk-p')
          if (commit) setPage((x) => x + (dir === 'next' ? 1 : -1))
          setTurn(null)
        },
        { once: true },
      )
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // ----- what each side of each spread shows

  const sheet = (i: number, side: 'left' | 'right', live = false): ReactNode => {
    if (i < 0 || i > n) return <div className={`bk-sheet bk-sheet--${side}`} />
    const folio = <div className="bk-folio">{i * 2 + (side === 'left' ? 1 : 2)}</div>
    if (side === 'left') {
      const pg = book.pages[Math.min(i, n - 1)]
      return (
        <div className="bk-sheet bk-sheet--left">
          <div className="bk-art">
            <Art page={pg} still={!live} final={i === n} />
          </div>
          {folio}
        </div>
      )
    }
    if (i === n) {
      return (
        <div className="bk-sheet bk-sheet--right">
          <div className="st-end">
            <div className="st-end__star">⭐</div>
            <div className="st-end__title">The End</div>
            <p className="st-end__moral">{P[`m_${book.id}`].en}</p>
            <p className="st-end__talk">💬 {P[`q_${book.id}`].en}</p>
            {live && (
              <button type="button" className="st-end__again" onClick={() => (stopAll(), setPage(0))} aria-label="Read again">
                ↺
              </button>
            )}
          </div>
          {folio}
        </div>
      )
    }
    return (
      <div className="bk-sheet bk-sheet--right">
        <TextPage
          text={book.pages[i].text}
          whole={wholeWords}
          readIdx={live ? readIdx : null}
          sounding={live ? sounding : null}
          onWord={live ? soundOut : undefined}
        />
        {folio}
      </div>
    )
  }

  let L: ReactNode, R: ReactNode, front: ReactNode = null, back: ReactNode = null
  if (turn?.dir === 'next') {
    L = sheet(page, 'left')
    R = sheet(page + 1, 'right')
    front = sheet(page, 'right')
    back = sheet(page + 1, 'left')
  } else if (turn?.dir === 'prev') {
    L = sheet(page - 1, 'left')
    R = sheet(page, 'right')
    front = sheet(page - 1, 'right')
    back = sheet(page, 'left')
  } else {
    L = sheet(page, 'left', true)
    R = sheet(page, 'right', true)
  }

  return (
    <main className="bk-stage">
      <button type="button" className="st-shelf-btn" onClick={onShelf} aria-label="Bookshelf">
        📚
      </button>
      <div className={`bk-book ${turn ? 'is-turning' : ''} ${readIdx !== null ? 'is-reading is-live' : ''}`}>
        <div className="bk-board" />
        <div className="bk-block" />
        <div
          ref={spread}
          className={`bk-spread ${turn?.anim ? (turn.dir === 'next' ? 'is-anim-next' : 'is-anim-prev') : ''}`}
          style={turn && !turn.anim ? ({ '--bk-p': turn.p } as CSSProperties) : undefined}
          onAnimationEnd={(e) => e.target === e.currentTarget && endTurn()}
        >
          <section className="bk-page bk-page--left">
            {L}
            <div className="bk-cast" />
          </section>
          <section className="bk-page bk-page--right">
            {R}
            <div className="bk-cast" />
          </section>
          <div className="bk-gutter" />
          <div className="bk-turn">{turn && <Strips i={0} front={front} back={back} />}</div>
        </div>
        <div className="bk-controls">
          {page < n && (
            <button type="button" className="bk-play" onClick={() => void readPage()} aria-label="Read to me">
              <svg className="ic-play" viewBox="0 0 24 24">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="#fff" />
              </svg>
              <svg className="ic-pause" viewBox="0 0 24 24">
                <rect x="6" y="5" width="4.2" height="14" rx="1.6" fill="#fff" />
                <rect x="13.8" y="5" width="4.2" height="14" rx="1.6" fill="#fff" />
              </svg>
            </button>
          )}
          {page > 0 && (
            <button type="button" className="bk-curl bk-curl--prev" onPointerDown={(e) => dragStart('prev', e)} aria-label="Back">
              <span className="bk-curl__fold" />
              <span className="bk-curl__badge">
                <Chevron flip />
              </span>
            </button>
          )}
          {page < n && (
            <button type="button" className="bk-curl bk-curl--next" onPointerDown={(e) => dragStart('next', e)} aria-label="Next page">
              <span className="bk-curl__fold" />
              <span className="bk-curl__badge">
                <Chevron />
              </span>
            </button>
          )}
        </div>
      </div>
      <nav className="bk-progress" aria-label="Pages">
        {Array.from({ length: n + 1 }, (_, k) => (
          <i key={k} className={`bk-dot ${k < page ? 'bk-dot--done' : ''} ${k === page ? 'bk-dot--now' : ''}`} />
        ))}
      </nav>
      {party > 0 && <Confetti burst={party} pieces={['⭐', '📖', '✨', '💛', '🎉']} />}
    </main>
  )
}

/** The turning leaf: 8 hinged strips, each showing its slice of the front and back pages. */
function Strips({ i, front, back }: { i: number; front: ReactNode; back: ReactNode }) {
  if (i >= 8) return null
  return (
    <div className={`bk-strip ${i === 7 ? 'bk-strip--tip' : ''}`} style={{ '--i': i } as CSSProperties}>
      <div className="bk-face bk-face--front">{front}</div>
      <div className="bk-face bk-face--back">{back}</div>
      <Strips i={i + 1} front={front} back={back} />
    </div>
  )
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ---------------------------------------------------------------- text

/** Splits "Kit and Pup ran up. "Can we get in?"" into lines at sentence ends. */
function lines(text: string): string[][] {
  const out: string[][] = [[]]
  for (const tok of text.split(' ')) {
    out[out.length - 1].push(tok)
    if (/[.!?]["”]?$/.test(tok) && !/\.\.\.$/.test(tok)) out.push([])
  }
  return out.filter((l) => l.length)
}

function TextPage({
  text,
  whole,
  readIdx,
  sounding,
  onWord,
}: {
  text: string
  whole: Set<string>
  readIdx: number | null
  sounding: Sounding | null
  onWord?: (k: number, token: string) => void
}) {
  let k = 0
  return (
    <div className="bk-text">
      {lines(text).map((line, li) => (
        <div key={li} className="bk-line">
          {line.map((tok) => {
            const idx = k++
            const m = /^([^A-Za-z']*)(.*?)([^A-Za-z']*)$/.exec(tok)!
            const [, pre, core, post] = m
            const s = sounding?.k === idx ? sounding : null
            const cls = [
              'bk-word',
              s ? 'bk-word--sounding' : '',
              readIdx !== null && readIdx >= 0 && idx < readIdx ? 'bk-word--read' : '',
              readIdx === idx ? 'bk-word--now' : '',
              s && (isTricky(core) || whole.has(core.toLowerCase())) ? 'st-word--tricky' : '',
            ].join(' ')
            return (
              <span key={idx} className="st-tok">
                {pre && <span className="bk-punct">{pre}</span>}
                <button type="button" className={cls} onClick={onWord ? () => onWord(idx, core) : undefined} tabIndex={onWord ? 0 : -1}>
                  {s?.sounds ? <Graphemes word={core} sounds={s.sounds} now={s.now} /> : core}
                </button>
                {post && <span className="bk-punct">{post}</span>}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function Graphemes({ word, sounds, now }: { word: string; sounds: Sound[]; now: number }) {
  let at = 0
  return (
    <>
      {sounds.map((s, j) => {
        const shown = word.slice(at, at + s.g.length)
        at += s.g.length
        const kind = VOWELS.has(s.g.toLowerCase()) ? 'bk-g--vowel' : s.g.length > 1 ? 'bk-g--digraph' : ''
        return (
          <span key={j} className={`bk-g ${kind} ${now === j ? 'bk-g--now' : ''} ${now === 99 ? 'bk-g--blend' : ''}`}>
            {shown}
            <i className="bk-g__dot" />
          </span>
        )
      })}
    </>
  )
}

// ---------------------------------------------------------------- pictures

function Art({ page, still = false, final = false }: { page: Page; still?: boolean; final?: boolean }) {
  return (
    <div className={`st-art ${still ? 'is-still' : ''} ${final ? 'is-final' : ''}`}>
      <div className="st-art__scene" dangerouslySetInnerHTML={{ __html: SCENES[page.scene] }} />
      {page.props?.filter((pr) => pr.e === 'pit').map((pr, i) => <PropView key={`pit${i}`} prop={pr} />)}
      {page.cast.map((a, i) => (
        <ActorView key={i} a={a} still={still} />
      ))}
      {page.props?.filter((pr) => pr.e !== 'pit').map((pr, i) => <PropView key={i} prop={pr} />)}
      {final && <div className="st-art__glow" />}
    </div>
  )
}

function ActorView({ a, still }: { a: Actor; still: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const tap = () => {
    if (still) return
    if ('who' in a && a.who === 'ellie') sfx.trumpet()
    else sfx.giggle()
    ref.current?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.12,.88)' }, { transform: 'scale(.95,1.06)' }, { transform: 'scale(1,1)' }], { duration: 420 })
  }
  if ('c' in a) {
    const st: CSSProperties = { left: `${a.x}%`, bottom: `${a.y}%`, height: `${a.size}%`, aspectRatio: String(ASPECT[a.c]), transform: `translateX(-50%)${a.flip ? ' scaleX(-1)' : ''}` }
    const tapC = () => {
      if (still) return
      sfx.giggle()
      ref.current?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.1,.9)' }, { transform: 'scale(.96,1.05)' }, { transform: 'scale(1,1)' }], { duration: 420 })
    }
    return (
      <div className="st-actor st-actor--c" style={st} onClick={tapC}>
        <div ref={ref} className="st-actor__body">
          <Character who={a.c} mouth={a.mouth} eyes={a.eyes} arms={a.arms} mood={a.mood} hop={still ? false : a.hop} follow={!still} />
        </div>
      </div>
    )
  }
  const tilt = 'tilt' in a && a.tilt ? ` rotate(${a.tilt}deg)` : ''
  const style: CSSProperties = { left: `${a.x}%`, bottom: `${a.y}%`, height: `${a.size}%`, transform: `translateX(-50%)${a.flip ? ' scaleX(-1)' : ''}${tilt}` }
  return (
    <div className="st-actor" style={style} onClick={tap}>
      <div ref={ref} className="st-actor__body">
        {a.who === 'ellie' ? (
          <Ellie mouth={a.mouth} eyes={a.eyes} className={a.act} mud={a.dirty ? ['tummy', 'head', 'hands'] : []} follow={!still} />
        ) : (
          <Critter kind={a.who} mood={a.mood} dirty={a.dirty} />
        )}
      </div>
    </div>
  )
}

function PropView({ prop }: { prop: Prop }) {
  const pos: CSSProperties = { left: `${prop.x}%`, bottom: `${prop.y}%` }
  switch (prop.e) {
    case 'pit':
      return <div className="st-pit" style={{ ...pos, width: `${prop.size}%` }} />
    case 'log':
      return (
        <svg className="st-log" style={{ ...pos, width: `${prop.size}%` }} viewBox="0 0 200 60" aria-hidden="true">
          <rect x="10" y="10" width="170" height="44" rx="22" fill="#9a6235" stroke="#6e4220" strokeWidth="4" />
          <path d="M30 24 H120 M50 38 H160" stroke="#7d4c26" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="180" cy="32" rx="16" ry="22" fill="#e0b17c" stroke="#6e4220" strokeWidth="4" />
          <ellipse cx="180" cy="32" rx="8" ry="11" fill="none" stroke="#b98450" strokeWidth="3" />
        </svg>
      )
    case 'tower':
    case 'tumble': {
      const colors = ['#ff6b8f', '#ffc93c', '#2fb0f2', '#25c48a', '#8f7bff', '#ff9838']
      return (
        <div className={`st-blocks st-blocks--${prop.e}`} style={{ ...pos, height: `${prop.size}%` }}>
          {colors.map((c, i) => (
            <i key={i} style={{ background: c, '--i': i } as CSSProperties} />
          ))}
        </div>
      )
    }
    case 'kolam-dots':
    case 'kolam-half':
    case 'kolam-full':
    case 'kolam-flower':
    case 'kolam-smudged':
      return (
        <div className="st-flat" style={{ ...pos, width: `${prop.size}%` }}>
          <Kolam state={prop.e.slice(6) as KolamState} />
        </div>
      )
    case 'tumbler':
    case 'bowl':
    case 'plate':
    case 'plate-empty':
    case 'leaf':
    case 'appalam':
    case 'sambar':
    case 'jasmine':
    case 'cup':
    case 'bag':
    case 'bin': {
      const Art = {
        tumbler: <Tumbler />,
        bowl: <PowderBowl />,
        plate: <RicePlate />,
        'plate-empty': <RicePlate empty />,
        leaf: <BananaLeaf />,
        appalam: <Appalam />,
        sambar: <SambarPot />,
        jasmine: <Jasmine />,
        cup: <PaperCup />,
        bag: <PlasticBag />,
        bin: <Bin />,
      }[prop.e]
      return (
        <div className={`st-thing ${prop.anim ? `st-anim-${prop.anim}` : ''}`} style={{ ...pos, height: `${prop.size}%` }}>
          {Art}
        </div>
      )
    }
    case 'rainbow':
      return <div className="st-rainbow" style={{ ...pos, width: `${prop.size * 2}%` }} />
    default:
      return (
        <span className={`st-prop ${prop.anim ? `st-anim-${prop.anim}` : ''}`} style={{ ...pos, fontSize: `${prop.size}cqh` }}>
          {prop.e}
        </span>
      )
  }
}
