/**
 * Peekaboo House engine (plain three.js, owned by one React effect).
 *
 * Loop: tap a piece of furniture → its door springs open and an everyday
 * object pops out, named ("The fridge! Milk!") → tap the object and it does
 * its job ("Glug, glug! We drink milk.") → it hops into the basket.
 * Six things in the basket → count them together and celebrate.
 * Nothing can go wrong: every tap anywhere gets a reaction.
 */
import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  DirectionalLight,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { numberPhrase, say, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { pick, shuffle } from '../../lib/random'
import { load, save } from '../../lib/storage'
import { blobShadow, ease, Jelly, Particles, toon, Tweens, worldOf } from '../../lib/three-kit'
import {
  ITEM,
  ITEMS,
  makeBasket,
  makeClock,
  makeWindow,
  openFurniture,
  ROOMS,
  type BoxId,
  type Furniture,
  type ItemDef,
  type ItemId,
} from './models'
import p from './phrases.json'

export const GAME_ID = 'peekaboo-house'
const BASKET_FULL = 6

type Live = { def: ItemDef; root: Group; jelly: Jelly; model: Group; proxy: Mesh }
type State = 'intro' | 'idle' | 'opening' | 'present' | 'acting' | 'toBasket' | 'party'
type Saved = { basket: ItemId[]; room?: number }

const hidden = new MeshBasicMaterial({ visible: false })

export class PeekabooGame {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(38, 1, 0.1, 200)
  private last = 0
  private tw = new Tweens()
  private fx: Particles
  private ray = new Raycaster()
  private resizeObs: ResizeObserver

  private furniture: Furniture[] = []
  private furnitureProxy = new Map<Furniture, Mesh>()
  private proxies = new Map<Object3D, () => void>()
  private room: Object3D[] = []
  private roomIdx = 0
  private floor!: Mesh
  private rug!: Mesh
  private wall!: Mesh
  private clockGroup!: Group
  private basket = new Group()
  private basketJelly!: Jelly
  private basketItems: Live[] = []
  private live: Live | null = null
  private pools = {} as Record<BoxId, ItemId[]>

  private state: State = 'intro'
  private target = new Vector3(0, 1.7, 1)
  private spot = new Vector3()
  private quietFor = 0
  private sinceHint = 0
  private time = 0
  private running = false

  constructor(
    private host: HTMLElement,
    private onParty: () => void,
    /** Told the room index whenever the room changes (and once at start). */
    private onRoom: (room: number) => void = () => {},
  ) {
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.setClearColor('#ffe9c7')
    const canvas = this.renderer.domElement
    canvas.className = 'ph-canvas'
    host.appendChild(canvas)
    this.fx = new Particles(this.scene)

    const saved = load<Saved>(GAME_ID, { basket: [] })
    this.roomIdx = (saved.room ?? 0) % ROOMS.length
    this.buildRoom()
    this.restore(saved)
    this.onRoom(this.roomIdx)

    canvas.addEventListener('pointerdown', this.onPointer)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.resizeObs = new ResizeObserver(() => this.resize())
    this.resizeObs.observe(host)
    this.resize()
    this.start()
    this.intro()
  }

  // ------------------------------------------------------------ setup

  private buildRoom() {
    const s = this.scene
    s.add(new AmbientLight('#fff4e6', 1.5))
    const sun = new DirectionalLight('#ffffff', 2.2)
    sun.position.set(4, 9, 7)
    s.add(sun)

    const look = ROOMS[this.roomIdx]
    const floor = (this.floor = new Mesh(new PlaneGeometry(160, 160), toon(look.floor)))
    floor.rotation.x = -Math.PI / 2
    const rug = (this.rug = new Mesh(new PlaneGeometry(13, 5.5), toon(look.rug)))
    rug.rotation.x = -Math.PI / 2
    rug.position.set(0, 0.005, 2.2)
    const wall = (this.wall = new Mesh(new PlaneGeometry(160, 60), toon(look.wall)))
    wall.position.set(0, 30, -1.2)
    const skirting = new Mesh(new BoxGeometry(160, 0.4, 0.1), toon('#ffd0a0'))
    skirting.position.set(0, 0.2, -1.15)
    s.add(floor, rug, wall, skirting)
    this.room.push(floor, rug, wall)

    const win = makeWindow()
    win.position.set(2.4, 4.7, -1.1)
    this.clockGroup = makeClock()
    this.clockGroup.position.set(-2.6, 4.7, -1.05)
    s.add(win, this.clockGroup)
    this.addProxy(this.clockGroup, new SphereGeometry(1.2), () => this.tapClock())

    this.setFurniture()

    const inner = makeBasket()
    const basketJellyGroup = new Group()
    basketJellyGroup.add(inner)
    this.basket.add(basketJellyGroup, blobShadow(3.4, 3.4, 0.3))
    this.basketJelly = new Jelly(basketJellyGroup)
    s.add(this.basket)
    this.addProxy(this.basket, new SphereGeometry(1.45), () => this.tapBasket()).position.y = 0.5
  }

  /** Builds the current room's four pieces of furniture (laid out by resize()). */
  private setFurniture() {
    for (const make of ROOMS[this.roomIdx].make) {
      const f = make()
      f.root.add(blobShadow(3.2, 2.4))
      this.scene.add(f.root)
      const [w, h, d] = f.hit
      const proxy = this.addProxy(f.root, new BoxGeometry(w, h, d), () => this.tapFurniture(f))
      proxy.position.y = h / 2
      this.furnitureProxy.set(f, proxy)
      this.furniture.push(f)
    }
  }

  private addProxy(parent: Object3D, geo: BufferGeometry, onTap: () => void) {
    const m = new Mesh(geo, hidden)
    parent.add(m)
    this.proxies.set(m, onTap)
    return m
  }

  private restore(saved: Saved) {
    for (const id of saved.basket.slice(0, BASKET_FULL - 1)) {
      if (!ITEM[id]) continue
      const l = this.spawn(ITEM[id])
      this.putInBasket(l, false)
    }
  }

  private persist() {
    save<Saved>(GAME_ID, { basket: this.basketItems.map((l) => l.def.id), room: this.roomIdx })
  }

  // ------------------------------------------------------------ layout

  private resize() {
    const w = this.host.clientWidth || 1
    const h = this.host.clientHeight || 1
    this.renderer.setSize(w, h, false)
    const aspect = w / h
    const tall = aspect < 0.85
    const cam = this.camera
    cam.aspect = aspect
    const tanV = Math.tan((cam.fov * Math.PI) / 360)
    const tanH = tanV * aspect

    // Phones held upright: furniture closer together so each piece stays big enough to tap.
    const xs = tall ? [-3.75, -1.25, 1.25, 3.75] : [-4.6, -1.55, 1.55, 4.6]
    this.furniture.forEach((f, i) => (f.root.position.x = xs[i]))
    const halfW = tall ? 5.1 : 6.6

    // Back far enough that the whole row fits, in either orientation.
    const d = Math.max(halfW / tanH, 2.7 / tanV)
    const tilt = (14 * Math.PI) / 180
    cam.position.copy(this.target).add(new Vector3(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(d))
    cam.lookAt(this.target)
    // Upright: look a little lower, so the room sits in the top third and the
    // shown object and basket get the rest of the screen.
    if (tall) cam.rotateX(-Math.atan(tanV * 0.38))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const fwd = cam.getWorldDirection(new Vector3())

    // Where a found object is shown: big, in the middle of the screen.
    const dShow = Math.min(d - 3.5, 1 / (0.42 * Math.min(tanV, tanH)))
    this.spot.copy(cam.position).addScaledVector(fwd, dShow)

    // Basket: on the floor, low on the screen.
    const ray = new Vector3(0, -0.74, 0.5).unproject(cam).sub(cam.position).normalize()
    const reach = -cam.position.y / ray.y
    this.basket.position.copy(cam.position).addScaledVector(ray, reach)
    this.basket.position.y = 0
    const frac = tall ? 0.42 : 0.2 // of the screen width
    this.basket.scale.setScalar(Math.max(0.5, Math.min(3, (frac * 2 * reach * tanH) / 2.7)))

    if (this.live && this.state === 'present') this.live.root.position.copy(this.spot)
  }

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
    this.quietFor += dt
    this.sinceHint += dt
    this.tw.update(dt)
    this.fx.update(dt)

    for (const f of this.furniture) f.jelly.update(dt)
    this.basketJelly.update(dt)
    for (const l of this.basketItems) l.jelly.update(dt)
    const sec = this.clockGroup.getObjectByName('minute')!
    if (!this.clockGroup.userData.spinning) sec.rotation.z = -Math.floor(this.time) * 0.105

    const l = this.live
    if (l) {
      l.jelly.update(dt)
      if (this.state === 'present') {
        l.root.rotation.y += dt * 0.9
        l.root.position.y = this.spot.y + Math.sin(this.time * 2.4) * 0.12
      }
    }
    this.hints()
    this.renderer.render(this.scene, this.camera)
  }

  private hints() {
    if (this.state === 'idle' && this.quietFor > 7 && this.sinceHint > 9) {
      this.sinceHint = 0
      const f = pick(this.furniture)
      f.jelly.kick(0.45)
      sfx.sparkle()
      this.fx.sparkle(worldOf(f.root, 0, f.hit[1] * 0.8, 0.8), 12)
      void say(pick([p.whatsInside, p.openIt]))
    } else if (this.state === 'present' && this.live && this.quietFor > 5 && this.sinceHint > 7) {
      this.sinceHint = 0
      this.live.jelly.kick(0.5)
      sfx.squeak()
      void say([this.live.def.name, p.tapIt])
    }
  }

  // ------------------------------------------------------------ input

  private onPointer = (e: PointerEvent) => {
    e.preventDefault()
    const rect = this.renderer.domElement.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    if (x < 90 && y < 150) return // home / start-over buttons live there
    this.quietFor = 0
    this.sinceHint = Math.min(this.sinceHint, 3)

    const ndc = new Vector2((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1)
    this.ray.setFromCamera(ndc, this.camera)
    const targets = [...this.proxies.keys()]
    if (this.live) targets.unshift(this.live.proxy)
    const hit = this.ray.intersectObjects(targets, false)[0]
    if (hit) return this.tapObject(hit.object)

    // Near miss: forgive small fingers by snapping to the closest thing on screen.
    let best: Object3D | null = null
    let bestD = 85
    for (const o of targets) {
      const v = worldOf(o).project(this.camera)
      const d = Math.hypot(((v.x + 1) / 2) * rect.width - x, ((1 - v.y) / 2) * rect.height - y)
      if (d < bestD) (bestD = d), (best = o)
    }
    if (best) return this.tapObject(best)

    // Empty floor or wall: a little sparkle anyway.
    const spot = this.ray.intersectObjects(this.room, false)[0]
    if (spot) {
      this.fx.sparkle(spot.point.add(new Vector3(0, 0.1, 0)), 8)
      sfx.bubble(1.4)
    }
  }

  private tapObject(o: Object3D) {
    if (this.live && o === this.live.proxy) return this.tapItem()
    this.proxies.get(o)?.()
  }

  private tapFurniture(f: Furniture) {
    if (this.state !== 'idle' || f.isOpen) {
      f.jelly.kick(0.3)
      sfx.pop()
      return
    }
    this.open(f)
  }

  private tapClock() {
    const g = this.clockGroup
    g.userData.spinning = true
    const hour = g.getObjectByName('hour')!
    const min = g.getObjectByName('minute')!
    const h0 = hour.rotation.z
    const m0 = min.rotation.z
    sfx.click()
    for (let i = 1; i < 6; i++) this.tw.wait(i * 0.2, () => sfx.click())
    this.tw.add(1.2, (k) => {
      const e = ease.inOut(k)
      min.rotation.z = m0 - e * Math.PI * 4
      hour.rotation.z = h0 - e * Math.PI / 3
      g.rotation.z = Math.sin(k * Math.PI * 6) * 0.08 * (1 - k)
    }, () => {
      g.userData.spinning = false
      sfx.musicBox(784)
      this.tw.wait(0.25, () => sfx.musicBox(988))
    })
    if (this.state === 'idle' || this.state === 'intro') void say(p.clock)
  }

  private tapBasket() {
    this.basketJelly.kick(-0.4)
    const n = this.basketItems.length
    if (!n) return sfx.boing()
    this.basketItems.forEach((l, i) => this.tw.wait(i * 0.08, () => {
      l.jelly.kick(0.6)
      sfx.note(i)
    }))
    if (this.state === 'idle') void say([p.inBasket, numberPhrase(n)])
  }

  // ------------------------------------------------------------ the loop

  private intro(line: Sayable = p.intro) {
    // Furniture drops in, one after another, with a bounce.
    this.furniture.forEach((f, i) => {
      const inner = f.jelly.g
      inner.position.y = 9
      this.tw.wait(0.15 + i * 0.18, () => {
        this.tw.add(0.45, (k) => (inner.position.y = 9 * (1 - k * k)), () => {
          inner.position.y = 0
          f.jelly.kick(-0.55)
          sfx.note(i * 2)
        })
      })
    })
    this.tw.wait(1.3, () => {
      void say(line)
      this.state = 'idle'
      this.sinceHint = 0
    })
  }

  private nextItem(box: BoxId): ItemDef {
    let q = this.pools[box]
    if (!q?.length) {
      const last = this.live?.def.id
      q = shuffle(ITEMS.filter((d) => d.home === box).map((d) => d.id))
      if (q[0] === last && q.length > 1) q.push(q.shift()!)
      this.pools[box] = q
    }
    return ITEM[q.shift()!]
  }

  private spawn(def: ItemDef): Live {
    const root = new Group()
    const jellyGroup = new Group()
    const model = new Group()
    model.add(def.build())
    jellyGroup.add(model)
    root.add(jellyGroup)
    const proxy = new Mesh(new SphereGeometry(1.5, 10, 8), hidden)
    root.add(proxy)
    this.scene.add(root)
    return { def, root, jelly: new Jelly(jellyGroup), model, proxy }
  }

  private open(f: Furniture) {
    this.state = 'opening'
    this.sinceHint = 0
    sfx.click()
    f.jelly.kick(0.35)
    openFurniture(f, this.tw, true)
    const def = this.nextItem(f.id)
    void say([f.name, def.name])

    const l = this.spawn(def)
    this.live = l
    const from = worldOf(f.jelly.g, f.mouth.x, f.mouth.y, f.mouth.z)
    l.root.position.copy(from)
    l.root.scale.setScalar(0.01)
    if (f.id === 'fridge') this.fx.emit(from, '#e8f8ff', { n: 14, speed: 1.4, up: 0.8, g: 0.5, life: 1.1, size: 0.18 })

    this.tw.wait(0.3, () => {
      sfx.slideUp()
      this.fx.sparkle(from, 10)
      const start = from.clone()
      this.tw.add(0.8, (k) => {
        const e = ease.out(k)
        l.root.position.lerpVectors(start, this.spot, e)
        l.root.position.y += Math.sin(k * Math.PI) * 1.8
        l.root.scale.setScalar(0.15 + 0.85 * ease.outBack(k))
        l.root.rotation.y = e * Math.PI * 2
      }, () => {
        l.jelly.kick(-0.6)
        sfx.pop()
        this.fx.sparkle(this.spot, 16)
        this.state = 'present'
        this.quietFor = 0
        this.tw.wait(0.4, () => {
          openFurniture(f, this.tw, false)
          this.tw.wait(0.35, () => { sfx.click(); f.jelly.kick(-0.2) })
        })
      })
    })
  }

  private tapItem() {
    const l = this.live
    if (!l) return
    if (this.state !== 'present') {
      l.jelly.kick(0.25)
      return
    }
    this.state = 'acting'
    l.jelly.kick(-0.4)
    // Turn to face us (three-quarter view), then do its thing.
    const r0 = l.root.rotation.y % (Math.PI * 2)
    const r1 = r0 > Math.PI ? Math.PI * 2 + 0.35 : 0.35
    this.tw.add(0.3, (k) => (l.root.rotation.y = r0 + (r1 - r0) * ease.out(k)), () => {
      void say(l.def.does)
      const dur = l.def.act({ root: l.root, model: l.model, jelly: l.jelly, tw: this.tw, fx: this.fx })
      this.tw.wait(dur + 0.35, () => this.toBasket(l))
    })
  }

  private toBasket(l: Live) {
    this.state = 'toBasket'
    this.live = null
    const slot = this.basketItems.length
    const start = l.root.position.clone()
    const s0 = l.root.scale.x
    const end = this.slotWorld(slot)
    const s1 = 0.36 * this.basket.scale.x
    sfx.whoosh()
    this.tw.add(0.75, (k) => {
      const e = ease.inOut(k)
      l.root.position.lerpVectors(start, end, e)
      l.root.position.y += Math.sin(k * Math.PI) * 1.5
      l.root.scale.setScalar(s0 + (s1 - s0) * e)
    }, () => {
      this.putInBasket(l, true)
      if (this.basketItems.length >= BASKET_FULL) this.tw.wait(0.6, () => this.party())
      else {
        this.state = 'idle'
        this.quietFor = 0
        this.sinceHint = 4
      }
    })
  }

  private slotWorld(i: number) {
    const a = (i / BASKET_FULL) * Math.PI * 2 + 0.4
    return worldOf(this.basketJelly.g, Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.45)
  }

  private putInBasket(l: Live, withJuice: boolean) {
    const i = this.basketItems.length
    const a = (i / BASKET_FULL) * Math.PI * 2 + 0.4
    this.basketJelly.g.add(l.root)
    l.root.position.set(Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.45)
    l.root.scale.setScalar(0.36)
    l.root.rotation.set(0, 0.4 + i * 0.5, 0)
    this.basketItems.push(l)
    this.persist()
    if (withJuice) {
      this.basketJelly.kick(-0.45)
      l.jelly.kick(0.5)
      sfx.note(i)
      this.fx.sparkle(worldOf(l.root), 8)
    }
  }

  private party() {
    this.state = 'party'
    void say(p.letsCount)
    const items = this.basketItems
    items.forEach((l, i) => {
      this.tw.wait(1.3 + i * 0.85, () => {
        const y0 = l.root.position.y
        this.tw.add(0.5, (k) => (l.root.position.y = y0 + Math.sin(k * Math.PI) * 0.9))
        l.jelly.kick(0.6)
        sfx.note(i)
        this.fx.sparkle(worldOf(l.root), 6)
        void say(numberPhrase(i + 1))
      })
    })
    const t = 1.3 + items.length * 0.85 + 0.3
    this.tw.wait(t, () => {
      void say(p.party)
      sfx.tada()
      this.onParty()
      this.furniture.forEach((f, i) => this.tw.wait(i * 0.12, () => {
        f.jelly.kick(0.7)
        this.fx.sparkle(worldOf(f.root, 0, f.hit[1] * 0.9, 0.5), 10)
      }))
      this.basketJelly.kick(0.8)
    })
    // Everything floats away in sparkles, and the basket is ready again.
    this.tw.wait(t + 2.6, () => {
      sfx.slideUp()
      items.forEach((l, i) => this.tw.wait(i * 0.1, () => {
        const y0 = l.root.position.y
        const s0 = l.root.scale.x
        this.tw.add(0.6, (k) => {
          l.root.position.y = y0 + k * 2.5
          l.root.scale.setScalar(s0 * (1 - ease.inOut(k)))
        }, () => {
          this.fx.sparkle(worldOf(l.root), 6)
          l.root.removeFromParent()
          disposeTree(l.root, false) // materials are shared; only geometry belongs to this item
        })
      }))
      this.basketItems = []
      this.persist()
      this.tw.wait(1.2, () => this.changeRoom())
    })
  }

  /** The room button: go to the other room, unless something is mid-animation. */
  goToOtherRoom(): boolean {
    this.quietFor = 0
    if (this.state !== 'idle') return false
    this.changeRoom()
    return true
  }

  /** After a party (or the room button): the furniture flies away and the other room drops in. */
  private changeRoom() {
    this.state = 'intro'
    sfx.slideUp()
    this.furniture.forEach((f, i) => this.tw.wait(i * 0.1, () => {
      const g = f.jelly.g
      f.jelly.kick(0.5)
      this.tw.add(0.5, (k) => (g.position.y = 12 * k * k), () => {
        f.root.removeFromParent()
        const proxy = this.furnitureProxy.get(f)
        if (proxy) this.proxies.delete(proxy)
        this.furnitureProxy.delete(f)
        disposeTree(f.root, false)
      })
    }))
    this.tw.wait(0.95, () => {
      this.furniture = []
      this.roomIdx = (this.roomIdx + 1) % ROOMS.length
      const look = ROOMS[this.roomIdx]
      this.floor.material = toon(look.floor)
      this.rug.material = toon(look.rug)
      this.wall.material = toon(look.wall)
      this.persist()
      this.onRoom(this.roomIdx)
      this.setFurniture()
      this.resize()
      this.intro(look.name)
    })
  }

  // ------------------------------------------------------------ cleanup

  dispose() {
    this.stop()
    this.tw.clear()
    this.resizeObs.disconnect()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointer)
    disposeTree(this.scene)
    this.fx.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}

function disposeTree(root: Object3D, materials = true) {
  const mats = new Set<Material>()
  root.traverse((o) => {
    const m = o as Mesh
    if (m.geometry) m.geometry.dispose()
    if (materials && m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mats.add(mat)
  })
  for (const m of mats) {
    for (const v of Object.values(m)) if (v instanceof Texture) v.dispose()
    m.dispose()
  }
}
