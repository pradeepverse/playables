/** Grid geometry for Fence & Tiles: shapes are sets of unit squares on a grid. */

export type Cell = [number, number]
export type Edge = { x1: number; y1: number; x2: number; y2: number }

export const key = (x: number, y: number) => `${x},${y}`

export function rect(w: number, h: number, ox = 0, oy = 0): Cell[] {
  const out: Cell[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push([ox + x, oy + y])
  return out
}

/** Number of unit edges with a tile on one side only. */
export function perimeter(cells: Cell[]): number {
  const s = new Set(cells.map(([x, y]) => key(x, y)))
  let p = 0
  for (const [x, y] of cells) {
    if (!s.has(key(x, y - 1))) p++
    if (!s.has(key(x + 1, y))) p++
    if (!s.has(key(x, y + 1))) p++
    if (!s.has(key(x - 1, y))) p++
  }
  return p
}

/** True if every tile touches the others side by side (one piece). */
export function connected(cells: Cell[]): boolean {
  if (cells.length === 0) return true
  const s = new Set(cells.map(([x, y]) => key(x, y)))
  const seen = new Set<string>()
  const stack = [cells[0]]
  while (stack.length) {
    const [x, y] = stack.pop()!
    const k = key(x, y)
    if (seen.has(k) || !s.has(k)) continue
    seen.add(k)
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  return seen.size === s.size
}

/**
 * The outline as unit edges in walking order (clockwise on screen), starting
 * at the top-left corner. Shapes here are simple (one piece, no holes, no
 * pinch points), so each corner leads to exactly one next edge.
 */
export function boundary(cells: Cell[]): Edge[] {
  const s = new Set(cells.map(([x, y]) => key(x, y)))
  const edges: Edge[] = []
  for (const [x, y] of cells) {
    if (!s.has(key(x, y - 1))) edges.push({ x1: x, y1: y, x2: x + 1, y2: y })
    if (!s.has(key(x + 1, y))) edges.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1 })
    if (!s.has(key(x, y + 1))) edges.push({ x1: x + 1, y1: y + 1, x2: x, y2: y + 1 })
    if (!s.has(key(x - 1, y))) edges.push({ x1: x, y1: y + 1, x2: x, y2: y })
  }
  if (edges.length === 0) return []
  const from = new Map<string, Edge>()
  edges.forEach((e) => from.set(key(e.x1, e.y1), e))
  // Start at the top edge of the top-left tile.
  let start = edges[0]
  for (const e of edges)
    if (e.y1 === e.y2 && e.x2 > e.x1 && (e.y1 < start.y1 || (e.y1 === start.y1 && e.x1 < start.x1)) ) start = e
  if (!(start.y1 === start.y2 && start.x2 > start.x1)) start = edges[0]
  const out: Edge[] = [start]
  let cur = start
  for (let i = 0; i < edges.length; i++) {
    const next = from.get(key(cur.x2, cur.y2))
    if (!next || next === start) break
    out.push(next)
    cur = next
  }
  return out
}

/** Side groups of a w×h rectangle for the "add the sides" shortcut. */
export const rectSides = (w: number, h: number) => [w, h, w, h]

/** Three wrong-but-plausible answers around `right`, including a "mix-up" value if given. */
export function choicesFor(right: number, mixUp?: number): number[] {
  const set = new Set<number>([right])
  if (mixUp && mixUp !== right) set.add(mixUp)
  for (const d of [2, -2, 1, -1, 4, 3]) {
    if (set.size >= 3) break
    const v = right + d
    if (v > 0) set.add(v)
  }
  return [...set].sort((a, b) => a - b)
}

// ---------- the gardens used in the lessons ----------

export const GARDEN_A = rect(3, 2) // perimeter 10, area 6
export const GARDEN_L: Cell[] = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] // perimeter 12, area 5
export const GARDEN_BIG = rect(4, 3) // perimeter 14, area 12
export const GARDEN_PLUS: Cell[] = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]] // perimeter 12, area 5
export const GARDEN_T: Cell[] = [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1]] // perimeter 12, area 6
export const GARDEN_STEP: Cell[] = [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 2]] // perimeter 12, area 6
export const GARDEN_Z: Cell[] = [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]] // perimeter 12, area 5
export const GARDEN_U: Cell[] = [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]] // perimeter 12, area 5

export function bounds(cells: Cell[]) {
  let w = 1
  let h = 1
  for (const [x, y] of cells) {
    w = Math.max(w, x + 1)
    h = Math.max(h, y + 1)
  }
  return { w, h }
}

/** Every outline edge, unordered (for shapes that may have holes or several pieces). */
export function edgesOf(cells: Cell[]): Edge[] {
  const s = new Set(cells.map(([x, y]) => key(x, y)))
  const edges: Edge[] = []
  for (const [x, y] of cells) {
    if (!s.has(key(x, y - 1))) edges.push({ x1: x, y1: y, x2: x + 1, y2: y })
    if (!s.has(key(x + 1, y))) edges.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1 })
    if (!s.has(key(x, y + 1))) edges.push({ x1: x + 1, y1: y + 1, x2: x, y2: y + 1 })
    if (!s.has(key(x - 1, y))) edges.push({ x1: x, y1: y + 1, x2: x, y2: y })
  }
  return edges
}
