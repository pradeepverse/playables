import { useSyncExternalStore } from 'react'

export type Scene = 'class' | 'ground' | 'library'
export type Pt = { x: number; y: number }
/** Where a child is: their desk, wandering, or in the scene's group formation. */
export type Spot = 'seat' | 'hide' | 'door' | 'window' | 'front' | 'group'

const mq = typeof window !== 'undefined' ? window.matchMedia('(orientation: portrait)') : null
export function usePortrait() {
  return useSyncExternalStore(
    (cb) => (mq?.addEventListener('change', cb), () => mq?.removeEventListener('change', cb)),
    () => !!mq?.matches,
  )
}

const grid = (i: number, xs: number[], ys: number[]): Pt => ({ x: xs[i % xs.length], y: ys[Math.floor(i / xs.length)] })

/** Desk i's seat line (3 × 3). */
export const seat = (i: number, portrait: boolean): Pt =>
  portrait ? grid(i, [19, 50, 81], [50, 65, 80]) : grid(i, [25, 47, 69], [57, 74, 91])

export function spotPos(spot: Spot, i: number, scene: Scene, portrait: boolean): Pt {
  switch (spot) {
    case 'seat':
    case 'hide':
      return seat(i, portrait)
    case 'door':
      return { x: 112, y: portrait ? 70 : 80 }
    case 'window':
      return portrait ? { x: 82, y: 44 } : { x: 87, y: 50 }
    case 'front':
      return scene === 'library' ? (portrait ? { x: 78, y: 92 } : { x: 82, y: 93 }) : { x: 50, y: portrait ? 44 : 50 }
    case 'group':
      if (scene === 'library')
        return portrait
          ? grid(i, [14, 32, 50], [62, 76, 90])
          : i < 5
            ? { x: 14 + i * 12, y: 74 }
            : { x: 20 + (i - 5) * 12, y: 93 }
      return portrait
        ? grid(i, [20, 50, 80], [56, 73, 90])
        : i < 4
          ? { x: 30 + i * 15, y: 66 }
          : { x: 20 + (i - 4) * 15, y: 92 }
  }
}
