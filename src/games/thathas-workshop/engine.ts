/**
 * Thatha's Workshop engine: plain three.js, owned by one React effect.
 *
 * Four real machines stand along a Chennai verandah. The camera visits one at
 * a time; the child operates it with natural gestures (push a lever, turn a
 * knob, pull a rope, drag things in), every control also works with a plain
 * tap, and Thatha explains the cause and effect. Each machine makes something
 * useful for the family, which earns a star. Nothing can go wrong.
 */
import {
  AmbientLight,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  Raycaster,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { say, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { ease, Particles, Tweens, worldOf } from '../../lib/three-kit'
import { makeFan } from './machines/fan'
import { makeMixie } from './machines/mixie'
import { makePump } from './machines/pump'
import { makeWell } from './machines/well'
import p from './phrases.json'
import type { Ctx, Handle, Machine } from './types'
import { buildWorld, SPACING } from './world'

export const GAME_ID = 'thathas-workshop'
export const MACHINES = [
  { id: 'pump', emoji: '🚰', make: makePump },
  { id: 'fan', emoji: '🌀', make: makeFan },
  { id: 'mixie', emoji: '🥥', make: makeMixie },
  { id: 'well', emoji: '🪣', make: makeWell },
] as const

export type Ui = { index: number; done: number[]; talking: boolean; xray: boolean; cheer: number; busy: boolean }
type Saved = { done: number[]; at: number }

type Drag = {
  id: number
  h: Handle | null
  x0: number
  y0: number
  x: number
  y: number
  t0: number
  moved: number
  // slide
  sa?: Vector2
  sb?: Vector2
  st0?: number
  slast?: number
  // turn
  piv?: Vector2
  ang?: number
  // drag
  plane?: Plane
  off?: Vector3
}

export class Workshop {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(40, 1, 0.1, 300)
  private tw = new Tweens()
  private fx: Particles
  private ray = new Raycaster()
  private machines: Machine[] = []
  private ui: Ui
  private resizeObs: ResizeObserver
  private running = false
  private last = 0
  private time = 0
  private quiet = 0
  private hintsGiven = 0
  private talkN = 0
  private drag: Drag | null = null
  private yaw = 0
  private pitch = 0
  private ring: Mesh
  private w = 1
  private h = 1
  private allCheered: boolean

  constructor(private host: HTMLElement, private onUi: (ui: Ui) => void) {
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.setClearColor('#bfe6ff')
    const canvas = this.renderer.domElement
    canvas.className = 'tw-canvas'
    host.appendChild(canvas)
    this.fx = new Particles(this.scene)

    const saved = load<Saved>(GAME_ID, { done: [0, 0, 0, 0], at: 0 })
    const done = MACHINES.map((_, i) => saved.done?.[i] ?? 0)
    this.allCheered = done.every((d) => d > 0)
    this.ui = { index: Math.min(Math.max(0, saved.at | 0), MACHINES.length - 1), done, talking: false, xray: false, cheer: 0, busy: true }

    this.scene.add(new AmbientLight('#fff4e6', 1.6))
    const sun = new DirectionalLight('#ffffff', 2.1)
    sun.position.set(6, 12, 9)
    this.scene.add(sun)
    this.scene.add(buildWorld())

    MACHINES.forEach((m, i) => {
      const ctx: Ctx = {
        tw: this.tw,
        fx: this.fx,
        say: this.speak,
        finish: () => this.finish(i),
        timesDone: done[i],
      }
      const machine = m.make(ctx)
      machine.root.position.x = i * SPACING
      machine.setXray(false)
      this.scene.add(machine.root)
      this.machines.push(machine)
    })

    this.ring = new Mesh(
      new RingGeometry(0.62, 0.8, 40),
      new MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.85, depthTest: false }),
    )
    this.ring.renderOrder = 20
    this.ring.visible = false
    this.scene.add(this.ring)

    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('pointercancel', this.onUp)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.resizeObs = new ResizeObserver(() => this.resize())
    this.resizeObs.observe(host)
    this.resize()
    this.placeCamera(this.ui.index)
    this.emit()
    this.start()

    this.tw.wait(0.6, async () => {
      await this.speak(p.intro)
      this.set({ busy: false })
      this.machines[this.ui.index].enter()
    })
  }

  // ------------------------------------------------------------ public

  go(index: number) {
    if (this.ui.busy || index === this.ui.index || index < 0 || index >= this.machines.length) return
    const from = this.view(this.ui.index)
    const to = this.view(index, 0, 0)
    this.yaw = this.pitch = 0
    this.set({ busy: true, index })
    this.drag = null
    this.ring.visible = false
    save<Saved>(GAME_ID, { done: this.ui.done, at: index })
    sfx.whoosh()
    void this.speak(p.next)
    const target = new Vector3()
    this.tw.add(
      1.5,
      (k) => {
        const e = ease.inOut(k)
        this.camera.position.lerpVectors(from.pos, to.pos, e)
        // rise a little mid-way, like walking past
        this.camera.position.y += Math.sin(Math.PI * k) * 1.2
        target.lerpVectors(from.target, to.target, e)
        this.camera.lookAt(target)
      },
      () => {
        this.quiet = 0
        this.hintsGiven = 0
        this.set({ busy: false })
        this.machines[index].enter()
      },
    )
  }

  toggleXray() {
    const on = !this.ui.xray
    this.set({ xray: on })
    this.machines.forEach((m) => m.setXray(on))
    sfx.sparkle()
    this.quiet = 0
    if (on) void this.speak(this.machines[this.ui.index].xrayLine)
  }

  dispose() {
    this.stop()
    this.resizeObs.disconnect()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.tw.clear()
    this.fx.dispose()
    const mats = new Set<Material>()
    this.scene.traverse((o) => {
      const m = o as Mesh
      if (m.isMesh) {
        m.geometry.dispose()
        ;(Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x))
      }
    })
    mats.forEach((m) => m.dispose())
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  // ------------------------------------------------------------ helpers

  private emit() {
    this.onUi({ ...this.ui, done: [...this.ui.done] })
  }

  private set(patch: Partial<Ui>) {
    Object.assign(this.ui, patch)
    this.emit()
  }

  private speak = async (s: Sayable) => {
    const n = ++this.talkN
    this.set({ talking: true })
    await say(s)
    if (n === this.talkN) this.set({ talking: false })
  }

  private finish(i: number) {
    const done = [...this.ui.done]
    done[i]++
    sfx.tada()
    this.set({ done, cheer: this.ui.cheer + 1 })
    save<Saved>(GAME_ID, { done, at: this.ui.index })
    if (!this.allCheered && done.every((d) => d > 0)) {
      this.allCheered = true
      this.tw.wait(4.5, () => {
        sfx.fanfare()
        this.set({ cheer: this.ui.cheer + 1 })
        void this.speak(p.allDone)
      })
    }
  }

  /** Camera position and look-at for machine i, fitted to the screen. */
  private view(i: number, yaw = this.yaw, pitchOff = this.pitch) {
    const m = this.machines[i]
    const f = m.frame
    const target = f.center.clone().add(m.root.position)
    const cam = this.camera
    const tanV = Math.tan((cam.fov * Math.PI) / 360)
    const tanH = tanV * cam.aspect
    const tall = cam.aspect < 0.9
    // leave room for Thatha and the buttons along the bottom
    const dist = Math.max((f.halfH * (tall ? 1.15 : 1.25)) / tanV, (f.halfW * (tall ? 0.8 : 1.08)) / tanH)
    target.y -= f.halfH * (tall ? 0.3 : 0.18)
    const pitch = f.pitch + pitchOff
    const y = (f.yaw ?? 0) + yaw
    const dir = new Vector3(Math.sin(y) * Math.cos(pitch), Math.sin(pitch), Math.cos(y) * Math.cos(pitch))
    return { pos: target.clone().addScaledVector(dir, dist), target }
  }

  private placeCamera(i: number) {
    const v = this.view(i)
    this.camera.position.copy(v.pos)
    this.camera.lookAt(v.target)
  }

  private resize() {
    this.w = this.host.clientWidth || 1
    this.h = this.host.clientHeight || 1
    this.renderer.setSize(this.w, this.h, false)
    this.camera.aspect = this.w / this.h
    this.camera.updateProjectionMatrix()
    if (this.machines.length) this.placeCamera(this.ui.index)
  }

  private toScreen(v: Vector3) {
    const s = v.clone().project(this.camera)
    return new Vector2(((s.x + 1) / 2) * this.w, ((1 - s.y) / 2) * this.h)
  }

  private local(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  private rayAt(x: number, y: number) {
    this.ray.setFromCamera(new Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1), this.camera)
    return this.ray
  }

  // ------------------------------------------------------------ input

  private onDown = (e: PointerEvent) => {
    if (this.drag || this.ui.busy) return
    const { x, y } = this.local(e)
    this.quiet = 0
    this.hintsGiven = 0
    const m = this.machines[this.ui.index]
    const live = m.handles.filter((h) => h.enabled?.() ?? true)
    // Touch shapes are oversized, so they can overlap: pick the one whose centre is nearest the finger.
    const hits = this.rayAt(x, y).intersectObjects(live.map((h) => h.hit), false)
    let h: Handle | null = null
    let best = Infinity
    for (const hit of hits) {
      const c = live.find((l) => l.hit === hit.object)
      if (!c) continue
      const dist = this.toScreen(worldOf(c.hit)).distanceTo(new Vector2(x, y))
      if (dist < best) {
        best = dist
        h = c
      }
    }
    const d: Drag = { id: e.pointerId, h, x0: x, y0: y, x, y, t0: performance.now(), moved: 0 }
    this.drag = d
    this.renderer.domElement.setPointerCapture?.(e.pointerId)
    if (!h) return
    if (h.kind === 'slide') {
      d.sa = this.toScreen(h.a())
      d.sb = this.toScreen(h.b())
      const len = d.sa.distanceTo(d.sb)
      if (len < 110) d.sb = d.sa.clone().add(d.sb.clone().sub(d.sa).setLength(110))
      d.st0 = h.t()
      d.slast = d.st0
    } else if (h.kind === 'turn') {
      d.piv = this.toScreen(h.pivot())
      d.ang = Math.atan2(y - d.piv.y, x - d.piv.x)
    } else if (h.kind === 'drag') {
      const at = worldOf(h.obj)
      const n = this.camera.getWorldDirection(new Vector3()).negate()
      d.plane = new Plane().setFromNormalAndCoplanarPoint(n, at)
      const hit = this.rayAt(x, y).ray.intersectPlane(d.plane, new Vector3())
      d.off = hit ? at.sub(hit) : new Vector3()
    }
    if (h.kind !== 'tap') h.start?.()
  }

  private onMove = (e: PointerEvent) => {
    const d = this.drag
    if (!d || e.pointerId !== d.id) return
    const { x, y } = this.local(e)
    const dx = x - d.x
    const dy = y - d.y
    d.x = x
    d.y = y
    d.moved = Math.max(d.moved, Math.hypot(x - d.x0, y - d.y0))
    this.quiet = 0
    const h = d.h
    if (!h) {
      // look around a little
      this.yaw = Math.max(-0.55, Math.min(0.55, this.yaw - dx * 0.004))
      this.pitch = Math.max(-0.15, Math.min(0.3, this.pitch + dy * 0.003))
      if (!this.ui.busy) this.placeCamera(this.ui.index)
      return
    }
    if (d.moved < 6) return
    if (h.kind === 'slide' && d.sa && d.sb) {
      const seg = d.sb.clone().sub(d.sa)
      const along = ((x - d.x0) * seg.x + (y - d.y0) * seg.y) / seg.lengthSq()
      const t = Math.max(0, Math.min(1, d.st0! + along))
      h.move(t, t - d.slast!)
      d.slast = t
    } else if (h.kind === 'turn' && d.piv) {
      if (Math.hypot(x - d.piv.x, y - d.piv.y) < 14) return
      const a = Math.atan2(y - d.piv.y, x - d.piv.x)
      let da = a - d.ang!
      if (da > Math.PI) da -= Math.PI * 2
      if (da < -Math.PI) da += Math.PI * 2
      d.ang = a
      h.move(da)
    } else if (h.kind === 'drag' && d.plane) {
      const hit = this.rayAt(x, y).ray.intersectPlane(d.plane, new Vector3())
      if (hit) {
        hit.add(d.off!)
        h.obj.position.copy(h.obj.parent ? h.obj.parent.worldToLocal(hit) : hit)
      }
    }
  }

  private onUp = (e: PointerEvent) => {
    const d = this.drag
    if (!d || e.pointerId !== d.id) return
    this.drag = null
    const h = d.h
    const isTap = d.moved < 14 && performance.now() - d.t0 < 450
    if (!h) {
      if (isTap) this.nudge()
      return
    }
    if (isTap && h.tap) {
      h.tap()
      return
    }
    if (h.kind === 'drag') h.drop(worldOf(h.obj))
    else h.end?.()
  }

  /** A tap on nothing in particular: point at what to do next. */
  private nudge() {
    sfx.pop()
    this.quiet = 99 // show the glow ring right away
    if (this.time - this.lastNudge > 3) {
      this.lastNudge = this.time
      void this.speak(this.machines[this.ui.index].hint())
    }
  }
  private lastNudge = -10

  // ------------------------------------------------------------ loop

  private start() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    this.renderer.setAnimationLoop(this.frame)
  }

  private stop() {
    this.running = false
    this.renderer.setAnimationLoop(null)
  }

  private onVisibility = () => (document.hidden ? this.stop() : this.start())

  private frame = () => {
    const now = performance.now()
    const dt = Math.min((now - this.last) / 1000, 1 / 20)
    this.last = now
    this.time += dt
    this.quiet += dt
    this.tw.update(dt)
    this.fx.update(dt)
    this.machines.forEach((m) => m.update(dt, this.time))

    // drift back to the best view after a while
    if (!this.drag && !this.ui.busy && this.quiet > 5 && (this.yaw || this.pitch)) {
      this.yaw *= 1 - Math.min(1, dt * 1.5)
      this.pitch *= 1 - Math.min(1, dt * 1.5)
      if (Math.abs(this.yaw) + Math.abs(this.pitch) < 0.002) this.yaw = this.pitch = 0
      this.placeCamera(this.ui.index)
    }

    // glow ring on what to touch next, and a spoken nudge if it's been quiet
    const m = this.machines[this.ui.index]
    const focus = !this.ui.busy && !this.drag && this.quiet > 5 ? m.focus() : null
    this.ring.visible = !!focus
    if (focus) {
      const at = worldOf(focus as Object3D)
      this.ring.position.copy(at)
      this.ring.lookAt(this.camera.position)
      const s = at.distanceTo(this.camera.position) * 0.07 * (1 + 0.18 * Math.sin(this.time * 5))
      this.ring.scale.setScalar(s)
      ;(this.ring.material as MeshBasicMaterial).opacity = 0.55 + 0.35 * Math.sin(this.time * 5)
    }
    if (!this.ui.busy && this.quiet > 14 + this.hintsGiven * 10 && this.hintsGiven < 3 && !this.ui.talking) {
      this.hintsGiven++
      this.quiet = 5.1
      void this.speak(m.hint())
    }

    this.renderer.render(this.scene, this.camera)
  }
}
