import { useEffect, useState } from 'react'
import Confetti from '../../components/Confetti'
import { phrases } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import Board, { TILE_COLORS, type Tile } from './Board'
import { AreaIcon, BigButton, Choices, Label, Meter, P, PerimIcon, Stage, num, useNarrator } from './kit'
import { KindButtons, SCENES, useRectDemo, type Kind, type Scene } from './SortSpeedy'
import { GARDEN_STEP, GARDEN_T, GARDEN_U, boundary, bounds, choicesFor, key, perimeter, rect, type Cell } from './shapes'

type FQ = { kind: Kind; cells: Cell[]; rect?: [number, number] } | { scene: Scene }

const sc = (id: string) => ({ scene: SCENES.find((s) => s.id === id)! })
const QS: FQ[] = [
  { kind: 'perim', cells: GARDEN_T },
  { kind: 'area', cells: GARDEN_STEP },
  sc('s_frame'),
  { kind: 'area', cells: rect(5, 4), rect: [5, 4] },
  { kind: 'perim', cells: rect(7, 2), rect: [7, 2] },
  sc('s_grass'),
  { kind: 'perim', cells: GARDEN_U },
  { kind: 'area', cells: rect(7, 3), rect: [7, 3] },
]

/** Chapter 7: a mixed final challenge. Stars only ever go up. */
export function FinalChapter({ onDone }: { onDone: (stars: number) => void }) {
  const n = useNarrator()
  const demo = useRectDemo(n)
  const [qi, setQi] = useState(0)
  const [state, setState] = useState<'ask' | 'busy' | 'solved'>('ask')
  const [missed, setMissed] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const [walked, setWalked] = useState(0)
  const [tiles, setTiles] = useState<Record<string, Tile>>({})
  const [off, setOff] = useState<Kind[]>([])
  const [party, setParty] = useState(0)
  const q = QS[qi]

  useEffect(() => {
    void (async () => {
      if (qi === 0 && !(await n.tell(P.c7Intro))) return
      if ('scene' in q) await n.tell([P[q.scene.id], P.askKind])
      else if (q.rect) await n.tell(q.kind === 'area' ? P.askArea : P.askPerim)
      else await n.tell(q.kind === 'area' ? P.askAreaShape : P.askPerimShape)
    })()
  }, [qi])

  const win = (sayIt: Parameters<typeof n.tell>[0]) => {
    setState('solved')
    setParty((v) => v + 1)
    n.setMood('celebrating')
    setResults((r) => [...r, !missed])
    void n.tell(sayIt)
  }

  const explain = async () => {
    if ('scene' in q) return
    setState('busy')
    setMissed(true)
    if (!(await n.tell(P.letsSee))) return
    if (q.rect) {
      if (!(await (q.kind === 'area' ? demo.area(...q.rect) : demo.perim(...q.rect)))) return
    } else if (q.kind === 'perim') {
      const len = boundary(q.cells).length
      for (let k = 1; k <= len; k++) {
        setWalked(k)
        sfx.note(k % 8)
        if (!(await n.talk(num(k)))) return
      }
      if (!(await n.tell([P.perimIs, num(len), P.units]))) return
    } else {
      const t: Record<string, Tile> = {}
      for (let i = 0; i < q.cells.length; i++) {
        t[key(...q.cells[i])] = { c: TILE_COLORS[i % 8], n: i + 1 }
        setTiles({ ...t })
        sfx.pop()
        if (!(await n.talk(num(i + 1)))) return
      }
      if (!(await n.tell([P.areaIs, num(q.cells.length), P.squareUnits]))) return
    }
    setResults((r) => [...r, false])
    setState('solved')
  }

  const pickKind = (k: Kind) => {
    if (!('scene' in q) || state !== 'ask' || off.includes(k)) return
    if (k === q.scene.kind) {
      sfx.chime()
      win(k === 'perim' ? P.yesPerim : P.yesArea)
    } else {
      sfx.boing()
      setMissed(true)
      setOff([...off, k])
      void n.tell(q.scene.kind === 'perim' ? P.noPerim : P.noArea)
    }
  }

  const next = () => {
    if (qi === QS.length - 1) return onDone(results.filter(Boolean).length)
    setQi(qi + 1)
    setState('ask')
    setMissed(false)
    setWalked(0)
    setTiles({})
    setOff([])
    demo.reset()
    n.setMood('happy')
  }

  let board
  let panel
  if ('scene' in q) {
    board = (
      <div className={`ft-scene${state === 'solved' ? ` ft-scene--${q.scene.kind}` : ''}`} key={qi}>
        <div className="ft-scene__pic">{q.scene.pic}</div>
        <div className="ft-scene__text">
          <Label p={P[q.scene.id]} />
        </div>
      </div>
    )
    panel = <KindButtons onPick={pickKind} off={off} />
  } else {
    const { w, h } = bounds(q.cells)
    const area = q.cells.length
    const per = perimeter(q.cells)
    const right = q.kind === 'area' ? area : per
    board = (
      <Board
        gridW={w}
        gridH={h}
        shape={q.cells}
        walked={q.rect ? (state === 'solved' && q.kind === 'perim' ? per : 0) : walked}
        tiles={q.rect ? demo.tiles : tiles}
        sideLabels={q.rect}
        litSide={demo.lit}
      />
    )
    panel = (
      <>
        {demo.sum && <div className="ft-sum">{demo.sum}</div>}
        <Meter icon={q.kind === 'area' ? <AreaIcon /> : <PerimIcon />} label={q.kind === 'area' ? P.area : P.perimeter} value={state === 'solved' ? right : '?'} hot={state === 'solved'} />
        {state === 'ask' && (
          <Choices
            key={qi}
            options={choicesFor(right, q.kind === 'area' ? per : area)}
            right={right}
            onRight={() => win([phrases.greatJob, q.kind === 'area' ? [P.areaIs, num(right), P.squareUnits] : [P.perimIs, num(right), P.units]])}
            onWrong={() => void explain()}
          />
        )}
      </>
    )
  }

  return (
    <Stage
      title={P.c7Title}
      bubble={n.bubble}
      mood={n.mood}
      board={board}
      panel={
        <>
          {party > 0 && <Confetti burst={party} />}
          <div className="ft-stars">
            {QS.map((_, j) => (
              <span key={j} className={j < results.length ? 'on' : ''}>
                {j < results.length ? (results[j] ? '⭐' : '🌱') : '•'}
              </span>
            ))}
          </div>
          {panel}
          {state === 'solved' && (
            <BigButton onClick={next}>
              <Label p={P.next} /> ➜
            </BigButton>
          )}
        </>
      }
    />
  )
}
