import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Critter, { type CritterMood } from '../../components/Critter'
import { numberPhrase, say, textOf, type Phrase, type Sayable } from '../../lib/speech'
import { useLang } from '../../lib/settings'
import { sfx } from '../../lib/sound'
import { useLater } from '../../lib/useLater'
import p from './phrases.json'

export const P = p as unknown as Record<string, Phrase>

/** Number as a spoken phrase, with this game's 21–30 on top of the shared 0–20. */
export const num = (n: number): Phrase => (n <= 20 ? numberPhrase(n) : P[`n${n}`] ?? { en: String(n) })

function flat(s: Sayable, out: (Phrase | string)[] = []) {
  if (Array.isArray(s)) s.forEach((x) => flat(x, out))
  else out.push(s)
  return out
}

/**
 * Bloom the bunny's voice for one chapter: `tell` speaks and shows the line in
 * the speech bubble, `talk` only speaks. Both resolve true if the chapter is
 * still on screen. `wait` never resolves after the chapter is gone, so an
 * async lesson script simply stops when the child leaves.
 */
export function useNarrator() {
  const later = useLater()
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const [bubble, setBubble] = useState<Sayable>('')
  const [mood, setMood] = useState<CritterMood>('happy')
  const talk = useCallback(async (s: Sayable) => {
    if (!alive.current) return false
    await say(s)
    return alive.current
  }, [])
  const tell = useCallback(
    (s: Sayable) => {
      if (alive.current) setBubble(s)
      return talk(s)
    },
    [talk],
  )
  const wait = useCallback((ms: number) => new Promise<void>((r) => later(r, ms)), [later])
  return { bubble, setBubble, mood, setMood, tell, talk, wait, alive }
}

export function Stage({
  title,
  bubble,
  mood = 'happy',
  board,
  panel,
  className = '',
}: {
  title: Phrase
  bubble: Sayable
  mood?: CritterMood
  board: ReactNode
  panel: ReactNode
  className?: string
}) {
  const lang = useLang()
  const text = flat(bubble)
    .map((x) => textOf(x, lang))
    .join(' ')
  return (
    <div className={`ft-stage ${className}`}>
      <header className="ft-head">
        <Critter kind="bunny" mood={mood} className="ft-bunny" colors={['#fff4fb', '#ffd3ea']} />
        <div className="ft-bubble">
          <b>{textOf(title, lang)}</b>
          {text && <span>{text}</span>}
        </div>
      </header>
      <div className="ft-body">
        <div className="ft-boardwrap">{board}</div>
        <aside className="ft-panel">{panel}</aside>
      </div>
    </div>
  )
}

/** Big number answer buttons. A wrong pick wobbles and greys out; never a buzzer. */
export function Choices({
  options,
  right,
  onRight,
  onWrong,
  disabled = false,
}: {
  options: number[]
  right: number
  onRight: () => void
  onWrong: (picked: number) => void
  disabled?: boolean
}) {
  const [wrong, setWrong] = useState<number[]>([])
  const [shake, setShake] = useState(-1)
  return (
    <div className="ft-choices">
      {options.map((n) => (
        <button
          key={n}
          className={`ft-choice${wrong.includes(n) ? ' ft-choice--off' : ''}${shake === n ? ' ft-wobble' : ''}`}
          disabled={disabled || wrong.includes(n)}
          onClick={() => {
            if (n === right) {
              sfx.chime()
              onRight()
            } else {
              sfx.boing()
              setWrong((w) => [...w, n])
              setShake(n)
              onWrong(n)
            }
          }}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

export function Meter({ icon, label, value, delta, hot }: { icon: ReactNode; label: Phrase; value: ReactNode; delta?: string; hot?: boolean }) {
  const lang = useLang()
  return (
    <div className={`ft-meter${hot ? ' ft-meter--hot' : ''}`}>
      <span className="ft-meter__icon">{icon}</span>
      <span className="ft-meter__label">{textOf(label, lang)}</span>
      <span className="ft-meter__value">{value}</span>
      {delta && (
        <span key={delta + String(value)} className="ft-meter__delta">
          {delta}
        </span>
      )}
    </div>
  )
}

export function BigButton({ children, onClick, tone = 'go', disabled }: { children: ReactNode; onClick: () => void; tone?: 'go' | 'soft'; disabled?: boolean }) {
  return (
    <button className={`ft-btn ft-btn--${tone}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

export function Label({ p: phrase }: { p: Phrase }) {
  const lang = useLang()
  return <>{textOf(phrase, lang)}</>
}

/** A little fenced square: the picture for "perimeter". */
export function PerimIcon({ size = 44 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <rect x="6" y="6" width="28" height="28" rx="3" fill="#fff8" stroke="#a0522d" strokeWidth="5" strokeDasharray="7 3" />
      {[6, 34].map((x) => [6, 34].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.4" fill="#6b3a1e" />))}
    </svg>
  )
}

/** Four coloured tiles: the picture for "area". */
export function AreaIcon({ size = 44 }: { size?: number }) {
  const c = ['#ff6b8b', '#ffe14d', '#4dc3ff', '#6fd66f']
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      {c.map((f, i) => (
        <rect key={f} x={6 + (i % 2) * 14.5} y={6 + Math.floor(i / 2) * 14.5} width="13" height="13" rx="2.5" fill={f} />
      ))}
    </svg>
  )
}
