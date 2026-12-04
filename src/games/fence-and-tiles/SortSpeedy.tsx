import { useEffect, useMemo, useState } from 'react'
import Confetti from '../../components/Confetti'
import { phrases, type Phrase } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { shuffle } from '../../lib/random'
import Board, { TILE_COLORS, type Tile } from './Board'
import { AreaIcon, BigButton, Choices, Label, Meter, P, PerimIcon, Stage, num, useNarrator } from './kit'
import { choicesFor, key, rect, rectSides } from './shapes'

export type Kind = 'perim' | 'area'
export type Scene = { id: string; pic: string; kind: Kind }

export const SCENES: Scene[] = [
  { id: 's_fence', pic: '🐄🌾', kind: 'perim' },
  { id: 's_carpet', pic: '🛋️', kind: 'area' },
  { id: 's_frame', pic: '🖼️', kind: 'perim' },
  { id: 's_paint', pic: '🎨🧱', kind: 'area' },
  { id: 's_lace', pic: '🎂', kind: 'perim' },
  { id: 's_grass', pic: '⚽🌱', kind: 'area' },
  { id: 's_run', pic: '🏃🏟️', kind: 'perim' },
  { id: 's_pizza', pic: '🍕', kind: 'area' },
  { id: 's_lights', pic: '🪟✨', kind: 'perim' },
  { id: 's_cloth', pic: '🍽️', kind: 'area' },
]

/** Two big picture buttons: perimeter (around the edge) or area (covers the inside). */
export function KindButtons({ onPick, off }: { onPick: (k: Kind) => void; off: Kind[] }) {
  return (
    <div className="ft-kinds">
      <button className={`ft-kind ft-kind--perim${off.includes('perim') ? ' ft-choice--off ft-wobble' : ''}`} onClick={() => onPick('perim')}>
        <PerimIcon size={56} />
        <b>
          <Label p={P.perimeter} />
        </b>
        <small>
          <Label p={P.aroundEdge} />
        </small>
      </button>
      <button className={`ft-kind ft-kind--area${off.includes('area') ? ' ft-choice--off ft-wobble' : ''}`} onClick={() => onPick('area')}>
        <AreaIcon size={56} />
        <b>
          <Label p={P.area} />
        </b>
        <small>
          <Label p={P.coverInside} />
        </small>
      </button>
    </div>
  )
}

/** Chapter 3: real-life sorting, perimeter or area? */
export function SortChapter({ onDone }: { onDone: () => void }) {
  const n = useNarrator()
  const order = useMemo(() => shuffle(SCENES), [])
  const [i, setI] = useState(0)
  const [off, setOff] = useState<Kind[]>([])
  const [solved, setSolved] = useState(false)
  const [party, setParty] = useState(0)
  const scene = order[i]

  useEffect(() => {
    void (async () => {
      if (i === 0 && !(await n.tell(P.c3Intro))) return
      await n.tell([P[scene.id], P.askKind])
    })()
  }, [i])

  const pick = (k: Kind) => {
    if (solved || off.includes(k)) return
    if (k === scene.kind) {
      sfx.chime()
      setSolved(true)
      n.setMood('celebrating')
      if (i === order.length - 1) setParty((x) => x + 1)
      void n.tell(k === 'perim' ? P.yesPerim : P.yesArea)
    } else {
      sfx.boing()
      setOff([...off, k])
      void n.tell(scene.kind === 'perim' ? P.noPerim : P.noArea)
    }
  }

  const next = () => {
    if (i === order.length - 1) return onDone()
    setI(i + 1)
    setOff([])
    setSolved(false)
    n.setMood('happy')
  }

  return (
    <Stage
      title={P.c3Title}
      bubble={n.bubble}
      mood={n.mood}
      board={
        <div className={`ft-scene${solved ? ` ft-scene--${scene.kind}` : ''}`} key={scene.id}>
          <div className="ft-scene__pic">{scene.pic}</div>
          <div className="ft-scene__text">
            <Label p={P[scene.id]} />
          </div>
          <div className="ft-dots">
            {order.map((s, j) => (
              <span key={s.id} className={j < i || (j === i && solved) ? 'on' : ''} />
            ))}
          </div>
        </div>
      }
      panel={
        <>
          {party > 0 && <Confetti burst={party} />}
          <KindButtons onPick={pick} off={off} />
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

type Q = { w: number; h: number; kind: Kind }
const QUESTIONS: Q[] = [
  { w: 4, h: 3, kind: 'area' },
  { w: 6, h: 2, kind: 'perim' },
  { w: 4, h: 4, kind: 'area' },
  { w: 5, h: 2, kind: 'perim' },
]

const rowTiles = (w: number, rows: number): Record<string, Tile> => {
  const t: Record<string, Tile> = {}
  for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) t[key(x, y)] = { c: TILE_COLORS[y % TILE_COLORS.length], n: y * w + x + 1 }
  return t
}

/**
 * The two rectangle shortcuts as an animated, narrated lesson. Shared by
 * chapter 4 and the final challenge's "show me".
 */
export function useRectDemo(n: ReturnType<typeof useNarrator>) {
  const [tiles, setTiles] = useState<Record<string, Tile>>({})
  const [lit, setLit] = useState(-1)
  const [sum, setSum] = useState<string>('')

  const area = async (w: number, h: number) => {
    setSum('')
    setLit(-1)
    setTiles({})
    for (let x = 0; x < w; x++) {
      setTiles((t) => ({ ...t, [key(x, 0)]: { c: TILE_COLORS[0], n: x + 1 } }))
      sfx.note(x)
      await n.wait(260)
    }
    if (!(await n.tell([P.tilesInRow, num(w)]))) return false
    setTiles(rowTiles(w, h))
    sfx.whoosh()
    if (!(await n.tell([P.howManyRows, num(h)]))) return false
    if (!(await n.tell(P.countByRows))) return false
    const parts: number[] = []
    for (let r = 1; r <= h; r++) {
      setTiles(rowTiles(w, r))
      parts.push(w * r)
      setSum(parts.join(', '))
      sfx.note(r + 2)
      if (!(await n.talk(num(w * r)))) return false
    }
    setTiles(rowTiles(w, h))
    sfx.fanfare()
    return n.tell([P.areaIs, num(w * h), P.squareUnits])
  }

  const perim = async (w: number, h: number) => {
    setTiles({})
    setSum('')
    if (!(await n.tell(P.c4Sides))) return false
    const sides = rectSides(w, h)
    const shown: number[] = []
    for (let i = 0; i < 4; i++) {
      setLit(i)
      shown.push(sides[i])
      setSum(shown.join(' + '))
      sfx.note(i * 2)
      if (!(await n.talk(i === 0 ? num(sides[i]) : [P.plus, num(sides[i])]))) return false
    }
    setLit(-1)
    const total = 2 * (w + h)
    setSum(`${shown.join(' + ')} = ${total}`)
    sfx.fanfare()
    if (!(await n.talk([P.equals, num(total)]))) return false
    return n.tell([P.perimIs, num(total), P.units])
  }

  const reset = () => {
    setTiles({})
    setLit(-1)
    setSum('')
  }
  return { tiles, lit, sum, area, perim, reset, setTiles }
}

/** Chapter 4: count by rows (area) and add the four sides (perimeter). */
export function SpeedyChapter({ onDone }: { onDone: () => void }) {
  const n = useNarrator()
  const demo = useRectDemo(n)
  // -1 = the 5×3 lesson; 0.. = questions
  const [qi, setQi] = useState(-1)
  const [stage, setStage] = useState<'lesson' | 'ask' | 'busy' | 'solved'>('busy')
  const [party, setParty] = useState(0)
  const q: Q = qi < 0 ? { w: 5, h: 3, kind: 'area' } : QUESTIONS[qi]
  const areaV = q.w * q.h
  const perimV = 2 * (q.w + q.h)
  const right = q.kind === 'area' ? areaV : perimV

  useEffect(() => {
    void (async () => {
      if (!(await n.tell(P.c4Intro))) return
      if (!(await demo.area(5, 3))) return
      if (!(await n.tell(P.rowsFaster))) return
      if (!(await demo.perim(5, 3))) return
      setStage('lesson')
    })()
  }, [])

  const goQ = (i: number) => {
    if (i >= QUESTIONS.length) return onDone()
    demo.reset()
    setQi(i)
    setStage('ask')
    n.setMood('happy')
    void n.tell(QUESTIONS[i].kind === 'area' ? P.askArea : P.askPerim)
  }

  const show = async () => {
    setStage('busy')
    if (!(await n.tell(P.letsSee))) return
    if (!(await (q.kind === 'area' ? demo.area(q.w, q.h) : demo.perim(q.w, q.h)))) return
    setStage('solved')
  }

  return (
    <Stage
      title={P.c4Title}
      bubble={n.bubble}
      mood={n.mood}
      board={
        <Board
          gridW={q.w}
          gridH={q.h}
          shape={rect(q.w, q.h)}
          walked={stage === 'solved' && q.kind === 'perim' ? perimV : 0}
          edgeNumbers={false}
          tiles={demo.tiles}
          sideLabels={qi >= 0 || demo.lit >= 0 || demo.sum.includes('+') ? [q.w, q.h] : undefined}
          litSide={demo.lit}
        />
      }
      panel={
        <>
          {party > 0 && <Confetti burst={party} />}
          {demo.sum && <div className="ft-sum">{demo.sum}</div>}
          {stage === 'ask' && (
            <>
              <Meter icon={q.kind === 'area' ? <AreaIcon /> : <PerimIcon />} label={q.kind === 'area' ? P.area : P.perimeter} value="?" />
              <Choices
                key={qi}
                options={choicesFor(right, q.kind === 'area' ? perimV : areaV)}
                right={right}
                onRight={() => {
                  setStage('solved')
                  setParty((x) => x + 1)
                  n.setMood('celebrating')
                  if (q.kind === 'area') demo.setTiles(rowTiles(q.w, q.h))
                  void n.tell(
                    q.kind === 'area' ? [phrases.greatJob, P.areaIs, num(right), P.squareUnits] : [phrases.greatJob, P.perimIs, num(right), P.units],
                  )
                }}
                onWrong={() => void show()}
              />
              <BigButton tone="soft" onClick={() => void show()}>
                💡 <Label p={P.showMe} />
              </BigButton>
            </>
          )}
          {(stage === 'lesson' || stage === 'solved') && (
            <BigButton onClick={() => goQ(qi + 1)}>
              <Label p={P.next} /> ➜
            </BigButton>
          )}
        </>
      }
    />
  )
}

export const sceneLine = (s: Scene): Phrase => P[s.id]
