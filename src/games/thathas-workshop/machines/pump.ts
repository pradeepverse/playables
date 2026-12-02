/**
 * Hand pump (adi pump): push the long handle down, water climbs the pipe and
 * gushes into the brass pot. Five pumps fill it; tap the pot to water the
 * thirsty plant, which straightens up and blooms.
 * X-ray: the green pipe turns to glass, showing the piston and the rising water.
 */
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { sfx } from '../../../lib/sound'
import { blobShadow, ease, freshToon, Jelly, part, worldOf } from '../../../lib/three-kit'
import p from '../phrases.json'
import { clamp01, ghost, hitBall, hitBox, hopTo, lerp } from '../parts'
import type { Ctx, Machine } from '../types'

const STROKES = 5
const POT_PROFILE: [number, number][] = [
  [0, 0], [0.3, 0.02], [0.5, 0.15], [0.6, 0.4], [0.55, 0.65], [0.35, 0.85], [0.24, 0.95], [0.26, 1.05], [0.34, 1.12],
]
function potRadiusAt(y: number) {
  for (let i = 1; i < POT_PROFILE.length; i++) {
    const [r1, y1] = POT_PROFILE[i]
    const [r0, y0] = POT_PROFILE[i - 1]
    if (y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0 || 1))
  }
  return 0.3
}

function flower(color: string) {
  const g = new Group()
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const petal = part(new SphereGeometry(0.13, 10, 8), color, { line: false })
    petal.scale.set(1, 0.45, 1)
    petal.position.set(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14)
    g.add(petal)
  }
  const mid = part(new SphereGeometry(0.09, 10, 8), '#ffd23f')
  mid.position.y = 0.04
  g.add(mid)
  return g
}

export function makePump(ctx: Ctx): Machine {
  const { tw, fx } = ctx
  const root = new Group()

  // ---------- model ----------
  const slab = part(new BoxGeometry(4.6, 0.3, 2), '#cfc6b8')
  slab.position.set(0.9, 0.15, 0.1)
  root.add(slab, blobShadow(5.4, 2.8, 0.25))

  const iron = freshToon('#3f9466')
  const body = part(new CylinderGeometry(0.32, 0.4, 2.7, 24), iron)
  body.position.y = 1.65
  const head = part(new CylinderGeometry(0.44, 0.38, 0.55, 24), iron)
  head.position.y = 3.27
  const cap = part(new SphereGeometry(0.44, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), iron)
  cap.position.y = 3.54
  const spout = part(new CylinderGeometry(0.1, 0.14, 0.95, 16), iron)
  spout.rotation.z = -Math.PI / 2 - 0.25
  spout.position.set(0.75, 2.7, 0)
  const bracket = part(new BoxGeometry(0.3, 0.45, 0.34), '#2f7350')
  bracket.position.set(-0.32, 3.55, 0)
  root.add(body, head, cap, spout, bracket)
  const casings = [body, head, cap, spout]
  const spoutTip = new Vector3(1.2, 2.58, 0)

  // insides (x-ray only)
  const colGeo = new CylinderGeometry(0.25, 0.25, 1, 16)
  colGeo.translate(0, 0.5, 0)
  const column = new Mesh(colGeo, new MeshBasicMaterial({ color: '#4fb3f0' }))
  column.position.y = 0.3
  const piston = new Group()
  piston.add(part(new CylinderGeometry(0.27, 0.27, 0.12, 16), '#555a66'))
  const rod = part(new CylinderGeometry(0.04, 0.04, 2.2, 8), '#777c88')
  rod.position.y = 1.1
  piston.add(rod)
  root.add(column, piston)
  const insides = [column, piston]

  // the handle
  const lever = new Group()
  lever.position.set(-0.32, 3.62, 0)
  const bar = part(new CylinderGeometry(0.075, 0.075, 2.7, 10), '#2f7350')
  bar.rotation.z = Math.PI / 2
  bar.position.x = -1.35
  const grip = part(new CylinderGeometry(0.14, 0.14, 0.75, 14), '#f07b3f')
  grip.rotation.z = Math.PI / 2
  grip.position.x = -2.55
  lever.add(bar, grip)
  root.add(lever)
  const leverHit = hitBox(lever, 2.6, 1.3, 1.3, -1.75, 0, 0)
  const UP = -0.42
  const DOWN = 0.36
  const GRIP = -2.55
  const tipAt = (t: number) => {
    const a = lerp(UP, DOWN, t)
    return worldOf(root, lever.position.x + GRIP * Math.cos(a), lever.position.y + GRIP * Math.sin(a), 0)
  }

  // the brass pot
  const potSpot = new Vector3(1.25, 0.3, 0.05)
  const pot = new Group()
  pot.position.copy(potSpot)
  const potInner = new Group()
  pot.add(potInner)
  const brass = freshToon('#e0a83a')
  brass.side = DoubleSide
  potInner.add(part(new LatheGeometry(POT_PROFILE.map(([r, y]) => new Vector2(r, y)), 28), brass))
  const water = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: '#5cc2f2' }))
  water.rotation.x = -Math.PI / 2
  water.visible = false
  potInner.add(water)
  root.add(pot)
  const potJelly = new Jelly(potInner)
  const potHit = hitBall(pot, 0.9, 0, 0.6, 0)

  // the water stream from the spout
  const streamGeo = new CylinderGeometry(0.07, 0.09, 1, 8)
  streamGeo.translate(0, -0.5, 0)
  const stream = new Mesh(streamGeo, new MeshBasicMaterial({ color: '#7fd0f7', transparent: true, opacity: 0.85 }))
  stream.position.copy(spoutTip)
  stream.scale.y = 0.001
  stream.visible = false
  root.add(stream)

  // the thirsty plant
  const plant = new Group()
  plant.position.set(3.3, 0.3, 0.45)
  plant.add(part(new CylinderGeometry(0.42, 0.3, 0.6, 18), '#c8643c'))
  plant.children[0].position.y = 0.3
  const soil = part(new CylinderGeometry(0.38, 0.38, 0.05, 18), '#6b4429', { line: false })
  soil.position.y = 0.58
  plant.add(soil)
  const stems: Group[] = []
  const flowers: Group[] = []
  const colors = ['#ff6fa8', '#ff9f43', '#b07cff']
  for (let i = 0; i < 3; i++) {
    const s = new Group()
    s.position.set((i - 1) * 0.18, 0.6, (i % 2) * 0.1 - 0.05)
    s.rotation.y = (i - 1) * 1.2
    const stalk = part(new CylinderGeometry(0.035, 0.045, 1.1 + i * 0.15, 8), '#3f9a3a')
    stalk.position.y = (1.1 + i * 0.15) / 2
    s.add(stalk)
    for (const side of [-1, 1]) {
      const leaf = part(new SphereGeometry(0.16, 10, 8), '#55b84a')
      leaf.scale.set(1.6, 0.3, 0.7)
      leaf.position.set(side * 0.18, 0.35 + i * 0.05, 0)
      leaf.rotation.z = side * 0.4
      s.add(leaf)
    }
    const f = flower(colors[i])
    f.position.y = 1.1 + i * 0.15
    f.scale.setScalar(0.001)
    s.add(f)
    flowers.push(f)
    stems.push(s)
    plant.add(s)
  }
  root.add(plant, blobShadow(1.3, 1.3, 0.25))
  root.children[root.children.length - 1].position.set(3.3, 0.31, 0.45)

  // ---------- state ----------
  type Stage = 'pump' | 'full' | 'watering' | 'done'
  let stage: Stage = 'pump'
  let fill = 0
  let t = 0
  let armed = true
  let bloomed = Math.min(3, ctx.timesDone)
  flowers.forEach((f, i) => f.scale.setScalar(i < bloomed ? 1 : 0.001))

  const droop = (on: boolean, animate = true) => {
    stems.forEach((s, i) => {
      const to = on ? 0.55 + i * 0.1 : 0
      if (!animate) s.rotation.z = to
      else {
        const from = s.rotation.z
        tw.add(0.8, (k) => (s.rotation.z = lerp(from, to, ease.outBack(k))))
      }
    })
  }
  droop(true, false)

  const setT = (v: number) => {
    t = clamp01(v)
    lever.rotation.z = lerp(UP, DOWN, t)
    piston.position.y = 1.0 + t * 1.3
    column.scale.y = 0.3 + t * 2.2
  }
  setT(0)

  const setFill = (k: number) => {
    const y = 0.1 + k * 0.8
    water.visible = k > 0.01
    water.position.y = y
    water.scale.setScalar(potRadiusAt(y) * 0.96)
  }

  const gush = () => {
    sfx.splash()
    stream.visible = true
    const len = spoutTip.y - (potSpot.y + 1.0)
    tw.add(0.15, (k) => (stream.scale.y = Math.max(0.001, len * k)))
    tw.wait(0.45, () => tw.add(0.2, (k) => (stream.scale.y = Math.max(0.001, len * (1 - k))), () => (stream.visible = false)))
    tw.wait(0.12, () => fx.emit(worldOf(pot, 0, 1.1, 0), '#7fd0f7', { n: 8, speed: 1.4, up: 2, g: -9, life: 0.5, size: 0.06 }))
  }

  const stroke = () => {
    gush()
    if (stage !== 'pump') return
    fill++
    const from = fill - 1
    tw.add(0.5, (k) => setFill(lerp(from, fill, ease.out(k)) / STROKES))
    potJelly.kick(-0.25)
    if (fill === 1) void ctx.say(p.pumpMore)
    if (fill >= STROKES) {
      stage = 'full'
      tw.wait(0.6, () => {
        sfx.chime()
        fx.sparkle(worldOf(pot, 0, 1.2, 0))
        void ctx.say([p.pumpWhy, p.pumpFull])
      })
    }
  }

  const move = (v: number) => {
    setT(v)
    if (t < 0.35) armed = true
    if (armed && t > 0.78) {
      armed = false
      stroke()
    }
  }

  const springBack = () => {
    const from = t
    tw.add(0.35, (k) => move(lerp(from, 0, ease.out(k))))
  }

  const pourOnPlant = () => {
    if (stage !== 'full') return
    stage = 'watering'
    sfx.whoosh()
    hopTo(tw, pot, new Vector3(2.45, 1.5, 0.45), {
      dur: 0.7,
      height: 0.6,
      done: () => {
        tw.add(0.4, (k) => (pot.rotation.z = -1.0 * ease.out(k)))
        let n = 0
        tw.add(1.2, (k) => {
          setFill(1 - k)
          if (n++ % 2 === 0) fx.emit(worldOf(pot, 0.1, 1.15, 0), '#7fd0f7', { n: 2, speed: 0.6, up: 0.4, g: -8, life: 0.6, size: 0.07 })
        }, () => {
          sfx.splash()
          droop(false)
          tw.wait(0.5, () => {
            const f = flowers[Math.min(bloomed, 2)]
            if (bloomed < 3) {
              bloomed++
              tw.add(0.6, (k) => f.scale.setScalar(Math.max(0.001, ease.outBack(k))))
            }
            sfx.sparkle()
            fx.sparkle(worldOf(f))
            void ctx.say(p.pumpFlower)
            ctx.finish()
            tw.add(0.3, (k) => (pot.rotation.z = -1.0 * (1 - k)))
            tw.wait(0.4, () => hopTo(tw, pot, potSpot, { dur: 0.7, height: 0.6, done: () => (stage = 'done') }))
          })
        })
      },
    })
  }

  const reset = () => {
    stage = 'pump'
    fill = 0
    setFill(0)
    droop(true)
  }

  return {
    root,
    frame: { center: new Vector3(0.35, 2.5, 0.2), halfW: 3.9, halfH: 2.7, pitch: 0.24 },
    xrayLine: p.pumpXray,
    handles: [
      {
        kind: 'slide',
        hit: leverHit,
        a: () => tipAt(0),
        b: () => tipAt(1),
        t: () => t,
        start: () => {
          if (stage === 'done') reset()
          sfx.click()
        },
        move: (v) => move(v),
        end: springBack,
        tap: () => {
          if (stage === 'done') reset()
          tw.add(0.22, (k) => move(ease.out(k)), springBack)
        },
      },
      { kind: 'tap', hit: potHit, enabled: () => stage === 'full', tap: pourOnPlant },
    ],
    enter: () => {
      if (stage === 'done') reset()
      void ctx.say(stage === 'full' ? p.pumpFull : p.pumpIntro)
    },
    hint: () => (stage === 'full' ? p.pumpFull : fill === 0 ? p.pumpIntro : p.pumpMore),
    focus: () => (stage === 'full' ? pot : stage === 'pump' || stage === 'done' ? grip : null),
    update: (dt, time) => {
      potJelly.update(dt)
      if (water.visible) water.position.y += Math.sin(time * 5) * 0.0008
    },
    setXray: (on) => ghost(casings, insides, on),
  }
}
