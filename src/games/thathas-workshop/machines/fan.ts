/**
 * Table fan: press the big switch on the wall board, the fan spins up slowly;
 * turn the regulator knob (1–5) for more wind: the pinwheel whirls and the
 * towel on the line flies out. Switch off and it slowly winds down.
 * X-ray: the fan's shell turns to glass (copper motor inside) and sparks of
 * electricity run along the wire from the switch to the motor.
 */
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { sfx } from '../../../lib/sound'
import { blobShadow, freshToon, part, toon, worldOf } from '../../../lib/three-kit'
import p from '../phrases.json'
import { ghost, hitBox } from '../parts'
import type { Ctx, Machine } from '../types'

const WALL_Z = -3.2
const FAN_YAW = -0.6
const WIND = new Vector3(Math.cos(FAN_YAW), 0, -Math.sin(FAN_YAW))
const dialAngle = (d: number) => (2 * Math.PI) / 3 - ((d - 1) / 4) * ((4 * Math.PI) / 3)

export function makeFan(ctx: Ctx): Machine {
  const { tw, fx } = ctx
  const root = new Group()

  // ---------- switchboard on the wall ----------
  const board = new Group()
  board.position.set(-2.2, 2.55, WALL_Z + 0.07)
  board.add(part(new BoxGeometry(1.9, 1.35, 0.14), '#fbfbf6'))
  const rocker = new Group()
  rocker.position.set(-0.45, -0.05, 0.08)
  rocker.add(part(new BoxGeometry(0.5, 0.78, 0.2), '#f4f1ea'))
  const rockerMark = part(new BoxGeometry(0.2, 0.08, 0.02), '#d9534f', { line: false })
  rockerMark.position.set(0, 0.24, 0.11)
  rocker.add(rockerMark)
  board.add(rocker)
  const lampOff = toon('#6b2a2a')
  const lampOn = toon('#ff3b3b', 0.9)
  const lamp = part(new SphereGeometry(0.07, 10, 8), lampOff, { line: false })
  lamp.position.set(-0.45, 0.48, 0.08)
  board.add(lamp)
  const dial = new Group()
  dial.position.set(0.45, -0.05, 0.08)
  const knob = part(new CylinderGeometry(0.34, 0.36, 0.14, 24), '#5a4a42')
  knob.rotation.x = Math.PI / 2
  dial.add(knob)
  const notch = part(new BoxGeometry(0.08, 0.24, 0.04), '#ffd23f', { line: false })
  notch.position.set(0, 0.2, 0.09)
  dial.add(notch)
  board.add(dial)
  for (let d = 1; d <= 5; d++) {
    const a = dialAngle(d)
    const dot = part(new SphereGeometry(0.03 + d * 0.008, 8, 6), '#7a6a60', { line: false })
    dot.position.set(0.45 - Math.sin(a) * 0.5, -0.05 + Math.cos(a) * 0.5, 0.08)
    board.add(dot)
  }
  root.add(board)
  const switchHit = hitBox(board, 0.95, 1.35, 0.6, -0.45, 0, 0.2)
  const dialHit = hitBox(board, 1.0, 1.35, 0.6, 0.47, 0, 0.2)

  // ---------- stool and fan ----------
  const stool = new Group()
  stool.position.set(0.2, 0, -0.9)
  const top = part(new BoxGeometry(1.7, 0.14, 1.3), '#b5713f')
  top.position.y = 1.23
  stool.add(top)
  for (const [x, z] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) {
    const leg = part(new CylinderGeometry(0.07, 0.08, 1.2, 8), '#9a5c32')
    leg.position.set(x, 0.6, z)
    stool.add(leg)
  }
  root.add(stool, blobShadow(2.4, 2, 0.25))
  root.children[root.children.length - 1].position.set(0.2, 0.01, -0.9)

  const fan = new Group()
  fan.position.set(0.2, 1.3, -0.9)
  fan.rotation.y = FAN_YAW
  const shell = freshToon('#f3efe4')
  const base = part(new CylinderGeometry(0.5, 0.58, 0.16, 24), shell)
  base.position.y = 0.08
  const neck = part(new CylinderGeometry(0.07, 0.09, 0.95, 10), '#d9d3c6')
  neck.position.y = 0.6
  const housing = part(new SphereGeometry(0.34, 20, 14), shell)
  housing.scale.set(1.35, 1, 1)
  housing.position.set(-0.05, 1.15, 0)
  fan.add(base, neck, housing)

  const motor = new Group()
  motor.position.set(-0.05, 1.15, 0)
  const coil = part(new TorusGeometry(0.2, 0.08, 10, 20), '#d9822b')
  coil.rotation.y = Math.PI / 2
  const shaft = part(new CylinderGeometry(0.035, 0.035, 0.8, 8), '#9aa0aa')
  shaft.rotation.z = Math.PI / 2
  shaft.position.x = 0.3
  motor.add(coil, shaft)
  fan.add(motor)

  const blades = new Group()
  blades.position.set(0.5, 1.15, 0)
  for (let i = 0; i < 3; i++) {
    const arm = new Group()
    arm.rotation.x = (i / 3) * Math.PI * 2
    const blade = part(new SphereGeometry(0.5, 14, 10), '#7cc8f5')
    blade.scale.set(0.05, 0.62, 0.27)
    blade.position.y = 0.4
    blade.rotation.y = 0.35
    arm.add(blade)
    blades.add(arm)
  }
  blades.add(part(new SphereGeometry(0.12, 12, 8), '#e8e3d6'))
  fan.add(blades)

  const cage = toon('#b9b4aa')
  for (const x of [0.28, 0.7]) {
    const ring = new Mesh(new TorusGeometry(0.85, 0.022, 6, 40), cage)
    ring.rotation.y = Math.PI / 2
    ring.position.set(x, 1.15, 0)
    fan.add(ring)
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const spoke = new Mesh(new BoxGeometry(0.02, 0.85, 0.02), cage)
    spoke.position.set(0.7, 1.15 + Math.cos(a) * 0.425, Math.sin(a) * 0.425)
    spoke.rotation.x = -a
    fan.add(spoke)
  }
  const badge = part(new CylinderGeometry(0.12, 0.12, 0.04, 16), '#2f7fc1')
  badge.rotation.z = Math.PI / 2
  badge.position.set(0.72, 1.15, 0)
  fan.add(badge)
  root.add(fan)
  const fanFront = worldOf(fan, 0.6, 1.15, 0)

  // ---------- the wire, and electricity running along it (x-ray) ----------
  const wire = new CatmullRomCurve3([
    new Vector3(-2.2, 1.9, WALL_Z + 0.13),
    new Vector3(-2.2, 0.1, WALL_Z + 0.16),
    new Vector3(-1.3, 0.08, -2.0),
    new Vector3(-0.5, 0.08, -1.45),
    new Vector3(-0.48, 1.25, -1.35),
    new Vector3(0.0, 1.36, -1.0),
  ])
  root.add(new Mesh(new TubeGeometry(wire, 60, 0.035, 6), toon('#3d3a3a')))
  const sparkMat = new MeshBasicMaterial({ color: '#ffe14d' })
  const sparks = Array.from({ length: 8 }, () => {
    const s = new Mesh(new SphereGeometry(0.07, 8, 6), sparkMat)
    s.visible = false
    root.add(s)
    return s
  })

  // ---------- pinwheel and the towel on a line ----------
  const pin = new Group()
  const pinBase = new Vector3(0.2, 0, -0.9).addScaledVector(WIND, 1.9)
  pin.position.copy(pinBase)
  const pinPot = part(new CylinderGeometry(0.22, 0.17, 0.32, 14), '#c8643c')
  pinPot.position.y = 0.16
  const stick = part(new CylinderGeometry(0.03, 0.03, 1.7, 6), '#e8c48a')
  stick.position.y = 1.0
  pin.add(pinPot, stick)
  const wheel = new Group()
  wheel.position.y = 1.85
  wheel.rotation.y = Math.atan2(WIND.x, WIND.z)
  const spin = new Group()
  ;['#ff6b6b', '#ffd23f', '#4cc9f0', '#7bd389'].forEach((c, i) => {
    const vane = part(new PlaneGeometry(0.34, 0.34), freshToon(c), { line: false })
    ;(vane.material as { side: number }).side = DoubleSide
    vane.position.set(Math.cos((i * Math.PI) / 2) * 0.2, Math.sin((i * Math.PI) / 2) * 0.2, 0)
    vane.rotation.set(0.5, 0, (i * Math.PI) / 2 + Math.PI / 4)
    spin.add(vane)
  })
  spin.add(part(new SphereGeometry(0.06, 8, 6), '#ffffff'))
  wheel.add(spin)
  pin.add(wheel)
  root.add(pin)

  const lineMid = new Vector3(0.2, 0, -0.9).addScaledVector(WIND, 3.4)
  const across = new Vector3(-WIND.z, 0, WIND.x)
  for (const s of [-1, 1]) {
    const pole = part(new CylinderGeometry(0.05, 0.06, 3.0, 8), '#9a5c32')
    pole.position.copy(lineMid).addScaledVector(across, s * 1.05)
    pole.position.y = 1.5
    root.add(pole)
  }
  const rope = new Mesh(new CylinderGeometry(0.015, 0.015, 2.1, 5), toon('#f2e6c9'))
  rope.position.copy(lineMid)
  rope.position.y = 2.9
  rope.rotation.set(0, Math.atan2(WIND.x, WIND.z), Math.PI / 2)
  root.add(rope)
  const towelHold = new Group()
  towelHold.position.copy(lineMid)
  towelHold.position.y = 2.9
  towelHold.rotation.y = Math.atan2(WIND.x, WIND.z)
  const towelSwing = new Group()
  const towelGeo = new PlaneGeometry(1.05, 1.2, 6, 8)
  towelGeo.translate(0, -0.6, 0)
  const towelMat = freshToon('#ff8fb1')
  towelMat.side = DoubleSide
  const towel = new Mesh(towelGeo, towelMat)
  const flat = Float32Array.from(towelGeo.getAttribute('position').array)
  towelSwing.add(towel)
  towelHold.add(towelSwing)
  for (const y of [-0.25, -0.95]) {
    const stripe = new Mesh(new PlaneGeometry(1.05, 0.1), toon('#ffffff'))
    stripe.position.set(0, y, 0.005)
    towelSwing.add(stripe)
  }
  root.add(towelHold)

  // ---------- state ----------
  let on = false
  let level = 1
  let speed = 0
  let finished = false
  let sayOnce = { on: false, slow: false }
  let xray = false
  let lastFaster = 0
  let clock = 0

  const setDial = (d: number) => {
    const next = Math.max(1, Math.min(5, d))
    if (next === level) return
    const up = next > level
    level = next
    dial.rotation.z = dialAngle(level)
    sfx.note(level + 1)
    if (on && up && level < 5 && clock - lastFaster > 2.5) {
      lastFaster = clock
      void ctx.say(p.fanFaster)
    }
  }
  dial.rotation.z = dialAngle(level)

  const flip = () => {
    on = !on
    sfx.click()
    rocker.rotation.x = on ? 0.28 : -0.28
    lamp.material = on ? lampOn : lampOff
    if (on && !sayOnce.on) {
      sayOnce.on = true
      tw.wait(0.8, () => void ctx.say([p.fanOn, p.fanKnob]))
    }
    if (!on && finished) sayOnce.slow = true
  }
  rocker.rotation.x = -0.28

  let accum = 0
  let startLevel = 1

  return {
    root,
    frame: { center: new Vector3(0.6, 1.85, -0.5), halfW: 4.1, halfH: 2.2, pitch: 0.2 },
    xrayLine: p.fanXray,
    handles: [
      { kind: 'tap', hit: switchHit, tap: flip },
      {
        kind: 'turn',
        hit: dialHit,
        pivot: () => worldOf(dial),
        start: () => {
          accum = 0
          startLevel = level
        },
        move: (da) => {
          accum += da
          setDial(startLevel + Math.round(accum / 0.7))
        },
        tap: () => setDial(level === 5 ? 1 : level + 1),
      },
    ],
    enter: () => {
      finished = false
      sayOnce = { on: on, slow: false }
      void ctx.say(on ? p.fanKnob : p.fanIntro)
    },
    hint: () => (!on ? p.fanIntro : !finished ? p.fanKnob : p.fanOff),
    focus: () => (!on ? rocker : !finished ? dial : rocker),
    update: (dt, time) => {
      clock = time
      const target = on ? level : 0
      speed += (target - speed) * Math.min(1, dt * (target > speed ? 0.7 : 0.4))
      if (speed < 0.01) speed = 0
      blades.rotation.x += speed * dt * 4.5
      motor.rotation.x = blades.rotation.x
      const wind = speed / 5
      spin.rotation.z -= wind * dt * 16
      towelSwing.rotation.x = -Math.min(1.35, wind * 1.25 + Math.sin(time * (5 + 10 * wind)) * 0.09 * wind)
      // the towel ripples more in strong wind
      const pos = towelGeo.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        const x = flat[i * 3]
        const y = flat[i * 3 + 1]
        pos.setZ(i, Math.sin(time * 9 + x * 4 + y * 5) * 0.06 * wind * -y)
      }
      pos.needsUpdate = true

      sparks.forEach((s, i) => {
        s.visible = xray && on
        if (s.visible) s.position.copy(wire.getPointAt((time * 0.45 + i / sparks.length) % 1))
      })

      if (on && level === 5 && speed > 4.5 && !finished) {
        finished = true
        sfx.chime()
        fx.sparkle(worldOf(towelSwing, 0, -0.6, 0))
        ctx.finish()
        void ctx.say([p.fanWhy, p.fanOff])
      }
      if (sayOnce.slow && speed < 0.15) {
        sayOnce.slow = false
        void ctx.say(p.fanSlow)
      }
      if (speed > 3 && Math.random() < dt * 2) fx.emit(fanFront, '#ffffff', { n: 1, speed: 0.3, up: 0.1, g: 0, life: 0.5, size: 0.03 })
    },
    setXray: (v) => {
      xray = v
      ghost([base, housing], [motor], v, 0.25)
    },
  }
}
