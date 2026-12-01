import { useEffect, useRef, useState, type ReactNode } from 'react'

const HOLD_MS = 1200

/**
 * Parent lock: fires `onDone` only after a 1.2s press-and-hold, so a toddler
 * mashing the screen can't trigger it. Shows a filling ring while held.
 */
export default function HoldButton({
  label,
  onDone,
  children,
  className = '',
}: {
  label: string
  onDone: () => void
  children: ReactNode
  className?: string
}) {
  const [progress, setProgress] = useState(0)
  const [hint, setHint] = useState(false)
  const raf = useRef(0)
  const started = useRef(0)
  const hintTimer = useRef(0)

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      window.clearTimeout(hintTimer.current)
    },
    [],
  )

  const tick = () => {
    const p = Math.min(1, (performance.now() - started.current) / HOLD_MS)
    setProgress(p)
    if (p >= 1) {
      setProgress(0)
      setHint(false)
      onDone()
    } else raf.current = requestAnimationFrame(tick)
  }
  const begin = () => {
    window.clearTimeout(hintTimer.current)
    started.current = performance.now()
    setHint(true)
    raf.current = requestAnimationFrame(tick)
  }
  const cancel = () => {
    cancelAnimationFrame(raf.current)
    setProgress(0)
    hintTimer.current = window.setTimeout(() => setHint(false), 1200)
  }

  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className={`hold ${className}`}>
      <button
        className="hold__btn"
        aria-label={label}
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r={r} className="hold__track" />
          <circle
            cx="30" cy="30" r={r}
            className="hold__ring"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
          />
        </svg>
        <span aria-hidden="true">{children}</span>
      </button>
      {hint && <span className="hold__hint">Hold…</span>}
    </div>
  )
}
