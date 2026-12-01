import { useCallback, useEffect, useRef } from 'react'

/**
 * setTimeout that is cleared automatically when the component unmounts,
 * so a game left mid-animation never updates state after it's gone.
 */
export function useLater() {
  const timers = useRef(new Set<number>())
  useEffect(() => {
    const set = timers.current
    return () => set.forEach((t) => window.clearTimeout(t))
  }, [])
  return useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      fn()
    }, ms)
    timers.current.add(t)
  }, [])
}
