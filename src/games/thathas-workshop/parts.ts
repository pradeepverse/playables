/** Small builders shared by the workshop's machines. */
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three'

const hidden = new MeshBasicMaterial({ visible: false })

export function hitBox(parent: Object3D, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const m = new Mesh(new BoxGeometry(w, h, d), hidden)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

export function hitBall(parent: Object3D, r: number, x = 0, y = 0, z = 0) {
  const m = new Mesh(new SphereGeometry(r, 12, 8), hidden)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

/**
 * X-ray: casings fade to glass (and lose their outline), insides appear.
 * Casings must use their own material (`freshToon`), not the shared `toon()` cache.
 */
export function ghost(casings: Mesh[], insides: Object3D[], on: boolean, opacity = 0.2) {
  for (const c of casings) {
    const mat = c.material as MeshToonMaterial
    if (mat.transparent !== true) {
      mat.transparent = true
      mat.needsUpdate = true
    }
    mat.opacity = on ? opacity : 1
    mat.depthWrite = !on
    for (const ch of c.children) if ((ch as Mesh).material instanceof ShaderMaterial) ch.visible = !on
  }
  for (const i of insides) i.visible = on
}

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const clamp01 = (k: number) => Math.max(0, Math.min(1, k))

/** Arc an object from where it is to `to` (parent-local), with a hop in the middle. */
export function hopTo(
  tw: { add: (d: number, fn: (k: number) => void, done?: () => void) => void },
  o: Object3D,
  to: Vector3,
  { dur = 0.6, height = 1, done }: { dur?: number; height?: number; done?: () => void } = {},
) {
  const from = o.position.clone()
  tw.add(
    dur,
    (k) => {
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      o.position.lerpVectors(from, to, e)
      o.position.y += Math.sin(Math.PI * k) * height
    },
    done,
  )
}
