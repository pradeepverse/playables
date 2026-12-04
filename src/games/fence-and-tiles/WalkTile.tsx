import { useEffect, useState } from 'react'
import Confetti from '../../components/Confetti'
import { phrases } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import Board, { TILE_COLORS, type Tile } from './Board'
import { BigButton, Choices, Label, Meter, P, PerimIcon, AreaIcon, Stage, num, useNarrator } from './kit'
import { GARDEN_A, GARDEN_BIG, GARDEN_L, GARDEN_PLUS, boundary, bounds, choicesFor, key, perimeter, type Cell } from './shapes'

type Phase = 'play' | 'done' | 'ask' | 'demo' | 'solved'

/** Chapter 1: walk a ladybug round the edge, one unit step per tap → perimeter. */
export function WalkChapter({ onDone }: { onDone: () => void }) {
  const n = useNarrator()
  const gardens: Cell[][] = [GARDEN_A, GARDEN_L, GARDEN_BIG]
  const [idx, setIdx] = useState(0)
  const [walked, setWalked] = useState(0)
  const [phase, setPhase] = useState<Phase>('play')
  const [party, setParty] = useState(0)
  const shape = gardens[idx]
  const len = boundary(shape).length
  const { w, h } = bounds(shape)

  useEffect(() => {
    if (idx === 0) void n.tell(P.c1Intro)
    else if (idx === 1) void n.tell(P.c1Tricky)
    else void n.tell(P.c1Ask)
  }, [idx])

  const finishWalk = async (steps: number) => {
    sfx.fanfare()
    setParty((x) => x + 1)
    n.setMood('celebrating')
    const line = [P.c1Done, P.perimIs, num(steps), P.units]
    if (!(await n.tell(idx === 0 ? [...line, P.perimMeans] : line))) return
    n.setMood('happy')
  }

  const step = () => {
    if (!(phase === 'play') || walked >= len) return
    const k = walked + 1
    setWalked(k)
    sfx.note(k % 8)
    if (k === len) {
      setPhase('done')
      void finishWalk(k)
    } else void n.talk(num(k))
  }

  const demo = async () => {
    setPhase('demo')
    setWalked(0)
    if (!(await n.tell(P.c1Hint))) return
    for (let k = 1; k <= len; k++) {
      setWalked(k)
      sfx.note(k % 8)
      if (!(await n.talk(num(k)))) return
    }
    setPhase('solved')
    sfx.fanfare()
    setParty((x) => x + 1)
    await n.tell([P.perimIs, num(len), P.units])
  }

  const next = () => {
    if (idx < gardens.length - 1) {
      setIdx(idx + 1)
      setWalked(0)
      setPhase(idx + 1 === 2 ? 'ask' : 'play')
    } else onDone()
  }

  const asking = idx === 2
  return (
    <Stage
      title={P.c1Title}
      bubble={n.bubble}
      mood={n.mood}
      board={
        <Board
          gridW={w}
          gridH={h}
          shape={shape}
          walked={walked}
          showNext={phase === 'play'}
          onEdgeTap={step}
          bug={!asking || phase !== 'ask'}
          edgeNumbers
        />
      }
      panel={
        <>
          {party > 0 && <Confetti burst={party} pieces={['🐞', '⭐', '🌼', '✨']} />}
          <Meter icon={<PerimIcon />} label={P.steps} value={asking && phase === 'ask' ? '?' : walked} hot={phase === 'done' || phase === 'solved'} />
          {phase === 'play' && (
            <BigButton onClick={step}>
              🐞 <Label p={P.step} />
            </BigButton>
          )}
          {asking && phase === 'ask' && (
            <Choices
              options={choicesFor(len, shape.length)}
              right={len}
              onRight={() => {
                setPhase('solved')
                setWalked(len)
                setParty((x) => x + 1)
                void n.tell([phrases.greatJob, P.perimIs, num(len), P.units])
              }}
              onWrong={() => void demo()}
            />
          )}
          {(phase === 'done' || phase === 'solved') && (
            <BigButton onClick={next}>
              <Label p={P.next} /> ➜
            </BigButton>
          )}
        </>
      }
    />
  )
}

/** Chapter 2: cover the inside with tiles, counting each one → area. */
export function TileChapter({ onDone }: { onDone: () => void }) {
  const n = useNarrator()
  const gardens: Cell[][] = [GARDEN_A, GARDEN_L, GARDEN_PLUS]
  const [idx, setIdx] = useState(0)
  const [tiles, setTiles] = useState<Record<string, Tile>>({})
  const [phase, setPhase] = useState<Phase>('play')
  const [party, setParty] = useState(0)
  const shape = gardens[idx]
  const area = shape.length
  const { w, h } = bounds(shape)
  const count = Object.keys(tiles).length

  useEffect(() => {
    if (idx === 0) void n.tell(P.c2Intro)
    else if (idx === 2) void n.tell(P.c2Ask)
  }, [idx])

  const place = (x: number, y: number) => {
    const k = key(x, y)
    if (phase !== 'play' || tiles[k]) return
    const c = count + 1
    setTiles({ ...tiles, [k]: { c: TILE_COLORS[count % TILE_COLORS.length], n: c } })
    sfx.pop()
    if (c === area) {
      setPhase('done')
      sfx.fanfare()
      setParty((x) => x + 1)
      n.setMood('celebrating')
      const line = [P.c2Done, P.areaIs, num(c), P.squareUnits]
      void n.tell(idx === 0 ? [...line, P.areaMeans, P.sameGarden] : line)
    } else void n.talk(num(c))
  }

  const demo = async (picked: number) => {
    setPhase('demo')
    setTiles({})
    if (!(await n.tell(picked === perimeter(shape) ? P.c2HintEdge : P.c2Hint))) return
    const t: Record<string, Tile> = {}
    for (let i = 0; i < shape.length; i++) {
      const [x, y] = shape[i]
      t[key(x, y)] = { c: TILE_COLORS[i % TILE_COLORS.length], n: i + 1 }
      setTiles({ ...t })
      sfx.pop()
      if (!(await n.talk(num(i + 1)))) return
    }
    setPhase('solved')
    setParty((x) => x + 1)
    await n.tell([P.areaIs, num(area), P.squareUnits])
  }

  const next = async () => {
    if (idx < gardens.length - 1) {
      setIdx(idx + 1)
      setTiles({})
      setPhase(idx + 1 === 2 ? 'ask' : 'play')
      n.setMood('happy')
    } else {
      setPhase('demo')
      if (await n.tell(P.realUnits)) onDone()
    }
  }

  const asking = idx === 2
  return (
    <Stage
      title={P.c2Title}
      bubble={n.bubble}
      mood={n.mood}
      board={
        <Board
          gridW={w}
          gridH={h}
          shape={shape}
          walked={boundary(shape).length}
          edgeNumbers={false}
          tiles={tiles}
          onCellTap={place}
        />
      }
      panel={
        <>
          {party > 0 && <Confetti burst={party} pieces={['🟥', '🟨', '🟦', '🟩', '⭐']} />}
          <Meter icon={<AreaIcon />} label={P.tiles} value={asking && phase === 'ask' ? '?' : count} hot={phase === 'done' || phase === 'solved'} />
          {asking && phase === 'ask' && (
            <Choices
              options={choicesFor(area, perimeter(shape))}
              right={area}
              onRight={() => {
                setPhase('solved')
                setParty((x) => x + 1)
                setTiles(Object.fromEntries(shape.map(([x, y], i) => [key(x, y), { c: TILE_COLORS[i % 8], n: i + 1 }])))
                void n.tell([phrases.greatJob, P.areaIs, num(area), P.squareUnits])
              }}
              onWrong={(v) => void demo(v)}
            />
          )}
          {(phase === 'done' || phase === 'solved') && (
            <BigButton onClick={() => void next()}>
              <Label p={P.next} /> ➜
            </BigButton>
          )}
        </>
      }
    />
  )
}
