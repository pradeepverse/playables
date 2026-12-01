import { useCallback, useEffect, useRef, useState } from 'react'
import { listenForSound, stopListening, type ListenResult } from '../../lib/listen'
import { useLater } from '../../lib/useLater'

/**
 * Listens for any sound (a "hi", a blow, humming) and shows a little ear badge
 * whose rings follow the child's loudness. Optional `onLevel` lets a scene
 * react live (e.g. more bubbles the harder she blows).
 */
export function useListen() {
  const [on, setOn] = useState(false)
  const badge = useRef<HTMLDivElement>(null)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stopListening()
    }
  }, [])
  const listen = useCallback(async (maxMs = 7000, onLevel?: (l: number) => void): Promise<ListenResult> => {
    setOn(true)
    let smooth = 0
    const r = await listenForSound({
      maxMs,
      onLevel: (l) => {
        smooth = smooth * 0.6 + l * 0.4
        badge.current?.style.setProperty('--lvl', smooth.toFixed(3))
        onLevel?.(smooth)
      },
    })
    if (alive.current) setOn(false)
    return r
  }, [])
  return { on, badge, listen, stop: stopListening }
}

/** The "I'm listening" badge (purely visual; tapping the scene object is the tap alternative). */
export function ListenBadge({ on, badge, className = '' }: { on: boolean; badge: React.RefObject<HTMLDivElement | null>; className?: string }) {
  return (
    <div ref={badge} className={`ed-listen ${on ? 'ed-listen--on' : ''} ${className}`} aria-hidden="true">
      <i />
      <i />
      <span>👂</span>
    </div>
  )
}

/**
 * Calls `onIdle(n)` after `ms` with no touches while `active`, then again
 * (n = 1, 2, …) every `ms`, up to `max` times. Any touch resets it.
 */
export function useIdle(active: boolean, onIdle: (n: number) => void, ms = 7000, max = 2) {
  const cb = useRef(onIdle)
  cb.current = onIdle
  useEffect(() => {
    if (!active) return
    let n = 0
    let t = 0
    const arm = () => {
      window.clearTimeout(t)
      if (n >= max) return
      t = window.setTimeout(() => {
        n++
        cb.current(n)
        arm()
      }, ms)
    }
    const reset = () => {
      n = 0
      arm()
    }
    arm()
    window.addEventListener('pointerdown', reset)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('pointerdown', reset)
    }
  }, [active, ms, max])
}

/** A token that changes on every flow restart; `alive(t)` says whether `t` is still current. */
export function useFlow() {
  const token = useRef(0)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      token.current++
    }
  }, [])
  return {
    next: () => ++token.current,
    alive: (t: number) => mounted.current && t === token.current,
    current: () => token.current,
  }
}

/** `await wait(ms)` built on useLater: after unmount the timer is cleared and the flow simply stops. */
export function useWait() {
  const later = useLater()
  return useCallback((ms: number) => new Promise<void>((r) => later(r, ms)), [later])
}
