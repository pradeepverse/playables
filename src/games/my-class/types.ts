import { useEffect, useRef, type MutableRefObject } from 'react'
import type { Sayable } from '../../lib/speech'
import type { KidAct, KidArms, KidEyes, KidMouth } from './Kid'
import type { Mischief } from './kids'
import type { Scene, Spot } from './layout'

export type FoodKind = 'idli' | 'vada' | 'dosa' | 'laddu'
export type PeriodId = 'attendance' | 'lesson' | 'pt' | 'tiffin' | 'library' | 'home'

export type KidState = {
  at: Spot
  /** standing up behind the desk */
  stand: boolean
  act: KidAct
  arms: KidArms
  mouth: KidMouth
  eyes: KidEyes
  bubble?: string
  held?: string
  star?: boolean
  mischief?: Mischief
  /** emoji on the desk */
  desk?: string
  /** food on the desk's plate */
  plate?: { food: FoodKind; n: number }
}

export const CALM: Partial<KidState> = {
  act: 'idle', arms: 'down', mouth: 'smile', eyes: 'open', bubble: undefined, held: undefined, mischief: undefined, stand: false,
}

export type Who = number | number[] | 'all'

export type Progress = { day: number; done: PeriodId[]; letter: number }

export type Ctx = {
  kids: KidState[]
  patch: (who: Who, p: Partial<KidState>) => void
  /** Walk children to a spot (staggered by `step` ms), then they stop walking. */
  walk: (who: Who, at: Spot, step?: number) => void
  /** A child (or the whole class, voices > 1) says a line, mouths moving. */
  kidSay: (who: Who, line: Sayable, voices?: number) => Promise<void>
  setScene: (s: Scene) => void
  onKid: MutableRefObject<((i: number) => void) | null>
  onDesk: MutableRefObject<((i: number) => void) | null>
  later: (fn: () => void, ms: number) => void
  progress: Progress
  saveProgress: (p: Partial<Progress>) => void
  /** The period is finished: reward, then back to the timetable. */
  done: () => void
}

/** A ref that's false once the component has unmounted, so async flows can stop. */
export function useAlive() {
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  return alive
}

export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
