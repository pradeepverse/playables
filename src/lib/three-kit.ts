/**
 * Tiny 3D toolkit shared by the three.js games: toy-like toon materials with outlines,
 * blob shadows, tweens, squash-and-stretch springs and a particle pool.
 * Everything is built from primitives, so there are no model files to load.
 */
import {
  BackSide,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  Object3D,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  Vector3,
} from 'three'

// ---------- materials ----------

let gradient: DataTexture | null = null
function gradientMap() {
  if (!gradient) {
    gradient = new DataTexture(new Uint8Array([110, 190, 255]), 3, 1, RedFormat)
    gradient.minFilter = gradient.magFilter = NearestFilter
    gradient.needsUpdate = true
  }
  return gradient
}

const toonCache = new Map<string, MeshToonMaterial>()
/** Shared soft toon material. `glow` adds a little self-light (fridge light, sun). */
export function toon(color: string | number, glow = 0): MeshToonMaterial {
  const key = `${color}|${glow}`
  let m = toonCache.get(key)
  if (!m) {
    m = new MeshToonMaterial({ color, gradientMap: gradientMap() })
    if (glow) m.emissive = new Color(color).multiplyScalar(glow)
    toonCache.set(key, m)
  }
  return m
}

/** An unshared toon material, for parts whose look changes on their own (e.g. fading to see inside). */
export function freshToon(color: string | number): MeshToonMaterial {
  return new MeshToonMaterial({ color, gradientMap: gradientMap() })
}

let vcMat: MeshToonMaterial | null = null
/** Toon material that uses the geometry's vertex colours (striped ball, umbrella). */
export function toonVC() {
  return (vcMat ??= new MeshToonMaterial({ vertexColors: true, gradientMap: gradientMap() }))
}

let outlineMat: ShaderMaterial | null = null
/** Inverted-hull outline: the same geometry pushed out along its normals, back faces only. */
function outline() {
  return (outlineMat ??= new ShaderMaterial({
    uniforms: { color: { value: new Color('#4a3550') }, thickness: { value: 0.035 } },
    vertexShader: `uniform float thickness;
      void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * thickness, 1.0); }`,
    fragmentShader: `uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }`,
    side: BackSide,
  }))
}

/** A toon mesh with an outline. Returns the mesh; position/rotate/scale it as usual. */
export function part(
  geo: BufferGeometry,
  color: string | number | 'vc' | Material,
  { line = true, glow = 0 }: { line?: boolean; glow?: number } = {},
): Mesh {
  const mat = color instanceof Material ? color : color === 'vc' ? toonVC() : toon(color, glow)
  const m = new Mesh(geo, mat)
  if (line) m.add(new Mesh(geo, outline()))
  return m
}

/** Paint a geometry with vertex colours picked by a function of each vertex position. */
export function paint(geo: BufferGeometry, pick: (x: number, y: number, z: number) => string) {
  const pos = geo.getAttribute('position')
  const cols = new Float32Array(pos.count * 3)
  const c = new Color()
  for (let i = 0; i < pos.count; i++) {
    c.set(pick(pos.getX(i), pos.getY(i), pos.getZ(i)))
    cols.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new Float32BufferAttribute(cols, 3))
  return geo
}

let blobTex: CanvasTexture | null = null
/** Soft round shadow on the floor: cheaper and softer than real shadow maps. */
export function blobShadow(w: number, d = w, opacity = 0.28): Mesh {
  if (!blobTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(60,30,40,1)')
    r.addColorStop(1, 'rgba(60,30,40,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
    blobTex = new CanvasTexture(c)
  }
  const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.01
  m.renderOrder = 1
  return m
}

// ---------- motion ----------

export const ease = {
  out: (k: number) => 1 - (1 - k) ** 3,
  inOut: (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  outBack: (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2,
  linear: (k: number) => k,
}

type Tween = { t: number; dur: number; fn: (k: number) => void; done?: () => void }

/** Frame-driven tweens and waits, so nothing fires after the game is gone. */
export class Tweens {
  private list: Tween[] = []
  add(dur: number, fn: (k: number) => void, done?: () => void) {
    this.list.push({ t: 0, dur: Math.max(dur, 0.0001), fn, done })
  }
  wait(dur: number, done: () => void) {
    this.add(dur, () => {}, done)
  }
  update(dt: number) {
    const now = this.list
    this.list = []
    const keep: Tween[] = []
    for (const tw of now) {
      tw.t += dt
      const k = Math.min(1, tw.t / tw.dur)
      tw.fn(k)
      if (k >= 1) tw.done?.()
      else keep.push(tw)
    }
    this.list = keep.concat(this.list) // tweens added during callbacks start next frame
  }
  clear() {
    this.list = []
  }
}

/** Squash-and-stretch spring on a group's scale. kick(+) stretches, kick(−) squashes. */
export class Jelly {
  s = 0
  v = 0
  base = 1
  constructor(public g: Object3D) {}
  kick(a: number) {
    this.v += a * 12
  }
  update(dt: number) {
    for (let i = 0; i < 2; i++) {
      const h = dt / 2
      this.v += (-260 * this.s - 9 * this.v) * h
      this.s += this.v * h
    }
    const y = 1 + this.s
    const xz = 1 / Math.sqrt(Math.max(0.3, y))
    this.g.scale.set(xz * this.base, y * this.base, xz * this.base)
  }
}

// ---------- particles ----------

type P = { m: Mesh; v: Vector3; g: number; life: number; age: number; size: number }

/** Pool of little shapes for sparkles, crumbs, drips, rain and steam. */
export class Particles {
  private pool: P[] = []
  private geo = new IcosahedronGeometry(1, 0)
  private mats = new Map<string, MeshBasicMaterial>()
  constructor(private parent: Object3D) {}

  emit(at: Vector3, color: string, { n = 10, speed = 3, up = 2, g = -9, life = 0.8, size = 0.09, spread }: {
    n?: number; speed?: number; up?: number; g?: number; life?: number; size?: number; spread?: Vector3
  } = {}) {
    let mat = this.mats.get(color)
    if (!mat) this.mats.set(color, (mat = new MeshBasicMaterial({ color })))
    for (let i = 0; i < n; i++) {
      let p = this.pool.find((q) => !q.m.visible)
      if (!p) {
        if (this.pool.length > 140) return
        const m = new Mesh(this.geo, mat)
        this.parent.add(m)
        p = { m, v: new Vector3(), g, life, age: 0, size }
        this.pool.push(p)
      }
      p.m.material = mat
      p.m.visible = true
      p.m.position.copy(at)
      if (spread) p.m.position.add(new Vector3((Math.random() - 0.5) * spread.x, (Math.random() - 0.5) * spread.y, (Math.random() - 0.5) * spread.z))
      const a = Math.random() * Math.PI * 2
      const s = speed * (0.4 + Math.random() * 0.6)
      p.v.set(Math.cos(a) * s, up * (0.5 + Math.random() * 0.8), Math.sin(a) * s)
      p.g = g
      p.life = life * (0.7 + Math.random() * 0.6)
      p.age = 0
      p.size = size * (0.6 + Math.random() * 0.8)
    }
  }

  sparkle(at: Vector3, n = 14) {
    const cols = ['#fff27a', '#ff9ad5', '#9ee7ff', '#b8ff9e', '#ffffff']
    for (const c of cols) this.emit(at, c, { n: Math.ceil(n / cols.length), speed: 3.2, up: 3, g: -5, life: 0.7, size: 0.08 })
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.m.visible) continue
      p.age += dt
      if (p.age >= p.life) {
        p.m.visible = false
        continue
      }
      p.v.y += p.g * dt
      p.m.position.addScaledVector(p.v, dt)
      if (p.m.position.y < 0.03 && p.g < 0) {
        p.m.position.y = 0.03
        p.v.multiplyScalar(0.3)
        p.v.y = Math.abs(p.v.y)
      }
      p.m.scale.setScalar(p.size * (1 - (p.age / p.life) ** 2))
      p.m.rotation.x += dt * 6
      p.m.rotation.y += dt * 4
    }
  }

  dispose() {
    this.geo.dispose()
    this.mats.forEach((m) => m.dispose())
  }
}

/** World position of a local point on an object. */
export function worldOf(o: Object3D, x = 0, y = 0, z = 0) {
  o.updateWorldMatrix(true, false)
  return o.localToWorld(new Vector3(x, y, z))
}

