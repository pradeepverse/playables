/**
 * Mixie (mixer grinder): drag (or tap) coconut, green chilli and roasted dal
 * into the clear jar, close the lid, turn the knob. The blades whirl and it
 * all becomes chutney; tap the jar to pour it on Paati's idli.
 * Gentle rules teach the order: lid first, or it would splash everywhere.
 * X-ray: the white base turns to glass and shows the motor driving the blades.
 */
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three'
import { sfx } from '../../../lib/sound'
import { blobShadow, ease, freshToon, part, toon, worldOf } from '../../../lib/three-kit'
import p from '../phrases.json'
import { ghost, hitBall, hitBox, hopTo, lerp } from '../parts'
import type { Ctx, Handle, Machine } from '../types'

const TOP = 2.02 // counter surface
const BASE_AT = new Vector3(-0.5, TOP, -1.75)
const JAR_AT = new Vector3(-0.5, TOP + 1.07, -1.75)
const JAR_H = 1.3

function coconut() {
  const g = new Group()
  const shell = part(new SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#7a4a2a')
  shell.position.y = 0.3
  const flesh = part(new CylinderGeometry(0.33, 0.33, 0.05, 20), '#fbf8f0')
  flesh.position.y = 0.3
  const inner = part(new CylinderGeometry(0.22, 0.22, 0.06, 18), '#eef0e6', { line: false })
  inner.position.y = 0.31
  g.add(shell, flesh, inner)
  return g
}

function chillies() {
  const g = new Group()
  for (const [x, a] of [[-0.09, 0.15], [0.1, -0.1]] as const) {
    const c = part(new CapsuleGeometry(0.065, 0.55, 4, 10), '#3aa335')
    c.rotation.set(Math.PI / 2, 0, a)
    c.position.set(x, 0.08, 0)
    const stem = part(new CylinderGeometry(0.025, 0.03, 0.14, 6), '#2f6b2a')
    stem.rotation.x = Math.PI / 2
    stem.position.set(x - a * 0.4, 0.08, -0.39)
    g.add(c, stem)
  }
  return g
}

function dal() {
  const g = new Group()
  const leaf = part(new CylinderGeometry(0.4, 0.4, 0.02, 20), '#4fae4a', { line: false })
  leaf.scale.z = 0.65
  g.add(leaf)
  const m = toon('#f2c45a')
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    const r = 0.06 + (i % 5) * 0.045
    const s = new Mesh(new SphereGeometry(0.065, 8, 6), m)
    s.position.set(Math.cos(a) * r, 0.06 + (i > 9 ? 0.08 : 0), Math.sin(a) * r * 0.7)
    g.add(s)
  }
  return g
}

export function makeMixie(ctx: Ctx): Machine {
  const { tw, fx } = ctx
  const root = new Group()

  // ---------- kitchen counter ----------
  const counter = part(new BoxGeometry(7, 1.9, 2.5), '#f1e3c8')
  counter.position.set(0, 0.95, -1.95)
  const slab = part(new BoxGeometry(7.2, 0.12, 2.6), '#34343c')
  slab.position.set(0, 1.96, -1.95)
  root.add(counter, slab)
  for (const x of [-2.4, 0, 2.4]) {
    const door = part(new BoxGeometry(2.1, 1.45, 0.05), '#e6cfa4')
    door.position.set(x, 0.95, -0.68)
    const knobby = part(new SphereGeometry(0.06, 8, 6), '#9a7a4a')
    knobby.position.set(x + 0.8, 1.2, -0.63)
    root.add(door, knobby)
  }

  // ---------- the mixie ----------
  const shell = freshToon('#f7f6f1')
  const base = new Group()
  base.position.copy(BASE_AT)
  const box = part(new BoxGeometry(1.2, 0.95, 1.05), shell)
  box.position.y = 0.475
  const collar = part(new CylinderGeometry(0.5, 0.56, 0.12, 24), shell)
  collar.position.y = 1.01
  base.add(box, collar)
  const knob = new Group()
  knob.position.set(0, 0.45, 0.55)
  const knobBody = part(new CylinderGeometry(0.24, 0.26, 0.14, 20), '#e2533f')
  knobBody.rotation.x = Math.PI / 2
  const knobMark = part(new BoxGeometry(0.06, 0.2, 0.03), '#ffffff', { line: false })
  knobMark.position.set(0, 0.11, 0.08)
  knob.add(knobBody, knobMark)
  base.add(knob)
  const motor = new Group()
  const mBody = part(new CylinderGeometry(0.3, 0.3, 0.5, 18), '#d9822b')
  mBody.position.y = 0.4
  const mShaft = part(new CylinderGeometry(0.04, 0.04, 0.85, 8), '#9aa0aa')
  mShaft.position.y = 0.95
  motor.add(mBody, mShaft)
  base.add(motor)
  root.add(base)
  const knobHit = hitBox(base, 1.0, 0.9, 0.6, 0, 0.45, 0.65)

  // ---------- the clear jar ----------
  const jar = new Group()
  jar.position.copy(JAR_AT)
  const glass = freshToon('#dff3ff')
  glass.transparent = true
  glass.opacity = 0.32
  glass.depthWrite = false
  glass.side = DoubleSide
  const pts = [[0.0, 0], [0.46, 0], [0.5, 0.3], [0.55, JAR_H]].map(([r, y]) => new Vector2(r, y))
  const jarMesh = new Mesh(new LatheGeometry(pts, 28), glass)
  jarMesh.renderOrder = 2
  const rim = part(new TorusGeometry(0.55, 0.03, 6, 28), '#a9c7d8', { line: false })
  rim.rotation.x = Math.PI / 2
  rim.position.y = JAR_H
  const handle = part(new BoxGeometry(0.12, 0.9, 0.12), '#a9c7d8')
  handle.position.set(0.68, 0.7, 0)
  const handleTop = part(new BoxGeometry(0.2, 0.1, 0.12), '#a9c7d8')
  handleTop.position.set(0.6, 1.12, 0)
  const handleBot = handleTop.clone()
  handleBot.position.y = 0.28
  jar.add(jarMesh, rim, handle, handleTop, handleBot)
  const blades = new Group()
  blades.position.y = 0.14
  for (let i = 0; i < 2; i++) {
    const b = part(new BoxGeometry(0.7, 0.03, 0.1), '#c4cad3')
    b.rotation.set(i ? 0.25 : -0.25, (i * Math.PI) / 2, 0)
    blades.add(b)
  }
  blades.add(part(new CylinderGeometry(0.06, 0.06, 0.12, 10), '#8d939c'))
  jar.add(blades)
  const paste = part(new SphereGeometry(0.44, 20, 12), '#e9f1d2')
  paste.position.y = 0.2
  paste.scale.setScalar(0.001)
  jar.add(paste)
  root.add(jar)
  const jarHit = hitBox(jar, 1.5, 1.6, 1.4, 0.1, 0.65, 0)

  // ---------- the lid ----------
  const LID_HOME = new Vector3(0.75, TOP, -1.0)
  const LID_ON = new Vector3(JAR_AT.x, JAR_AT.y + JAR_H, JAR_AT.z)
  const lid = new Group()
  lid.position.copy(LID_HOME)
  const lidDisc = part(new CylinderGeometry(0.6, 0.6, 0.12, 24), '#5f6d7a')
  lidDisc.position.y = 0.06
  const lidKnob = part(new SphereGeometry(0.13, 12, 8), '#3f4a55')
  lidKnob.position.y = 0.16
  lid.add(lidDisc, lidKnob)
  root.add(lid)
  const lidHit = hitBall(lid, 0.7, 0, 0.1, 0)

  // ---------- idli plate ----------
  const plate = new Group()
  plate.position.set(-2.4, TOP, -1.5)
  plate.add(part(new CylinderGeometry(0.75, 0.7, 0.06, 28), '#c9ced6'))
  plate.children[0].position.y = 0.03
  for (const [x, z] of [[-0.25, 0.12], [0.22, -0.15]]) {
    const idli = part(new SphereGeometry(0.27, 16, 10), '#fffdf6')
    idli.scale.set(1, 0.42, 1)
    idli.position.set(x, 0.1, z)
    plate.add(idli)
  }
  const dollop = part(new SphereGeometry(0.24, 14, 10), '#e9f1d2')
  dollop.position.set(0.3, 0.1, 0.35)
  dollop.scale.setScalar(0.001)
  plate.add(dollop)
  root.add(plate, blobShadow(1.7, 1.7, 0.2))
  root.children[root.children.length - 1].position.set(-2.4, TOP + 0.005, -1.5)

  // ---------- ingredients ----------
  type Ing = { obj: Group; home: Vector3; name: typeof p.coconut; inside: boolean; spot: Vector3; hit: Object3D }
  const ings: Ing[] = [
    { obj: coconut(), home: new Vector3(1.65, TOP - 0.1, -2.3), name: p.coconut, spot: new Vector3(-0.12, 0.08, 0.1) },
    { obj: chillies(), home: new Vector3(2.35, TOP + 0.02, -1.25), name: p.chilli, spot: new Vector3(0.14, 0.25, -0.05) },
    { obj: dal(), home: new Vector3(2.55, TOP + 0.01, -2.3), name: p.dal, spot: new Vector3(0.0, 0.2, 0.15) },
  ].map((i) => {
    i.obj.position.copy(i.home)
    root.add(i.obj)
    return { ...i, inside: false, hit: hitBall(i.obj, 0.65, 0, 0.25, 0) }
  })

  // ---------- state ----------
  type Stage = 'fill' | 'lid' | 'knob' | 'grind' | 'pour' | 'pouring' | 'done'
  let stage: Stage = 'fill'
  let bladeSpeed = 0
  let shake = 0
  let turned = 0

  const count = () => ings.filter((i) => i.inside).length

  const putIn = (ing: Ing) => {
    if (ing.inside || stage !== 'fill') return
    ing.inside = true
    sfx.pop()
    const mouth = root.worldToLocal(worldOf(jar, 0, JAR_H + 0.4, 0))
    hopTo(tw, ing.obj, mouth, {
      dur: 0.55,
      height: 0.9,
      done: () => {
        jar.attach(ing.obj)
        const from = ing.obj.position.clone()
        const s0 = ing.obj.scale.x
        tw.add(0.35, (k) => {
          ing.obj.position.lerpVectors(from, ing.spot, ease.out(k))
          ing.obj.scale.setScalar(lerp(s0, 0.6, k))
        }, () => {
          sfx.bubble(1.4)
          fx.emit(worldOf(jar, 0, 0.4, 0), '#ffffff', { n: 5, speed: 0.8, up: 1.5, g: -6, life: 0.4, size: 0.04 })
        })
        void ctx.say(ing.name)
        if (count() === 3) {
          stage = 'lid'
          tw.wait(1.4, () => void ctx.say(p.mixLid))
        }
      },
    })
  }

  const sendHome = (o: Object3D, home: Vector3) => {
    sfx.boing()
    hopTo(tw, o, home, { dur: 0.45, height: 0.4 })
  }

  const lidOn = () => {
    if (stage === 'fill') {
      sendHome(lid, LID_HOME)
      void ctx.say(p.mixFillFirst)
      return
    }
    if (stage !== 'lid') return
    stage = 'knob'
    sfx.pop()
    hopTo(tw, lid, LID_ON, {
      dur: 0.55,
      height: 0.8,
      done: () => {
        sfx.click()
        void ctx.say(p.mixKnob)
      },
    })
  }

  const wiggleKnob = () => {
    sfx.boing()
    tw.add(0.5, (k) => (knob.rotation.z = Math.sin(k * Math.PI * 4) * 0.25 * (1 - k)))
  }

  const grind = () => {
    if (stage === 'done') {
      reset()
      void ctx.say(p.mixIntro)
      return
    }
    if (stage === 'fill') return (wiggleKnob(), void ctx.say(p.mixFillFirst))
    if (stage === 'lid') return (wiggleKnob(), void ctx.say(p.mixLidFirst))
    if (stage !== 'knob') return
    stage = 'grind'
    sfx.click()
    tw.add(0.2, (k) => (knob.rotation.z = -1.0 * k))
    sfx.whoosh()
    const RUN = 3.2
    ;[0, 0.8, 1.6, 2.4].forEach((d) => tw.wait(d, () => sfx.rumble()))
    tw.add(RUN, (k) => {
      bladeSpeed = 40 * Math.min(1, k * 4, (1 - k) * 6)
      shake = Math.min(1, k * 5, (1 - k) * 5)
      for (const i of ings) {
        i.obj.scale.setScalar(0.6 * Math.max(0.001, 1 - k * 1.3))
        i.obj.rotation.y += 0.4
      }
      paste.scale.set(Math.max(0.001, k), Math.max(0.001, k * 0.55), Math.max(0.001, k))
      if (Math.random() < 0.25) fx.emit(worldOf(jar, 0, 0.5, 0), '#e9f1d2', { n: 1, speed: 1, up: 1, g: -5, life: 0.3, size: 0.04 })
    }, () => {
      bladeSpeed = 0
      shake = 0
      ings.forEach((i) => (i.obj.visible = false))
      tw.add(0.2, (k) => (knob.rotation.z = -1.0 * (1 - k)))
      sfx.chime()
      fx.sparkle(worldOf(jar, 0, 1.4, 0))
      stage = 'pour'
      void ctx.say([p.mixWhy, p.mixPour])
    })
  }

  const pour = () => {
    if (stage !== 'pour') return
    stage = 'pouring'
    sfx.whoosh()
    hopTo(tw, lid, LID_HOME, { dur: 0.5, height: 0.8 })
    const over = new Vector3(-1.75, TOP + 1.55, -1.5)
    tw.wait(0.4, () =>
      hopTo(tw, jar, over, {
        dur: 0.7,
        height: 0.4,
        done: () => {
          tw.add(0.4, (k) => (jar.rotation.z = 1.35 * ease.out(k)))
          tw.add(1.1, (k) => {
            paste.scale.setScalar(Math.max(0.001, 1 - k))
            paste.scale.y *= 0.55
            dollop.scale.set(Math.max(0.001, k * 1.3), Math.max(0.001, k * 0.55), Math.max(0.001, k * 1.3))
          }, () => {
            sfx.splash()
            fx.sparkle(worldOf(plate, 0, 0.4, 0))
            ctx.finish()
            void ctx.say(p.mixServe)
            tw.add(0.35, (k) => (jar.rotation.z = 1.35 * (1 - k)))
            tw.wait(0.45, () => hopTo(tw, jar, JAR_AT, { dur: 0.7, height: 0.4, done: () => (stage = 'done') }))
          })
        },
      }),
    )
  }

  const reset = () => {
    stage = 'fill'
    paste.scale.setScalar(0.001)
    dollop.scale.setScalar(0.001)
    lid.position.copy(LID_HOME)
    for (const i of ings) {
      root.attach(i.obj)
      i.inside = false
      i.obj.visible = true
      i.obj.rotation.set(0, 0, 0)
      i.obj.scale.setScalar(1)
      i.obj.position.copy(i.home)
    }
  }

  const ingHandles: Handle[] = ings.map((ing) => ({
    kind: 'drag',
    hit: ing.hit,
    obj: ing.obj,
    enabled: () => stage === 'fill' && !ing.inside,
    start: () => sfx.pop(),
    tap: () => putIn(ing),
    drop: (w) => {
      const mouth = worldOf(jar, 0, JAR_H, 0)
      if (Math.hypot(w.x - mouth.x, w.y - mouth.y) < 1.4) putIn(ing)
      else sendHome(ing.obj, ing.home)
    },
  }))

  return {
    root,
    frame: { center: new Vector3(0, 3.05, -1.6), halfW: 3.5, halfH: 1.95, pitch: 0.38 },
    xrayLine: p.mixXray,
    handles: [
      ...ingHandles,
      {
        kind: 'drag',
        hit: lidHit,
        obj: lid,
        enabled: () => stage === 'fill' || stage === 'lid',
        tap: lidOn,
        drop: (w) => {
          const mouth = worldOf(jar, 0, JAR_H, 0)
          if (stage === 'lid' && Math.hypot(w.x - mouth.x, w.y - mouth.y) < 1.5) lidOn()
          else if (stage === 'fill') lidOn()
          else sendHome(lid, LID_HOME)
        },
      },
      {
        kind: 'turn',
        hit: knobHit,
        pivot: () => worldOf(knob),
        start: () => (turned = 0),
        move: (da) => {
          turned += Math.abs(da)
          if (turned > 0.5) {
            turned = -99
            grind()
          }
        },
        // any real swipe on the knob counts: little fingers rarely turn neatly
        end: () => {
          if (turned !== -99) grind()
        },
        tap: grind,
      },
      { kind: 'tap', hit: jarHit, enabled: () => stage === 'pour', tap: pour },
    ],
    enter: () => {
      if (stage === 'done') reset()
      void ctx.say(stage === 'fill' ? p.mixIntro : stage === 'lid' ? p.mixLid : stage === 'knob' ? p.mixKnob : p.mixPour)
    },
    hint: () =>
      stage === 'fill' ? p.mixIntro : stage === 'lid' ? p.mixLid : stage === 'knob' ? p.mixKnob : stage === 'pour' ? p.mixPour : p.mixIntro,
    focus: () =>
      stage === 'fill' ? (ings.find((i) => !i.inside)?.obj ?? null) : stage === 'lid' ? lid : stage === 'knob' ? knob : stage === 'pour' ? jar : null,
    update: (dt, time) => {
      blades.rotation.y += bladeSpeed * dt
      motor.rotation.y = blades.rotation.y
      paste.rotation.y += bladeSpeed * dt * 0.2
      const j = shake * 0.025
      base.position.set(BASE_AT.x + Math.sin(time * 61) * j, BASE_AT.y, BASE_AT.z + Math.cos(time * 53) * j)
      if (stage === 'grind' || stage === 'knob') jar.position.set(JAR_AT.x + Math.sin(time * 61) * j, JAR_AT.y, JAR_AT.z + Math.cos(time * 53) * j)
      if (stage === 'grind') lid.position.set(LID_ON.x + Math.sin(time * 61) * j, LID_ON.y, LID_ON.z + Math.cos(time * 53) * j)
    },
    setXray: (on) => ghost([box, collar], [motor], on, 0.22),
  }
}
