import { useEffect, useState } from 'react'
import Confetti from '../../components/Confetti'
import Critter from '../../components/Critter'
import { phrases } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import Board, { TILE_COLORS, type Tile } from './Board'
import { AreaIcon, BigButton, Label, Meter, P, PerimIcon, Stage, num, useNarrator } from './kit'
import { connected, key, perimeter, rect, type Cell } from './shapes'

type Mission = { line: string; a?: number; per?: number }
const MISSIONS: Mission[] = [
  { line: 'm_area5', a: 5 },
  { line: 'm_perim10', per: 10 },
  { line: 'm_a4p8', a: 4, per: 8 },
  { line: 'm_a4p10', a: 4, per: 10 },
  { line: 'm_a6p14', a: 6, per: 14 },
]

const cellsOf = (t: Record<string, Tile>): Cell[] => Object.keys(t).map((k) => k.split(',').map(Number) as Cell)

/** Chapter 5: free building with live area and perimeter, and missions. */
export function BuildChapter({ onDone }: { onDone: () => void }) {
  const n = useNarrator()
  const [tiles, setTiles] = useState<Record<string, Tile>>({})
  const [mi, setMi] = useState(0)
  const [solved, setSolved] = useState(false)
  const [delta, setDelta] = useState<{ a: string; p: string }>({ a: '', p: '' })
  const [party, setParty] = useState(0)
  const [warned, setWarned] = useState(false)
  const m = MISSIONS[mi]
  const cells = cellsOf(tiles)
  const area = cells.length
  const per = perimeter(cells)
  const oneP = connected(cells)

  useEffect(() => {
    void (async () => {
      if (mi === 0 && !(await n.tell(P.c5Intro))) return
      await n.tell(P[m.line])
    })()
  }, [mi])

  const toggle = (x: number, y: number) => {
    if (solved) return
    const k = key(x, y)
    const next = { ...tiles }
    if (next[k]) {
      delete next[k]
      sfx.click()
    } else {
      next[k] = { c: TILE_COLORS[(x + y * 3) % TILE_COLORS.length] }
      sfx.pop()
    }
    const c2 = cellsOf(next)
    const a2 = c2.length
    const p2 = perimeter(c2)
    const sign = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '+0')
    setDelta({ a: sign(a2 - area), p: sign(p2 - per) })
    setTiles(next)
    const ok = a2 > 0 && (m.a === undefined || m.a === a2) && (m.per === undefined || m.per === p2)
    if (ok && connected(c2)) {
      setSolved(true)
      setParty((v) => v + 1)
      sfx.fanfare()
      n.setMood('celebrating')
      const line = [phrases.greatJob, P.areaIs, num(a2), P.squareUnits, P.perimIs, num(p2), P.units]
      void n.tell(mi === 3 ? [...line, P.c5Insight] : line)
    } else if (ok && !warned) {
      setWarned(true)
      void n.tell(P.keepTouching)
    }
  }

  const next = () => {
    if (mi === MISSIONS.length - 1) return onDone()
    setSolved(false)
    n.setMood('happy')
    setMi(mi + 1)
  }

  const target = (v: number | undefined, have: number) =>
    v === undefined ? null : <span className={have === v ? 'ft-target ft-target--ok' : 'ft-target'}>{v}</span>

  return (
    <Stage
      title={P.c5Title}
      bubble={n.bubble}
      mood={n.mood}
      board={<Board gridW={7} gridH={5} tiles={tiles} onCellTap={toggle} tapAnywhere fenceAround={cells} />}
      panel={
        <>
          {party > 0 && <Confetti burst={party} pieces={['🌷', '🌻', '⭐', '🐝']} />}
          <div className="ft-mission">
            <span>🎯</span>
            {m.a !== undefined && (
              <>
                <AreaIcon size={30} /> {target(m.a, area)}
              </>
            )}
            {m.per !== undefined && (
              <>
                <PerimIcon size={30} /> {target(m.per, per)}
              </>
            )}
          </div>
          <Meter icon={<AreaIcon />} label={P.area} value={area} delta={delta.a} hot={solved} />
          <Meter icon={<PerimIcon />} label={P.perimeter} value={per} delta={delta.p} hot={solved} />
          {!oneP && (
            <div className="ft-note">
              ✋ <Label p={P.keepTouching} />
            </div>
          )}
          {solved ? (
            <BigButton onClick={next}>
              <Label p={P.next} /> ➜
            </BigButton>
          ) : (
            <BigButton
              tone="soft"
              onClick={() => {
                setTiles({})
                setDelta({ a: '', p: '' })
                sfx.whoosh()
              }}
            >
              🧽 <Label p={P.clear} />
            </BigButton>
          )}
        </>
      }
    />
  )
}

type Opt = [number, number]
const PART1: Opt[] = [
  [1, 5],
  [2, 4],
  [3, 3],
  [4, 2],
  [5, 1],
]
const PICK1: Opt[] = [
  [1, 5],
  [2, 4],
  [3, 3],
]
const PART2: Opt[] = [
  [12, 1],
  [6, 2],
  [4, 3],
]

const grass = (w: number, h: number): Record<string, Tile> =>
  Object.fromEntries(rect(w, h).map(([x, y], i) => [key(x, y), { c: (x + y) % 2 ? '#8ee07a' : '#a8ec8f', n: i + 1 }]))

/** Chapter 6: fixed fence → which area is biggest; fixed area → which fence is shortest. */
export function PenChapter({ onDone }: { onDone: () => void }) {
  const n = useNarrator()
  const [part, setPart] = useState<1 | 2>(1)
  const [i, setI] = useState(0)
  const [tried, setTried] = useState<Set<number>>(new Set([0]))
  const [picking, setPicking] = useState(false)
  const [off, setOff] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [party, setParty] = useState(0)
  const opts = part === 1 ? PART1 : PART2
  const [w, h] = opts[i]
  const area = w * h
  const per = 2 * (w + h)

  useEffect(() => {
    void n.tell(part === 1 ? P.c6Intro : P.c6Part2)
  }, [part])

  const move = (d: number) => {
    const j = i + d
    if (j < 0 || j >= opts.length || picking) {
      sfx.boing()
      return
    }
    setI(j)
    const t = new Set(tried)
    t.add(j)
    setTried(t)
    sfx.slideUp()
    const [w2, h2] = opts[j]
    void n.talk(part === 1 ? [P.areaIs, num(w2 * h2), P.squareUnits] : [P.perimIs, num(2 * (w2 + h2)), P.units])
  }

  const ready = tried.size >= 3
  const startPick = () => {
    if (!ready) {
      void n.tell(P.tryMore)
      return
    }
    setPicking(true)
    setOff([])
    void n.tell(part === 1 ? P.c6Pick : P.c6Pick2)
  }

  const cards = part === 1 ? PICK1 : PART2
  const best = 2 // the squarest shape, in both parts
  const pick = (j: number) => {
    if (solved) return
    if (j === best) {
      sfx.chime()
      setSolved(true)
      setParty((v) => v + 1)
      n.setMood('celebrating')
      const idx = opts.findIndex(([a, b]) => a === cards[j][0] && b === cards[j][1])
      setI(idx)
      void (async () => {
        if (!(await n.tell(part === 1 ? P.c6Yes : P.c6Yes2))) return
        if (part === 2) await n.tell(P.c6Big)
      })()
    } else {
      sfx.boing()
      setOff([...off, j])
      void n.tell(part === 1 ? P.c6No : P.c6No2)
    }
  }

  const next = () => {
    if (part === 2) return onDone()
    setPart(2)
    setI(0)
    setTried(new Set([0]))
    setPicking(false)
    setSolved(false)
    n.setMood('happy')
  }

  return (
    <Stage
      title={P.c6Title}
      bubble={n.bubble}
      mood={n.mood}
      board={
        <Board gridW={part === 1 ? 5 : 12} gridH={part === 1 ? 5 : 3} tiles={grass(w, h)} fenceAround={rect(w, h)}>
          <text x={w / 2} y={h / 2 + 0.25} className="ft-pup">
            🐶
          </text>
        </Board>
      }
      panel={
        <>
          {party > 0 && <Confetti burst={party} pieces={['🐶', '🦴', '⭐', '💛']} />}
          <div className="ft-pen-top">
            <Critter kind="puppy" mood={solved ? 'celebrating' : 'happy'} className="ft-puppy" />
            <div className="ft-dim">
              {w} × {h}
            </div>
          </div>
          <Meter icon={<PerimIcon />} label={P.perimeter} value={per} hot={part === 1} />
          <Meter icon={<AreaIcon />} label={P.area} value={area} hot={part === 2} />
          {!picking ? (
            <>
              <div className="ft-arrows">
                <button className="ft-arrow" onClick={() => move(-1)} aria-label="previous shape">
                  ◀
                </button>
                <button className="ft-arrow" onClick={() => move(1)} aria-label="next shape">
                  ▶
                </button>
              </div>
              <BigButton tone={ready ? 'go' : 'soft'} onClick={startPick}>
                🏆 <Label p={P.pickBest} /> {Math.min(tried.size, 3)}/3
              </BigButton>
            </>
          ) : (
            <div className="ft-cards">
              {cards.map(([cw, ch], j) => (
                <button key={j} className={`ft-card${off.includes(j) ? ' ft-choice--off ft-wobble' : ''}${solved && j === best ? ' ft-card--win' : ''}`} onClick={() => pick(j)}>
                  <span className="ft-card__shape" style={{ aspectRatio: `${cw} / ${ch}` }} />
                  <b>
                    {cw} × {ch}
                  </b>
                  <small>
                    {part === 1 ? '🟩' : '🧱'} {part === 1 ? cw * ch : 2 * (cw + ch)}
                  </small>
                </button>
              ))}
            </div>
          )}
          {solved && (
            <BigButton onClick={next}>
              <Label p={P.next} /> ➜
            </BigButton>
          )}
        </>
      }
    />
  )
}
