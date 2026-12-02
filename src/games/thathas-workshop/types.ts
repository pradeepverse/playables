import type { Group, Object3D, Vector3 } from 'three'
import type { Sayable } from '../../lib/speech'
import type { Particles, Tweens } from '../../lib/three-kit'

/** What the engine lends each machine. */
export type Ctx = {
  tw: Tweens
  fx: Particles
  /** Thatha says it (his mouth moves while he talks). */
  say: (s: Sayable) => Promise<void>
  /** The machine did its job: star, confetti, fanfare, saved. */
  finish: () => void
  /** How many times this machine was finished before (saved). */
  timesDone: number
}

type Base = {
  /** Invisible, oversized hit shape (≥ 72px on screen). */
  hit: Object3D
  enabled?: () => boolean
  /** A quick tap without dragging: every control also works by tapping. */
  tap?: () => void
  end?: () => void
}

/** Drag along one line on screen (lever, rope). `t` 0..1 is relative to where the finger started. */
export type SlideHandle = Base & {
  kind: 'slide'
  a: () => Vector3
  b: () => Vector3
  t: () => number
  start?: () => void
  move: (t: number, dt: number) => void
}

/** Turn around a point on screen (knob, dial). `da` > 0 is clockwise. */
export type TurnHandle = Base & {
  kind: 'turn'
  pivot: () => Vector3
  start?: () => void
  move: (da: number) => void
}

export type TapHandle = Base & { kind: 'tap' }

/** Pick an object up and drop it somewhere (world position on release). */
export type DragHandle = Base & {
  kind: 'drag'
  obj: Object3D
  start?: () => void
  drop: (world: Vector3) => void
}

export type Handle = SlideHandle | TurnHandle | TapHandle | DragHandle

export type Machine = {
  root: Group
  /** Camera framing, in the machine's local space. */
  frame: { center: Vector3; halfW: number; halfH: number; pitch: number; yaw?: number }
  handles: Handle[]
  /** Called on arrival: (re)start and say what to do. */
  enter: () => void
  /** The spoken nudge for whatever comes next. */
  hint: () => Sayable
  /** The part to glow when the child seems unsure. */
  focus: () => Object3D | null
  update: (dt: number, time: number) => void
  setXray: (on: boolean) => void
  xrayLine: Sayable
}
