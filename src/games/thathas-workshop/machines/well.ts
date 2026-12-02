/**
 * Well with a pulley: pull the rope down (hand over hand) and the bucket rises
 * out of the deep, dark well while the wheel turns. Tap the full bucket to pour
 * it into the trough; the thirsty cow ambles over, drinks and moos.
 * X-ray: the ground opens up like a cut-away, showing how deep the well goes
 * and the water hiding under the ground.
 */
import {
  BackSide,
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { sfx } from '../../../lib/sound'
import { blobShadow, ease, freshToon, part, toon, worldOf } from '../../../lib/three-kit'
import p from '../phrases.json'
import { clamp01, ghost, hitBox, hopTo, lerp } from '../parts'
import type { Ctx, Machine } from '../types'

const W = new Vector3(-0.6, 0, -0.3) // well centre
const R = 1.18 // inner radius
const RIM = 1.15
const DEEP = -3.7 // water surface
const PULLEY = new Vector3(W.x, 3.3, W.z)
const BUCKET_Z = W.z - 0.32
const GRIP_A = new Vector3(W.x + 0.45, 2.15, 1.95)
const GRIP_B = new Vector3(W.x + 0.45, 0.65, 2.45)
const LOW = DEEP - 0.05
const HIGH = 1.75
const UP = new Vector3(0, 1, 0)

function stretch(m: Object3D, a: Vector3, b: Vector3) {
  const d = b.clone().sub(a)
  m.position.copy(a)
  m.scale.set(1, Math.max(0.001, d.length()), 1)
  m.quaternion.setFromUnitVectors(UP, d.normalize())
}

function makeCow() {
  const cow = new Group()
  const white = '#f6f2ea'
  const body = part(new SphereGeometry(0.7, 20, 14), white)
  body.scale.set(1.3, 0.72, 0.62)
  body.position.y = 1.25
  const patch = part(new SphereGeometry(0.3, 12, 8), '#d9cfc0', { line: false })
  patch.scale.set(1.2, 0.8, 0.3)
  patch.position.set(0.3, 1.35, 0.4)
  const hump = part(new SphereGeometry(0.3, 14, 10), white)
  hump.position.set(-0.5, 1.72, 0)
  cow.add(body, patch, hump)
  const legs: Mesh[] = []
  for (const [x, z] of [[-0.55, -0.22], [-0.55, 0.22], [0.55, -0.22], [0.55, 0.22]]) {
    const leg = part(new CylinderGeometry(0.09, 0.08, 0.95, 8), white)
    leg.geometry.translate(0, -0.475, 0)
    leg.position.set(x, 1.0, z)
    const hoof = part(new CylinderGeometry(0.09, 0.1, 0.1, 8), '#5a4a42')
    hoof.position.y = -0.92
    leg.add(hoof)
    legs.push(leg)
    cow.add(leg)
  }
  const tail = part(new CylinderGeometry(0.025, 0.025, 0.8, 6), white)
  tail.position.set(0.92, 1.0, 0)
  tail.rotation.z = -0.2
  const tuft = part(new SphereGeometry(0.08, 8, 6), '#5a4a42')
  tuft.position.y = -0.42
  tail.add(tuft)
  cow.add(tail)

  const head = new Group()
  head.position.set(-0.95, 1.5, 0)
  const skull = part(new SphereGeometry(0.33, 16, 12), white)
  skull.scale.set(1.25, 0.95, 0.9)
  skull.position.x = -0.2
  const snout = part(new SphereGeometry(0.2, 12, 10), '#f2b8b0')
  snout.scale.set(0.8, 0.8, 1.1)
  snout.position.set(-0.55, -0.1, 0)
  head.add(skull, snout)
  for (const s of [-1, 1]) {
    const eye = part(new SphereGeometry(0.055, 8, 6), '#2a2020', { line: false })
    eye.position.set(-0.4, 0.1, s * 0.2)
    const ear = part(new SphereGeometry(0.14, 10, 6), white)
    ear.scale.set(0.5, 0.35, 1.2)
    ear.position.set(-0.08, 0.15, s * 0.36)
    const horn = part(new ConeGeometry(0.06, 0.4, 8), '#4a7fd6')
    horn.position.set(-0.1, 0.34, s * 0.27)
    horn.rotation.set(s * 0.85, 0, -0.25)
    head.add(eye, ear, horn)
  }
  const bell = part(new SphereGeometry(0.09, 10, 8), '#f2c230')
  bell.position.set(0.12, -0.38, 0)
  head.add(bell)
  cow.add(head)
  cow.add(blobShadow(2.4, 1.3, 0.25))
  return { cow, head, legs, tail }
}

export function makeWell(ctx: Ctx): Machine {
  const { tw, fx } = ctx
  const root = new Group()

  // ---------- courtyard ground, with a hole for the well ----------
  const earth = '#cfae74'
  const yard = new Mesh(new RingGeometry(2.9, 40, 48), toon(earth))
  yard.rotation.x = -Math.PI / 2
  yard.position.set(W.x, -0.03, W.z)
  const nearMat = freshToon(earth)
  nearMat.side = DoubleSide
  const near = part(new RingGeometry(R, 3, 40), nearMat, { line: false })
  near.rotation.x = -Math.PI / 2
  near.position.set(W.x, -0.022, W.z)
  root.add(yard, near)
  for (const [x, z, s] of [[3.5, -1.8, 1], [-3.4, 1.6, 0.8], [5.5, 1.8, 1.2]]) {
    const grass = new Mesh(new CircleGeometry(0.7 * s, 14), toon('#8cc152'))
    grass.rotation.x = -Math.PI / 2
    grass.position.set(x, -0.02, z)
    root.add(grass)
  }

  // ---------- the well ----------
  const brickMat = freshToon('#b8573a')
  brickMat.side = DoubleSide
  const wall = part(new CylinderGeometry(1.42, 1.46, RIM + 0.05, 28, 1, true), brickMat)
  wall.position.set(W.x, RIM / 2 - 0.03, W.z)
  const rimTop = part(new RingGeometry(R, 1.45, 32), '#efe8dc', { line: false })
  rimTop.rotation.x = -Math.PI / 2
  rimTop.position.set(W.x, RIM + 0.01, W.z)
  const shaftMat = freshToon('#4a3428')
  shaftMat.side = DoubleSide
  const shaft = part(new CylinderGeometry(R, R, RIM - DEEP + 0.6, 28, 1, true), shaftMat, { line: false })
  shaft.position.set(W.x, (RIM + DEEP - 0.6) / 2, W.z)
  const pool = new Mesh(new CircleGeometry(R, 28), toon('#2a6a9a', 0.25))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(W.x, DEEP, W.z)
  root.add(wall, rimTop, shaft, pool)
  for (let i = 0; i < 4; i++) {
    const band = part(new TorusGeometry(1.44, 0.025, 4, 40), '#9a4630', { line: false })
    band.rotation.x = Math.PI / 2
    band.position.set(W.x, 0.25 + i * 0.25, W.z)
    root.add(band)
  }

  // x-ray: a cut-away pit with water under the ground
  const pit = new Mesh(new CylinderGeometry(3, 3, 4.6, 40, 1, true), new MeshBasicMaterial({ color: '#8a6a48', side: BackSide }))
  pit.position.set(W.x, -2.33, W.z)
  const table = new Mesh(new RingGeometry(R, 3, 40), new MeshBasicMaterial({ color: '#3d8fc4' }))
  table.rotation.x = -Math.PI / 2
  table.position.set(W.x, DEEP - 0.02, W.z)
  const layers = [-1.0, -2.0, -2.9].map((y, i) => {
    const l = new Mesh(new CylinderGeometry(2.99, 2.99, 0.08, 40, 1, true), new MeshBasicMaterial({ color: ['#a2805a', '#7a5a3c', '#6b6b6b'][i], side: BackSide }))
    l.position.set(W.x, y, W.z)
    return l
  })
  root.add(pit, table, ...layers)

  // ---------- posts, crossbar, pulley ----------
  for (const s of [-1, 1]) {
    const post = part(new BoxGeometry(0.22, 2.75, 0.22), '#8a5a34')
    post.position.set(W.x + s * 1.3, RIM + 1.37, W.z)
    root.add(post)
  }
  const bar = part(new CylinderGeometry(0.08, 0.08, 2.85, 10), '#7a4e2c')
  bar.rotation.z = Math.PI / 2
  bar.position.set(W.x, 3.72, W.z)
  const hanger = part(new BoxGeometry(0.1, 0.4, 0.1), '#5f5f66')
  hanger.position.set(W.x, 3.52, W.z)
  root.add(bar, hanger)
  const wheel = new Group()
  wheel.position.copy(PULLEY)
  const ring = part(new TorusGeometry(0.32, 0.07, 8, 24), '#6d7480')
  ring.rotation.y = Math.PI / 2
  wheel.add(ring)
  for (let i = 0; i < 4; i++) {
    const spoke = part(new BoxGeometry(0.04, 0.62, 0.04), '#6d7480', { line: false })
    spoke.rotation.x = (i * Math.PI) / 4
    wheel.add(spoke)
  }
  const hub = part(new CylinderGeometry(0.08, 0.08, 0.16, 10), '#f2c230')
  hub.rotation.z = Math.PI / 2
  wheel.add(hub)
  root.add(wheel)

  // ---------- bucket, ropes, grip ----------
  const bucket = new Group()
  const pail = freshToon('#9aa3ad')
  pail.side = DoubleSide
  const tub = part(new CylinderGeometry(0.34, 0.25, 0.5, 18, 1, true), pail)
  tub.position.y = 0.25
  const bottom = part(new CircleGeometry(0.25, 18), pail, { line: false })
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = 0.01
  const bail = part(new TorusGeometry(0.33, 0.02, 6, 20, Math.PI), '#5f5f66', { line: false })
  bail.position.y = 0.5
  const inWater = new Mesh(new CircleGeometry(0.31, 18), new MeshBasicMaterial({ color: '#5cc2f2' }))
  inWater.rotation.x = -Math.PI / 2
  inWater.position.y = 0.42
  bucket.add(tub, bottom, bail, inWater)
  root.add(bucket)
  const bucketHit = hitBox(bucket, 1.3, 1.3, 1.3, 0, 0.35, 0)

  const ropeGeo = new CylinderGeometry(0.03, 0.03, 1, 6)
  ropeGeo.translate(0, 0.5, 0)
  const ropeMat = toon('#d9b77a')
  const backRope = new Mesh(ropeGeo, ropeMat)
  const frontRope = new Mesh(ropeGeo, ropeMat)
  root.add(backRope, frontRope)
  const grip = new Group()
  const toggle = part(new CylinderGeometry(0.1, 0.1, 0.7, 10), '#f07b3f')
  toggle.rotation.z = Math.PI / 2
  grip.add(toggle)
  root.add(grip)
  const gripHit = hitBox(grip, 1.4, 1.2, 1.2)

  // ---------- trough and cow ----------
  const TROUGH = new Vector3(2.1, 0, 0.7)
  const trough = new Group()
  trough.position.copy(TROUGH)
  const stone = '#a9a39a'
  for (const [w, h, d, x, y, z] of [
    [1.7, 0.12, 1.0, 0, 0.06, 0],
    [1.7, 0.55, 0.12, 0, 0.32, 0.44],
    [1.7, 0.55, 0.12, 0, 0.32, -0.44],
    [0.12, 0.55, 1.0, 0.79, 0.32, 0],
    [0.12, 0.55, 1.0, -0.79, 0.32, 0],
  ]) {
    const b = part(new BoxGeometry(w, h, d), stone)
    b.position.set(x, y, z)
    trough.add(b)
  }
  const tWater = new Mesh(new BoxGeometry(1.45, 0.02, 0.76), new MeshBasicMaterial({ color: '#5cc2f2' }))
  tWater.visible = false
  trough.add(tWater)
  root.add(trough, blobShadow(2.2, 1.5, 0.22))
  root.children[root.children.length - 1].position.set(TROUGH.x, 0.005, TROUGH.z)

  const { cow, head, legs, tail } = makeCow()
  const COW_HOME = new Vector3(4.6, 0, -0.6)
  const COW_DRINK = new Vector3(3.55, 0, 0.75)
  cow.position.copy(COW_HOME)
  cow.rotation.y = 0.55
  root.add(cow)
  const cowHit = hitBox(cow, 2.4, 2.2, 1.4, 0, 1.1, 0)

  // ---------- state ----------
  type Stage = 'pull' | 'up' | 'pouring'
  let stage: Stage = 'pull'
  let u = 0
  let gripT = 0
  let lastSqueak = 0
  let walking = 0
  let pulled = 0

  const place = () => {
    const y = lerp(LOW, HIGH, u)
    if (stage !== 'pouring') bucket.position.set(W.x, y, BUCKET_Z)
    wheel.rotation.x = -u * 14
    inWater.visible = u > 0.03 || stage === 'up'
    backRope.visible = stage !== 'pouring'
    stretch(backRope, new Vector3(W.x, bucket.position.y + 0.82, BUCKET_Z), new Vector3(W.x, PULLEY.y, BUCKET_Z))
    grip.position.lerpVectors(GRIP_A, GRIP_B, gripT)
    stretch(frontRope, grip.position, new Vector3(W.x, PULLEY.y + 0.05, W.z + 0.32))
  }

  const walk = (to: Vector3, face: number, done?: () => void) => {
    const from = cow.position.clone()
    const fromR = cow.rotation.y
    walking = 1
    tw.add(1.6, (k) => {
      cow.position.lerpVectors(from, to, ease.inOut(k))
      cow.rotation.y = lerp(fromR, face, ease.inOut(k))
    }, () => {
      walking = 0
      done?.()
    })
  }

  const moveGrip = (t: number, dt: number) => {
    gripT = clamp01(t)
    if (stage !== 'pull' || dt <= 0) return
    u = clamp01(u + dt * 0.3)
    pulled += dt
    if (u - lastSqueak > 0.12) {
      lastSqueak = u
      sfx.squeak()
    }
    if (u > 0.04 && u < 0.06 && pulled < 0.5) void ctx.say(p.wellPull)
    if (u >= 1) {
      stage = 'up'
      sfx.chime()
      sfx.splash()
      fx.sparkle(worldOf(bucket, 0, 0.6, 0))
      void ctx.say([p.wellWhy, p.wellPour])
    }
  }

  const letGo = () => {
    const from = gripT
    tw.add(0.3, (k) => (gripT = lerp(from, 0, ease.out(k))))
  }

  const pour = () => {
    if (stage !== 'up') return
    stage = 'pouring'
    sfx.whoosh()
    const over = new Vector3(TROUGH.x - 0.4, 1.35, TROUGH.z)
    hopTo(tw, bucket, over, {
      dur: 0.8,
      height: 0.5,
      done: () => {
        tw.add(0.35, (k) => (bucket.rotation.z = -1.4 * ease.out(k)))
        tWater.visible = true
        let n = 0
        tw.add(1.0, (k) => {
          tWater.position.y = 0.12 + k * 0.32
          if (n++ % 2 === 0) fx.emit(worldOf(bucket, 0.3, 0.5, 0), '#7fd0f7', { n: 2, speed: 0.5, up: 0.3, g: -8, life: 0.5, size: 0.07 })
        }, () => {
          sfx.splash()
          inWater.visible = false
          tw.add(0.3, (k) => (bucket.rotation.z = -1.4 * (1 - k)))
          hopTo(tw, bucket, new Vector3(W.x, HIGH, BUCKET_Z), {
            dur: 0.8,
            height: 0.5,
            done: () => {
              stage = 'pull'
              const from = u
              sfx.slideDown()
              tw.add(1.1, (k) => (u = lerp(from, 0, k * k)), () => {
                sfx.splash()
                lastSqueak = 0
                pulled = 0
              })
            },
          })
          walk(COW_DRINK, 0.15, () => {
            tw.add(0.4, (k) => (head.rotation.z = 0.75 * ease.out(k)))
            for (let i = 0; i < 3; i++) tw.wait(0.5 + i * 0.5, () => sfx.bubble(1.2))
            tw.add(1.8, (k) => (tWater.position.y = 0.44 - k * 0.3))
            tw.wait(2.0, () => {
              tw.add(0.4, (k) => (head.rotation.z = 0.75 * (1 - ease.out(k))))
              sfx.moo()
              fx.emit(worldOf(head, -0.3, 0.6, 0), '#ff7aa8', { n: 6, speed: 0.6, up: 2, g: 0.5, life: 1.1, size: 0.08 })
              ctx.finish()
              void ctx.say(p.wellThanks)
              tw.wait(2.5, () => {
                tWater.visible = false
                walk(COW_HOME, 0.55)
              })
            })
          })
        })
      },
    })
  }

  place()

  return {
    root,
    frame: { center: new Vector3(1.1, 1.55, 0.1), halfW: 4.3, halfH: 3.0, pitch: 0.5 },
    xrayLine: p.wellXray,
    handles: [
      {
        kind: 'slide',
        hit: gripHit,
        a: () => worldOf(root, GRIP_A.x, GRIP_A.y, GRIP_A.z),
        b: () => worldOf(root, GRIP_B.x, GRIP_B.y, GRIP_B.z),
        t: () => gripT,
        move: moveGrip,
        end: letGo,
        tap: () => {
          let prev = 0
          tw.add(0.25, (k) => {
            moveGrip(ease.out(k), ease.out(k) - prev)
            prev = ease.out(k)
          }, letGo)
        },
      },
      { kind: 'tap', hit: bucketHit, enabled: () => stage === 'up', tap: pour },
      {
        kind: 'tap',
        hit: cowHit,
        enabled: () => walking === 0,
        tap: () => {
          sfx.moo()
          tw.add(0.5, (k) => (head.rotation.x = Math.sin(k * Math.PI * 2) * 0.25))
        },
      },
    ],
    enter: () => void ctx.say(stage === 'up' ? p.wellPour : p.wellIntro),
    hint: () => (stage === 'up' ? p.wellPour : u > 0 ? p.wellPull : p.wellIntro),
    focus: () => (stage === 'up' ? bucket : stage === 'pull' ? grip : null),
    update: (_dt, time) => {
      place()
      tail.rotation.x = Math.sin(time * 2.2) * 0.25
      legs.forEach((l, i) => (l.rotation.z = walking ? Math.sin(time * 9 + (i % 2) * Math.PI + (i > 1 ? Math.PI : 0)) * 0.35 : 0))
      if (!walking && head.rotation.z === 0) head.rotation.x = Math.sin(time * 0.8) * 0.06
    },
    setXray: (on) => ghost([wall, near, shaft], [pit, table, ...layers], on, 0.18),
  }
}
