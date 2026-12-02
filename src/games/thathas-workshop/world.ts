/** The long Chennai verandah the machines stand along, opening into a courtyard. */
import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { part, toon } from '../../lib/three-kit'

export const SPACING = 15
const END = 2.5 * SPACING // the verandah ends, the courtyard begins

export function buildWorld() {
  const g = new Group()

  // red-oxide floor, cream walls
  const floor = new Mesh(new BoxGeometry(END + 14, 0.4, 14), toon('#c8644a'))
  floor.position.set((END - 14) / 2, -0.2, 3.8)
  g.add(floor)
  const edge = new Mesh(new BoxGeometry(END + 14, 0.25, 0.3), toon('#a84f39'))
  edge.position.set((END - 14) / 2, -0.12, 10.8)
  g.add(edge)
  const wall = new Mesh(new BoxGeometry(END + 14, 16, 0.4), toon('#fbe7c6'))
  wall.position.set((END - 14) / 2, 8, -3.4)
  const dado = new Mesh(new BoxGeometry(END + 14, 1.0, 0.42), toon('#f4c98f'))
  dado.position.set((END - 14) / 2, 0.5, -3.4)
  g.add(wall, dado)

  // windows with green shutters, between the machines
  for (let i = 0; i < 3; i++) {
    const x = SPACING * (i + 0.5)
    const frame = part(new BoxGeometry(2.0, 2.2, 0.15), '#2e8b57')
    frame.position.set(x, 3.4, -3.15)
    const sky = new Mesh(new BoxGeometry(1.6, 1.8, 0.05), toon('#bfe6ff', 0.3))
    sky.position.set(x, 3.4, -3.05)
    g.add(frame, sky)
    for (let b = -2; b <= 2; b++) {
      const rod = new Mesh(new CylinderGeometry(0.03, 0.03, 1.8, 6), toon('#2a2a2a'))
      rod.position.set(x + b * 0.3, 3.4, -3.0)
      g.add(rod)
    }
    for (const s of [-1, 1]) {
      const shutter = part(new BoxGeometry(0.9, 2.1, 0.08), '#3fae6d')
      shutter.position.set(x + s * 1.5, 3.4, -3.05)
      shutter.rotation.y = s * 0.35
      g.add(shutter)
    }
    // white pillar out front, and a little kolam on the floor
    const pillar = part(new CylinderGeometry(0.32, 0.36, 16, 16), '#fffaf0')
    pillar.position.set(x, 8, -2.2)
    const foot = part(new BoxGeometry(0.9, 0.4, 0.9), '#e8dcc8')
    foot.position.set(x, 0.2, -2.2)
    g.add(pillar, foot)
    g.add(kolam(x, 1.2))
  }

  // the courtyard: compound wall and a coconut tree
  const brick = new Mesh(new BoxGeometry(30, 2.2, 0.5), toon('#d8836a'))
  brick.position.set(END + 14, 1.1, -4.2)
  const coping = new Mesh(new BoxGeometry(30, 0.2, 0.7), toon('#f2e6d6'))
  coping.position.set(END + 14, 2.3, -4.2)
  const endWall = new Mesh(new BoxGeometry(0.4, 16, 4.5), toon('#fbe7c6'))
  endWall.position.set(END, 8, -5.4)
  g.add(brick, coping, endWall)
  g.add(coconutTree(3 * SPACING + 5.5, -2.8))
  g.add(coconutTree(3 * SPACING - 5.2, -3.6, 0.85))
  return g
}

function kolam(x: number, z: number) {
  const k = new Group()
  k.position.set(x, 0.012, z)
  const white = toon('#ffffff')
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (Math.abs(i) + Math.abs(j) > 3) continue
      const dot = new Mesh(new CircleGeometry(0.05, 8), white)
      dot.rotation.x = -Math.PI / 2
      dot.position.set(i * 0.35, 0, j * 0.35)
      k.add(dot)
    }
  for (const r of [0.55, 1.0]) {
    const loop = new Mesh(new TorusGeometry(r, 0.025, 4, 40), white)
    loop.rotation.x = -Math.PI / 2
    k.add(loop)
  }
  for (let i = 0; i < 4; i++) {
    const petal = new Mesh(new TorusGeometry(0.25, 0.025, 4, 20), white)
    petal.rotation.x = -Math.PI / 2
    const a = (i * Math.PI) / 2
    petal.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78)
    k.add(petal)
  }
  return k
}

function coconutTree(x: number, z: number, s = 1) {
  const t = new Group()
  t.position.set(x, 0, z)
  t.scale.setScalar(s)
  let y = 0
  let lean = 0
  for (let i = 0; i < 9; i++) {
    const seg = part(new CylinderGeometry(0.2 - i * 0.008, 0.24 - i * 0.008, 0.85, 10), i % 2 ? '#9a7550' : '#8a6644')
    lean += 0.03
    seg.position.set(lean * i * 0.3, y + 0.42, 0)
    seg.rotation.z = -lean
    t.add(seg)
    y += 0.8
  }
  const top = new Group()
  top.position.set(lean * 9 * 0.3, y, 0)
  for (let i = 0; i < 8; i++) {
    const frond = new Group()
    frond.rotation.y = (i / 8) * Math.PI * 2
    const leaf = part(new ConeGeometry(0.28, 2.6, 4), i % 2 ? '#3f9a3a' : '#4fae4a')
    leaf.scale.z = 0.25
    leaf.rotation.z = -Math.PI / 2 - 0.5
    leaf.position.set(1.15, -0.45, 0)
    frond.add(leaf)
    top.add(frond)
  }
  for (let i = 0; i < 3; i++) {
    const nut = part(new SphereGeometry(0.2, 10, 8), '#5f9a2a')
    const a = (i / 3) * Math.PI * 2
    nut.position.set(Math.cos(a) * 0.22, -0.25, Math.sin(a) * 0.22)
    top.add(nut)
  }
  t.add(top)
  return t
}
