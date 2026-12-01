import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GameInfo } from '../games/registry'
import { stopSpeaking } from '../lib/speech'

const HOLD_MS = 1200

/**
 * Parent lock: a toddler mashing the screen shouldn't land back on the menu,
 * so leaving a game takes a 1.2s press-and-hold on the home button.
 */
function HoldHomeButton() {
  const navigate = useNavigate()
  const [progress, setProgress] = useState(0)
  const [hint, setHint] = useState(false)
  const raf = useRef(0)
  const started = useRef(0)

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const tick = () => {
    const p = Math.min(1, (performance.now() - started.current) / HOLD_MS)
    setProgress(p)
    if (p >= 1) navigate('/')
    else raf.current = requestAnimationFrame(tick)
  }
  const begin = () => {
    started.current = performance.now()
    setHint(true)
    raf.current = requestAnimationFrame(tick)
  }
  const cancel = () => {
    cancelAnimationFrame(raf.current)
    setProgress(0)
    window.setTimeout(() => setHint(false), 1200)
  }

  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className="home-hold">
      <button
        className="home-hold__btn"
        aria-label="Hold to go home"
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
      >
        <svg viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r={r} className="home-hold__track" />
          <circle
            cx="30" cy="30" r={r}
            className="home-hold__ring"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
          />
        </svg>
        <span aria-hidden="true">🏠</span>
      </button>
      {hint && <span className="home-hold__hint">Hold…</span>}
    </div>
  )
}

export default function GameShell({ game, children }: { game: GameInfo; children: ReactNode }) {
  useEffect(() => {
    document.title = `${game.title} · Playables`
    return () => {
      stopSpeaking()
      document.title = 'Playables'
    }
  }, [game])

  return (
    <div className="game-shell">
      <HoldHomeButton />
      <main className="game-shell__stage">{children}</main>
    </div>
  )
}
