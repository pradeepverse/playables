/**
 * The house's furniture (things that open) and the everyday objects hidden
 * inside them, each with a little "what it does" animation. All primitives.
 */
import {
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { sfx } from '../../lib/sound'
import type { Phrase } from '../../lib/speech'
import { ease, Jelly, paint, part, Particles, toon, Tweens, worldOf } from './kit'
import p from './phrases.json'

const box = (w: number, h: number, d: number, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, r)
const sphere = (r: number, s = 24) => new SphereGeometry(r, s, Math.round(s * 0.75))
const lathe = (pts: [number, number][], seg = 28) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg)
const flat = (w: number, h: number, color: string, glow = 0) => new Mesh(new PlaneGeometry(w, h), toon(color, glow))
const at = <T extends { position: Vector3 }>(o: T, x: number, y: number, z: number) => (o.position.set(x, y, z), o)

// ====================================================================
// Furniture
// ====================================================================

export type BoxId = 'fridge' | 'cupboard' | 'toybox' | 'wardrobe'

export type Door = { pivot: Group; axis: 'x' | 'y'; open: number }

export type Furniture = {
  id: BoxId
  name: Phrase
  root: Group
  jelly: Jelly
  doors: Door[]
  /** Local point the hidden object comes out of. */
  mouth: Vector3
  /** Size of the invisible, generous tap area. */
  hit: [number, number, number]
  isOpen: boolean
}

function door(parent: Group, hingeX: number, y: number, z: number, w: number, h: number, color: string, knobColor = '#ffffff', axis: 'x' | 'y' = 'y', open?: number): Door {
  const pivot = at(new Group(), hingeX, y, z)
  const dir = Math.sign(-hingeX) || 1 // door extends from the hinge toward the middle
  const slab = at(part(box(w, h, 0.16, 0.07), color), (dir * w) / 2, 0, 0.08)
  const knob = at(part(sphere(0.1, 12), knobColor), dir * (w - 0.2), 0, 0.22)
  pivot.add(slab, knob)
  parent.add(pivot)
  return { pivot, axis, open: open ?? -dir * 1.95 }
}

function furniture(id: BoxId, name: Phrase, build: (g: Group) => { doors: Door[]; mouth: Vector3; hit: [number, number, number] }): Furniture {
  const root = new Group()
  const inner = new Group()
  root.add(inner)
  const made = build(inner)
  return { id, name, root, jelly: new Jelly(inner), isOpen: false, ...made }
}

export function makeFridge() {
  return furniture('fridge', p.fridge, (g) => {
    g.add(at(part(box(2.1, 3.4, 1.5, 0.22), '#eef4ff'), 0, 1.7, 0))
    // Cold, glowing inside with shelves (seen when the door opens).
    g.add(at(flat(1.8, 2.1, '#cdeeff', 0.5), 0, 1.15, 0.76))
    for (const y of [0.55, 1.2, 1.85]) g.add(at(part(box(1.8, 0.06, 0.3, 0.02), '#ffffff', { line: false }), 0, y, 0.78))
    // Freezer door (stays shut) with a magnet or two.
    g.add(at(part(box(1.98, 0.95, 0.16, 0.08), '#f7faff'), 0, 2.75, 0.82))
    g.add(at(part(sphere(0.13, 12), '#ff6b8a'), -0.5, 2.85, 0.93), at(part(sphere(0.11, 12), '#7ad7ff'), 0.4, 2.65, 0.93))
    g.add(at(part(new CapsuleGeometry(0.06, 0.5, 4, 8), '#b8c4d6'), -0.8, 2.6, 0.95))
    const d = door(g, -0.99, 1.15, 0.76, 1.98, 2.25, '#f7faff', '#b8c4d6')
    d.pivot.add(at(part(sphere(0.16, 12), '#ffd84d'), 1.3, 0.6, 0.2), at(part(sphere(0.12, 12), '#9be58b'), 0.6, -0.4, 0.2))
    return { doors: [d], mouth: new Vector3(0, 1.2, 0.9), hit: [2.6, 4, 2.2] }
  })
}

export function makeCupboard() {
  return furniture('cupboard', p.cupboard, (g) => {
    for (const x of [-0.85, 0.85]) g.add(at(part(new CylinderGeometry(0.09, 0.07, 0.3, 10), '#a8693d'), x, 0.15, 0))
    g.add(at(part(box(2.2, 1.9, 1.3, 0.14), '#e9a86a'), 0, 1.25, 0))
    g.add(at(part(box(2.4, 0.18, 1.45, 0.06), '#fff1d6'), 0, 2.26, 0)) // countertop
    g.add(at(flat(1.95, 1.65, '#8a5432'), 0, 1.25, 0.66))
    g.add(at(part(box(1.95, 0.06, 0.3, 0.02), '#c98a55', { line: false }), 0, 1.2, 0.68))
    const a = door(g, -0.98, 1.25, 0.66, 0.96, 1.62, '#ffc78f', '#ffffff')
    const b = door(g, 0.98, 1.25, 0.66, 0.96, 1.62, '#ffc78f', '#ffffff')
    return { doors: [a, b], mouth: new Vector3(0, 1.2, 0.8), hit: [2.7, 2.8, 2] }
  })
}

export function makeToybox() {
  return furniture('toybox', p.toybox, (g) => {
    g.add(at(part(box(2.3, 1.1, 1.5, 0.16), '#7cc8ff'), 0, 0.55, 0))
    g.add(at(part(box(2.34, 0.16, 1.54, 0.06), '#ffd84d'), 0, 0.3, 0)) // stripe
    for (const [x, c] of [[-0.6, '#ff8fb1'], [0, '#9be58b'], [0.6, '#ffb84d']] as const) {
      g.add(at(part(sphere(0.17, 14), c), x, 0.75, 0.75))
    }
    // Dark inside, visible once the lid lifts.
    const hole = at(flat(2, 1.25, '#4a3a7a'), 0, 1.111, 0)
    hole.rotation.x = -Math.PI / 2
    g.add(hole)
    const pivot = at(new Group(), 0, 1.1, -0.77)
    const lid = at(part(box(2.38, 0.28, 1.56, 0.12), '#a98bff'), 0, 0.12, 0.78)
    pivot.add(lid, at(part(sphere(0.12, 12), '#ffd84d'), 0, 0.12, 1.58))
    g.add(pivot)
    return { doors: [{ pivot, axis: 'x', open: -1.9 }], mouth: new Vector3(0, 1.1, 0.1), hit: [2.8, 2.2, 2.1] }
  })
}

export function makeWardrobe() {
  return furniture('wardrobe', p.wardrobe, (g) => {
    g.add(at(part(box(2.2, 3.2, 1.35, 0.18), '#c7a3ff'), 0, 1.6, 0))
    g.add(at(part(box(2.35, 0.2, 1.45, 0.08), '#a07ae8'), 0, 3.25, 0))
    g.add(at(flat(1.95, 2.85, '#5e4a8a'), 0, 1.62, 0.68))
    const rod = at(part(new CapsuleGeometry(0.04, 1.7, 4, 8), '#d9d9e6', { line: false }), 0, 2.75, 0.7)
    rod.rotation.z = Math.PI / 2
    g.add(rod)
    for (const [x, c] of [[-0.55, '#ff9ab0'], [0.5, '#8fe0c0']] as const) {
      const shirt = at(part(box(0.55, 0.9, 0.06, 0.05), c, { line: false }), x, 2.2, 0.71)
      g.add(shirt)
    }
    const a = door(g, -0.98, 1.62, 0.68, 0.96, 2.85, '#dcc4ff', '#ffd84d')
    const b = door(g, 0.98, 1.62, 0.68, 0.96, 2.85, '#dcc4ff', '#ffd84d')
    return { doors: [a, b], mouth: new Vector3(0, 1.6, 0.8), hit: [2.7, 4, 2] }
  })
}

export function openFurniture(f: Furniture, tw: Tweens, open: boolean) {
  f.isOpen = open
  for (const d of f.doors) {
    const rot = d.pivot.rotation
    const from = d.axis === 'x' ? rot.x : rot.y
    const to = open ? d.open : 0
    tw.add(open ? 0.55 : 0.4, (k) => {
      const v = from + (to - from) * (open ? ease.outBack(k) : ease.inOut(k))
      if (d.axis === 'x') rot.x = v
      else rot.y = v
    })
  }
}

// ====================================================================
// Hidden objects
// ====================================================================

export type ItemId =
  | 'milk' | 'apple' | 'banana'
  | 'cup' | 'spoon' | 'pot'
  | 'ball' | 'car' | 'duck' | 'drum'
  | 'shoe' | 'hat' | 'umbrella' | 'sock'

/** What an action can move: the item's root (position), the model inside it, and its spring. */
export type ActCtx = { root: Group; model: Group; jelly: Jelly; tw: Tweens; fx: Particles }

export type ItemDef = {
  id: ItemId
  home: BoxId
  name: Phrase
  does: Phrase
  build: () => Group
  /** Plays the "what it does" animation and sounds; returns how long it takes (s). */
  act: (c: ActCtx) => number
}

const group = (...kids: Object3D[]) => {
  const g = new Group()
  g.add(...kids)
  return g
}

/** Every descendant with this name (wheels, drumsticks). */
function named(root: Object3D, name: string) {
  const out: Object3D[] = []
  root.traverse((o) => o.name === name && out.push(o))
  return out
}

/** Repeat `fn` n times, `gap` seconds apart (first one now). */
function times(tw: Tweens, n: number, gap: number, fn: (i: number) => void) {
  for (let i = 0; i < n; i++) i === 0 ? fn(0) : tw.wait(gap * i, () => fn(i))
}

/** Bite animation shared by the fruit. */
function eat(c: ActCtx, crumb: string) {
  times(c.tw, 3, 0.45, () => {
    sfx.chomp()
    c.jelly.kick(-0.35)
    c.fx.emit(worldOf(c.model, 0.6, 0.3, 0.4), crumb, { n: 7, speed: 2.5, up: 2.5, size: 0.07 })
  })
  c.tw.wait(1.4, () => sfx.munch())
  return 2.2
}

function stripes(geo: SphereGeometry, cols: string[]) {
  return paint(geo, (x, _y, z) => cols[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * cols.length * 2) % cols.length])
}

export const ITEMS: ItemDef[] = [
  // ---------- fridge ----------
  {
    id: 'milk', home: 'fridge', name: p.milk, does: p.milkDo,
    build: () => {
      const g = group(
        part(lathe([[0, 0], [0.5, 0], [0.56, 0.08], [0.56, 1.05], [0.32, 1.45], [0.27, 1.6], [0, 1.6]]), '#ffffff'),
        at(part(new CylinderGeometry(0.57, 0.57, 0.5, 28), '#8fd0ff', { line: false }), 0, 0.55, 0),
        at(part(new CylinderGeometry(0.3, 0.3, 0.22, 20), '#3a8cff'), 0, 1.68, 0),
      )
      g.position.y = -0.85
      return g
    },
    act: (c) => {
      const r = c.model.rotation
      c.tw.add(0.45, (k) => (r.z = -1.15 * ease.out(k)))
      c.tw.wait(0.45, () => times(c.tw, 8, 0.15, (i) => {
        c.fx.emit(worldOf(c.model.children[0], 0, 1.7, 0), '#ffffff', { n: 2, speed: 0.6, up: 0.3, g: -12, life: 0.9, size: 0.1 })
        if (i % 3 === 0) sfx.bubble(1.6)
      }))
      c.tw.wait(1.8, () => c.tw.add(0.4, (k) => (r.z = -1.15 * (1 - ease.inOut(k)))))
      return 2.4
    },
  },
  {
    id: 'apple', home: 'fridge', name: p.apple, does: p.appleDo,
    build: () => {
      const body = part(sphere(0.8), '#ff5a5f')
      body.scale.set(1, 0.9, 1)
      const leaf = at(part(sphere(0.25, 12), '#6fd36f'), 0.25, 0.85, 0)
      leaf.scale.set(1, 0.35, 0.6)
      leaf.rotation.z = -0.5
      return group(body, at(part(new CylinderGeometry(0.05, 0.06, 0.35, 8), '#8a5432'), 0, 0.8, 0), leaf)
    },
    act: (c) => eat(c, '#fff4d6'),
  },
  {
    id: 'banana', home: 'fridge', name: p.banana, does: p.bananaDo,
    build: () => {
      const curve = new CatmullRomCurve3([new Vector3(-1, 0.55, 0), new Vector3(-0.5, -0.1, 0), new Vector3(0.5, -0.1, 0), new Vector3(1, 0.55, 0)])
      const g = group(
        part(new TubeGeometry(curve, 32, 0.26, 14), '#ffe14d'),
        at(part(sphere(0.12, 10), '#7a5a2a'), -1, 0.58, 0),
        at(part(new CylinderGeometry(0.07, 0.1, 0.25, 8), '#8fa83a'), 1.02, 0.66, 0),
      )
      return g
    },
    act: (c) => {
      c.tw.add(0.6, (k) => (c.model.rotation.z = Math.sin(k * Math.PI * 2) * 0.3))
      return eat(c, '#fff8c2')
    },
  },

  // ---------- cupboard ----------
  {
    id: 'cup', home: 'cupboard', name: p.cup, does: p.cupDo,
    build: () => {
      const handle = at(part(new TorusGeometry(0.3, 0.08, 10, 20, Math.PI), '#ff9a3c'), 0.58, 0.6, 0)
      handle.rotation.z = -Math.PI / 2
      const g = group(
        part(lathe([[0, 0], [0.48, 0], [0.6, 1.15], [0.52, 1.15], [0.42, 0.12], [0, 0.12]]), '#ff9a3c'),
        at(part(new CircleGeometry(0.5, 24), '#9ee0ff', { line: false }), 0, 0.95, 0),
        handle,
      )
      g.children[1].rotation.x = -Math.PI / 2
      g.position.y = -0.6
      return g
    },
    act: (c) => {
      const r = c.model.rotation
      c.tw.add(0.5, (k) => (r.x = 0.8 * ease.out(k)))
      times(c.tw, 3, 0.35, (i) => c.tw.wait(0.5, () => { sfx.bubble(0.8 + i * 0.3); c.jelly.kick(0.15) }))
      c.tw.wait(1.6, () => c.tw.add(0.4, (k) => (r.x = 0.8 * (1 - ease.inOut(k)))))
      return 2.1
    },
  },
  {
    id: 'spoon', home: 'cupboard', name: p.spoon, does: p.spoonDo,
    build: () => {
      const bowl = at(part(sphere(0.38), '#d8dfee'), 0, 0.85, 0)
      bowl.scale.set(1, 1.35, 0.35)
      const g = group(bowl, at(part(new CapsuleGeometry(0.09, 1.5, 4, 10), '#d8dfee'), 0, -0.3, 0))
      g.rotation.z = 0.6
      g.scale.setScalar(0.8)
      return g
    },
    act: (c) => {
      const m = c.model
      c.tw.add(1.8, (k) => {
        const a = k * Math.PI * 4
        m.position.set(Math.cos(a) * 0.35, Math.abs(Math.sin(a)) * 0.1, Math.sin(a) * 0.35)
        m.rotation.y = a
      }, () => m.position.set(0, 0, 0))
      times(c.tw, 4, 0.45, () => sfx.click())
      c.tw.wait(1.5, () => c.fx.sparkle(worldOf(c.root), 10))
      return 2
    },
  },
  {
    id: 'pot', home: 'cupboard', name: p.pot, does: p.potDo,
    build: () => {
      const lid = new Group()
      const dome = part(sphere(0.82), '#ff7b7b')
      dome.scale.set(1, 0.3, 1)
      lid.add(dome, at(part(sphere(0.15, 12), '#4a3550'), 0, 0.27, 0))
      lid.position.y = 0.45
      lid.name = 'lid'
      const g = new Group()
      g.add(
        at(part(lathe([[0, 0], [0.75, 0], [0.82, 0.1], [0.82, 0.9], [0.75, 0.9], [0, 0.9]]), '#e85a5a'), 0, -0.45, 0),
        at(part(new TorusGeometry(0.16, 0.06, 8, 14), '#4a3550'), -0.92, 0.2, 0),
        at(part(new TorusGeometry(0.16, 0.06, 8, 14), '#4a3550'), 0.92, 0.2, 0),
        lid,
      )
      return g
    },
    act: (c) => {
      const lid = c.model.getObjectByName('lid')!
      times(c.tw, 5, 0.38, (i) => {
        c.tw.add(0.3, (k) => (lid.position.y = 0.45 + Math.sin(k * Math.PI) * 0.35))
        c.tw.add(0.3, (k) => (lid.rotation.z = Math.sin(k * Math.PI) * (i % 2 ? 0.2 : -0.2)))
        sfx.bubble(1.2 + (i % 3) * 0.3)
        c.fx.emit(worldOf(c.model, 0, 0.7, 0), '#ffffff', { n: 4, speed: 0.6, up: 1.6, g: 1.5, life: 1, size: 0.16 })
      })
      return 2.2
    },
  },

  // ---------- toy box ----------
  {
    id: 'ball', home: 'toybox', name: p.ball, does: p.ballDo,
    build: () => group(part(stripes(sphere(0.8, 32), ['#ff5a5f', '#ffd84d', '#4aa8ff']), 'vc')),
    act: (c) => {
      const base = c.root.position.y
      const heights = [1.6, 1.0, 0.5]
      let t0 = 0
      heights.forEach((h, i) => {
        const dur = 0.35 + h * 0.2
        c.tw.wait(t0, () => {
          sfx.boing()
          c.jelly.kick(-0.5)
          c.tw.add(dur, (k) => (c.root.position.y = base + Math.sin(k * Math.PI) * h))
          c.tw.add(dur, (k) => (c.model.rotation.z = -(i + k) * 2))
        })
        t0 += dur
      })
      c.tw.wait(t0, () => { c.jelly.kick(-0.3); c.root.position.y = base })
      return t0 + 0.3
    },
  },
  {
    id: 'car', home: 'toybox', name: p.car, does: p.carDo,
    build: () => {
      const g = group(
        at(part(box(1.8, 0.55, 1, 0.2), '#ff4d6d'), 0, 0, 0),
        at(part(box(1, 0.5, 0.9, 0.18), '#9ee0ff'), -0.1, 0.45, 0),
        at(part(sphere(0.1, 10), '#fff27a'), 0.92, 0.05, 0.3),
        at(part(sphere(0.1, 10), '#fff27a'), 0.92, 0.05, -0.3),
      )
      for (const [x, z] of [[-0.55, 0.5], [0.55, 0.5], [-0.55, -0.5], [0.55, -0.5]]) {
        const w = at(part(new CylinderGeometry(0.28, 0.28, 0.2, 16), '#3a3050'), x, -0.3, z)
        w.rotation.x = Math.PI / 2
        w.name = 'wheel'
        g.add(w)
      }
      return g
    },
    act: (c) => {
      const m = c.model
      const wheels = named(m, 'wheel')
      sfx.rumble()
      c.tw.wait(0.3, () => sfx.slideUp())
      c.tw.add(2.2, (k) => {
        const a = ease.inOut(k) * Math.PI * 2
        m.position.set(Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1 - 1.1)
        m.rotation.y = a
        wheels.forEach((w) => (w.rotation.y = a * 6))
      }, () => { m.position.set(0, 0, 0); m.rotation.y = 0 })
      c.tw.wait(2.1, () => sfx.squeak())
      return 2.5
    },
  },
  {
    id: 'duck', home: 'toybox', name: p.duck, does: p.duckDo,
    build: () => {
      const body = part(sphere(0.8), '#ffd84d')
      body.scale.set(1.15, 0.8, 0.9)
      const beak = at(part(sphere(0.2, 12), '#ff9a3c'), 0.95, 0.68, 0)
      beak.scale.set(1.5, 0.5, 1)
      const tail = at(part(new ConeGeometry(0.22, 0.45, 10), '#ffd84d'), -0.95, 0.3, 0)
      tail.rotation.z = 0.9
      return group(
        body,
        at(part(sphere(0.48), '#ffd84d'), 0.52, 0.72, 0),
        beak,
        at(part(sphere(0.07, 8), '#2a2030', { line: false }), 0.75, 0.86, 0.3),
        at(part(sphere(0.07, 8), '#2a2030', { line: false }), 0.75, 0.86, -0.3),
        tail,
      )
    },
    act: (c) => {
      const m = c.model
      sfx.duck()
      c.tw.wait(0.8, () => sfx.duck())
      c.tw.add(1.8, (k) => {
        m.rotation.z = Math.sin(k * Math.PI * 6) * 0.2
        m.position.y = Math.abs(Math.sin(k * Math.PI * 6)) * 0.2
      }, () => { m.rotation.z = 0; m.position.y = 0 })
      times(c.tw, 2, 0.8, () => c.jelly.kick(0.3))
      return 2
    },
  },
  {
    id: 'drum', home: 'toybox', name: p.drum, does: p.drumDo,
    build: () => {
      const g = group(
        at(part(new CylinderGeometry(0.85, 0.85, 0.9, 28), '#ff6b8a'), 0, -0.2, 0),
        at(part(new CylinderGeometry(0.88, 0.88, 0.12, 28), '#fff1d6'), 0, 0.3, 0),
        at(part(new CylinderGeometry(0.88, 0.88, 0.12, 28), '#ffd84d'), 0, -0.65, 0),
      )
      for (const s of [-1, 1]) {
        const stick = new Group()
        stick.name = 'stick'
        stick.add(at(part(new CapsuleGeometry(0.05, 1, 4, 8), '#c98a55'), 0, 0.5, 0), at(part(sphere(0.12, 10), '#ff9a3c'), 0, 1.05, 0))
        stick.position.set(s * 0.35, 0.4, 0.3)
        stick.rotation.set(-0.6, 0, s * 0.5)
        stick.userData.side = s
        g.add(stick)
      }
      return g
    },
    act: (c) => {
      const sticks = named(c.model, 'stick')
      times(c.tw, 4, 0.42, (i) => {
        const st = sticks[i % 2]
        c.tw.add(0.3, (k) => (st.rotation.x = -0.6 - Math.sin(k * Math.PI) * 0.8))
        c.tw.wait(0.15, () => { sfx.drum(); c.jelly.kick(-0.35); c.fx.sparkle(worldOf(c.model, 0, 0.4, 0), 5) })
      })
      return 2
    },
  },

  // ---------- wardrobe ----------
  {
    id: 'shoe', home: 'wardrobe', name: p.shoe, does: p.shoeDo,
    build: () => {
      const upper = at(part(sphere(0.55), '#4aa8ff'), -0.25, 0.1, 0)
      upper.scale.set(1.3, 0.9, 0.85)
      const toe = at(part(sphere(0.4), '#4aa8ff'), 0.45, -0.1, 0)
      toe.scale.set(1.2, 0.7, 1.1)
      return group(
        at(part(box(1.9, 0.22, 0.85, 0.1), '#ffffff'), 0.05, -0.4, 0),
        upper,
        toe,
        at(part(box(0.5, 0.06, 0.55, 0.03), '#ffffff', { line: false }), 0.05, 0.25, 0),
      )
    },
    act: (c) => {
      const m = c.model
      times(c.tw, 4, 0.42, (i) => {
        c.tw.add(0.4, (k) => {
          m.rotation.z = Math.sin(k * Math.PI) * 0.4 * (i % 2 ? 1 : -1)
          m.position.y = Math.sin(k * Math.PI) * 0.4
        })
        c.tw.wait(0.38, () => { sfx.click(); c.jelly.kick(-0.25) })
      })
      return 1.9
    },
  },
  {
    id: 'hat', home: 'wardrobe', name: p.hat, does: p.hatDo,
    build: () => group(
      at(part(new CylinderGeometry(1.1, 1.1, 0.08, 32), '#ffd84d'), 0, -0.3, 0),
      at(part(lathe([[0, 0], [0.62, 0], [0.55, 0.6], [0.4, 0.75], [0, 0.78]]), '#ffd84d'), 0, -0.28, 0),
      at(part(new CylinderGeometry(0.63, 0.63, 0.16, 28), '#ff6b8a', { line: false }), 0, -0.15, 0),
      at(part(sphere(0.14, 12), '#ff9ad5'), 0.6, -0.08, 0.15),
    ),
    act: (c) => {
      const m = c.model
      sfx.slideUp()
      c.tw.add(0.7, (k) => { m.position.y = ease.out(k) * 1.2; m.rotation.y = k * Math.PI * 4 })
      c.tw.wait(0.7, () => {
        c.fx.sparkle(worldOf(m), 16)
        sfx.sparkle()
        c.tw.add(0.6, (k) => (m.position.y = 1.2 * (1 - ease.inOut(k))), () => { sfx.pop(); c.jelly.kick(-0.4) })
      })
      return 1.8
    },
  },
  {
    id: 'umbrella', home: 'wardrobe', name: p.umbrella, does: p.umbrellaDo,
    build: () => {
      const canopy = new Group()
      canopy.name = 'canopy'
      const cols = ['#ff5a5f', '#ffffff', '#4aa8ff', '#ffffff']
      const dome = part(paint(new SphereGeometry(1.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), (x, _y, z) => cols[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 4]), 'vc')
      dome.scale.y = 0.6
      canopy.add(dome, at(part(sphere(0.08, 8), '#4a3550'), 0, 0.72, 0))
      canopy.position.y = 0.45
      canopy.scale.set(0.22, 1.5, 0.22) // folded until it opens
      const hook = at(part(new TorusGeometry(0.2, 0.06, 8, 14, Math.PI), '#8a5432'), 0.2, -0.95, 0)
      hook.rotation.z = Math.PI
      return group(at(part(new CapsuleGeometry(0.06, 1.5, 4, 8), '#8a5432'), 0, -0.1, 0), hook, canopy)
    },
    act: (c) => {
      const canopy = c.model.getObjectByName('canopy')!
      c.tw.add(0.45, (k) => {
        const e = ease.outBack(k)
        canopy.scale.set(0.22 + 0.78 * e, 1.5 - 0.5 * e, 0.22 + 0.78 * e)
      }, () => c.jelly.kick(0.4))
      sfx.whoosh()
      c.tw.wait(0.4, () => times(c.tw, 12, 0.13, () => {
        c.fx.emit(worldOf(c.model, 0, 2.4, 0), '#7ec8ff', { n: 2, speed: 0.4, up: 0, g: -14, life: 0.55, size: 0.08, spread: new Vector3(2.4, 0.2, 2.4) })
        sfx.bubble(0.5 + Math.random())
      }))
      c.tw.wait(2.3, () => c.tw.add(0.4, (k) => {
        const e = 1 - ease.inOut(k)
        canopy.scale.set(0.22 + 0.78 * e, 1.5 - 0.5 * e, 0.22 + 0.78 * e)
      }))
      return 2.8
    },
  },
  {
    id: 'sock', home: 'wardrobe', name: p.sock, does: p.sockDo,
    build: () => {
      const leg = at(part(new CapsuleGeometry(0.38, 0.9, 6, 16), '#7ddc8a'), -0.3, 0.25, 0)
      const foot = at(part(new CapsuleGeometry(0.36, 0.6, 6, 16), '#7ddc8a'), 0.2, -0.45, 0)
      foot.rotation.z = Math.PI / 2
      const g = group(leg, foot)
      for (const y of [0.6, 0.85]) {
        const band = at(part(new TorusGeometry(0.39, 0.05, 6, 20), '#ffffff', { line: false }), -0.3, y, 0)
        band.rotation.x = Math.PI / 2
        g.add(band)
      }
      g.add(at(part(sphere(0.2, 12), '#ff9ad5'), 0.62, -0.45, 0))
      return g
    },
    act: (c) => {
      const m = c.model
      sfx.giggle()
      c.tw.wait(1, () => sfx.giggle())
      c.tw.add(1.8, (k) => {
        m.rotation.z = Math.sin(k * Math.PI * 8) * 0.35
        m.rotation.y = Math.sin(k * Math.PI * 4) * 0.4
      }, () => m.rotation.set(0, 0, 0))
      times(c.tw, 4, 0.45, () => c.jelly.kick(0.25))
      return 2
    },
  },
]

export const ITEM = Object.fromEntries(ITEMS.map((d) => [d.id, d])) as Record<ItemId, ItemDef>

// ====================================================================
// Room
// ====================================================================

/** Basket that collects what he's found. */
export function makeBasket() {
  const g = new Group()
  g.add(part(lathe([[0, 0], [1.05, 0], [1.35, 0.85], [1.25, 0.85], [0.98, 0.1], [0, 0.1]], 32), '#d9a066'))
  for (const y of [0.3, 0.6]) {
    const band = at(part(new TorusGeometry(1.1 + y * 0.33, 0.05, 6, 32), '#b8804a', { line: false }), 0, y, 0)
    band.rotation.x = Math.PI / 2
    g.add(band)
  }
  const handle = at(part(new TorusGeometry(1.2, 0.08, 8, 28, Math.PI), '#b8804a'), 0, 0.85, 0)
  g.add(handle)
  return g
}

/** Wall clock with hands that can spin. */
export function makeClock() {
  const g = new Group()
  const face = part(new CylinderGeometry(0.75, 0.75, 0.16, 32), '#ffffff')
  face.rotation.x = Math.PI / 2
  const rim = part(new TorusGeometry(0.75, 0.1, 10, 32), '#ff9a3c')
  g.add(face, rim)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    g.add(at(part(sphere(i % 3 ? 0.04 : 0.07, 8), '#4a3550', { line: false }), Math.sin(a) * 0.58, Math.cos(a) * 0.58, 0.1))
  }
  const hand = (len: number, w: number, name: string) => {
    const h = new Group()
    h.name = name
    h.add(at(part(box(w, len, 0.04, 0.02), '#4a3550', { line: false }), 0, len / 2 - 0.05, 0))
    h.position.z = 0.12
    g.add(h)
    return h
  }
  hand(0.35, 0.08, 'hour').rotation.z = -1
  hand(0.52, 0.06, 'minute')
  g.add(at(part(sphere(0.07, 8), '#ff6b8a', { line: false }), 0, 0, 0.15))
  return g
}

/** Little window with a smiling sun, just for cheer. */
export function makeWindow() {
  const g = new Group()
  g.add(part(box(2.2, 1.7, 0.15, 0.1), '#ffffff'))
  g.add(at(flat(1.9, 1.4, '#aee3ff', 0.35), 0, 0, 0.08))
  g.add(at(part(sphere(0.3, 16), '#ffd84d', { glow: 0.4 }), 0.45, 0.3, 0.1))
  const v = at(part(box(0.08, 1.4, 0.06, 0.02), '#ffffff', { line: false }), 0, 0, 0.1)
  const h = at(part(box(1.9, 0.08, 0.06, 0.02), '#ffffff', { line: false }), 0, 0, 0.1)
  g.add(v, h)
  return g
}
