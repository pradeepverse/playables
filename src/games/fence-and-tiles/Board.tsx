import type { ReactNode } from 'react'
import { boundary, edgesOf, key, type Cell, type Edge } from './shapes'

export type Tile = { c: string; n?: number }

export const TILE_COLORS = ['#ff6b8b', '#ffb84d', '#ffe14d', '#6fd66f', '#4dc3ff', '#9b7bff', '#ff8ad8', '#3ee0c0']

/**
 * The garden grid, drawn in SVG with one grid square = 1 unit.
 * Shows a plot (`shape`), placed tiles, a fence walked part-way round, the
 * ladybug, side-length labels, and tap targets for cells and the next edge.
 */
export default function Board({
  gridW,
  gridH,
  shape,
  tiles = {},
  walked = 0,
  showNext = false,
  onEdgeTap,
  onCellTap,
  tapAnywhere = false,
  fenceAround,
  bug = false,
  sideLabels,
  litSide = -1,
  edgeNumbers = true,
  children,
}: {
  gridW: number
  gridH: number
  /** The garden plot: drawn as soil with a dashed outline. */
  shape?: Cell[]
  tiles?: Record<string, Tile>
  /** How many outline edges (in walking order) have a fence. */
  walked?: number
  /** Glow the next edge to walk, and make it tappable. */
  showNext?: boolean
  onEdgeTap?: () => void
  onCellTap?: (x: number, y: number) => void
  /** Cells outside `shape` are tappable too (free building). */
  tapAnywhere?: boolean
  /** Draw a complete fence around these cells (any shape). */
  fenceAround?: Cell[]
  bug?: boolean
  /** Label the sides of a w×h rectangle at the origin. */
  sideLabels?: [number, number]
  litSide?: number
  edgeNumbers?: boolean
  children?: ReactNode
}) {
  const plot = shape ? new Set(shape.map(([x, y]) => key(x, y))) : null
  const path = shape ? boundary(shape) : []
  const done = path.slice(0, walked)
  const next = showNext && walked < path.length ? path[walked] : null
  const at = walked === 0 ? path[0] && { x: path[0].x1, y: path[0].y1 } : path[walked - 1] && { x: path[walked - 1].x2, y: path[walked - 1].y2 }
  const pad = 0.75

  const cells: Cell[] = []
  for (let y = 0; y < gridH; y++) for (let x = 0; x < gridW; x++) cells.push([x, y])

  return (
    <svg
      className="ft-board"
      viewBox={`${-pad} ${-pad} ${gridW + pad * 2} ${gridH + pad * 2}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* grass + grid */}
      <rect x={-pad} y={-pad} width={gridW + pad * 2} height={gridH + pad * 2} rx={0.5} className="ft-board__grass" />
      {cells.map(([x, y]) => {
        const k = key(x, y)
        const inPlot = plot?.has(k)
        const tappable = !!onCellTap && (tapAnywhere || inPlot)
        return (
          <rect
            key={k}
            x={x + 0.04}
            y={y + 0.04}
            width={0.92}
            height={0.92}
            rx={0.12}
            className={`ft-cell${inPlot ? ' ft-cell--plot' : ''}${tappable ? ' ft-cell--tap' : ''}`}
            onPointerDown={tappable ? () => onCellTap!(x, y) : undefined}
          />
        )
      })}

      {/* tiles */}
      {Object.entries(tiles).map(([k, t]) => {
        const [x, y] = k.split(',').map(Number)
        return (
          <g key={k} className="ft-tile" style={{ transformOrigin: `${x + 0.5}px ${y + 0.5}px` }} pointerEvents="none">
            <rect x={x + 0.07} y={y + 0.07} width={0.86} height={0.86} rx={0.14} fill={t.c} />
            <rect x={x + 0.16} y={y + 0.14} width={0.5} height={0.16} rx={0.08} fill="#fff7" />
            {t.n !== undefined && (
              <text x={x + 0.5} y={y + 0.62} className="ft-tile__n">
                {t.n}
              </text>
            )}
          </g>
        )
      })}

      {/* the plot's dashed outline, still to be fenced */}
      {path.slice(walked).map((e, i) => (
        <line key={`d${i}`} {...xy(e)} className="ft-dash" />
      ))}

      {/* fence walked so far */}
      {done.map((e, i) => (
        <Fence key={`f${i}`} e={e} n={edgeNumbers ? i + 1 : undefined} />
      ))}
      {fenceAround && edgesOf(fenceAround).map((e, i) => <Fence key={`a${i}`} e={e} />)}

      {/* next edge to walk */}
      {next && (
        <g onPointerDown={onEdgeTap} className="ft-next">
          <line {...xy(next)} className="ft-next__glow" />
          <line {...xy(next)} className="ft-next__hit" />
        </g>
      )}

      {sideLabels && <SideLabels w={sideLabels[0]} h={sideLabels[1]} lit={litSide} />}

      {bug && at && (
        <g className="ft-bug" style={{ transform: `translate(${at.x}px, ${at.y}px)` }} pointerEvents="none">
          <text className="ft-bug__emoji" y={0.2}>
            🐞
          </text>
        </g>
      )}
      {children}
    </svg>
  )
}

const xy = (e: Edge) => ({ x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 })

function Fence({ e, n }: { e: Edge; n?: number }) {
  // Outward normal (outline runs clockwise on screen).
  const nx = e.y2 - e.y1
  const ny = -(e.x2 - e.x1)
  const mx = (e.x1 + e.x2) / 2 + nx * 0.34
  const my = (e.y1 + e.y2) / 2 + ny * 0.34
  return (
    <g className="ft-fence" pointerEvents="none">
      <line {...xy(e)} className="ft-fence__rail" />
      <circle cx={e.x1} cy={e.y1} r={0.09} className="ft-fence__post" />
      <circle cx={e.x2} cy={e.y2} r={0.09} className="ft-fence__post" />
      {n !== undefined && (
        <text x={mx} y={my + 0.1} className="ft-fence__n">
          {n}
        </text>
      )}
    </g>
  )
}

function SideLabels({ w, h, lit }: { w: number; h: number; lit: number }) {
  const spots: [number, number, number][] = [
    [w / 2, -0.38, w],
    [w + 0.42, h / 2 + 0.12, h],
    [w / 2, h + 0.58, w],
    [-0.42, h / 2 + 0.12, h],
  ]
  const lines: Edge[] = [
    { x1: 0, y1: 0, x2: w, y2: 0 },
    { x1: w, y1: 0, x2: w, y2: h },
    { x1: w, y1: h, x2: 0, y2: h },
    { x1: 0, y1: h, x2: 0, y2: 0 },
  ]
  return (
    <g pointerEvents="none">
      {lines.map((e, i) => (
        <line key={`l${i}`} {...xy(e)} className={`ft-side${lit === i ? ' ft-side--lit' : ''}`} />
      ))}
      {spots.map(([x, y, v], i) => (
        <text key={i} x={x} y={y} className={`ft-side__n${lit === i ? ' ft-side__n--lit' : ''}`}>
          {v}
        </text>
      ))}
    </g>
  )
}
