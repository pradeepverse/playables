import { useEffect, useState, type ComponentType } from 'react'
import Confetti from '../../components/Confetti'
import Critter from '../../components/Critter'
import { say, textOf, type Phrase } from '../../lib/speech'
import { useLang } from '../../lib/settings'
import { sfx } from '../../lib/sound'
import { load, save } from '../../lib/storage'
import { BuildChapter, PenChapter } from './BuildPen'
import { FinalChapter } from './Final'
import { AreaIcon, BigButton, Label, P, PerimIcon } from './kit'
import { SortChapter, SpeedyChapter } from './SortSpeedy'
import { TileChapter, WalkChapter } from './WalkTile'
import './FenceAndTiles.css'

const ID = 'fence-and-tiles'
type Save = { done: number[] }

type Chapter = { title: Phrase; emoji: string; color: string; C: ComponentType<{ onDone: () => void }> }
const CHAPTERS: Chapter[] = [
  { title: P.c1Title, emoji: '🐞', color: '#ff9fb2', C: WalkChapter },
  { title: P.c2Title, emoji: '🟩', color: '#ffd36e', C: TileChapter },
  { title: P.c3Title, emoji: '🤔', color: '#8fe3a8', C: SortChapter },
  { title: P.c4Title, emoji: '⚡', color: '#8fd3ff', C: SpeedyChapter },
  { title: P.c5Title, emoji: '🏗️', color: '#c4a8ff', C: BuildChapter },
  { title: P.c6Title, emoji: '🐶', color: '#ffb877', C: PenChapter },
]

/**
 * Fence & Tiles (about age 9): perimeter and area from zero. Bloom the bunny
 * builds a garden: walk round its edge one step at a time (perimeter), cover
 * it with tiles (area), sort real-life jobs, find the rectangle shortcuts,
 * build to order, discover that the same fence can hold different areas, and
 * finish with a mixed challenge and a champion badge.
 */
export default function FenceAndTiles() {
  const lang = useLang()
  const [saved, setSaved] = useState<Save>(() => ({ done: [], ...load<Partial<Save>>(ID, {}) }))
  const [screen, setScreen] = useState<'map' | number | 'cert'>('map')
  const [cleared, setCleared] = useState<number | null>(null)
  const unlocked = Math.min(saved.done.length, CHAPTERS.length)

  useEffect(() => {
    if (screen === 'map' && cleared === null) void say(saved.done.length === 0 ? [P.intro, P.pickChapter] : P.pickChapter)
  }, [screen])

  const finish = (i: number) => {
    const done = saved.done.includes(i) ? saved.done : [...saved.done, i].sort((a, b) => a - b)
    const s = { ...saved, done }
    setSaved(s)
    save(ID, s)
    if (i === CHAPTERS.length) {
      setScreen('cert')
      return
    }
    sfx.tada()
    setCleared(i)
    void say(P.chapterDone)
  }

  if (screen === 'cert') return <Certificate onMap={() => setScreen('map')} />

  if (typeof screen === 'number') {
    if (cleared !== null) {
      const hasNext = cleared + 1 <= CHAPTERS.length
      return (
        <div className="ft-clear">
          <Confetti burst={cleared + 1} pieces={['⭐', '🌼', '🎉', '✨']} />
          <div className="ft-clear__star">⭐</div>
          <h2>
            <Label p={P.chapterDone} />
          </h2>
          <div className="ft-clear__btns">
            <BigButton tone="soft" onClick={() => { setCleared(null); setScreen('map') }}>
              🗺️ <Label p={P.map} />
            </BigButton>
            {hasNext && (
              <BigButton onClick={() => { setCleared(null); setScreen(cleared + 1) }}>
                <Label p={P.next} /> ➜
              </BigButton>
            )}
          </div>
        </div>
      )
    }
    if (screen === CHAPTERS.length) return <FinalChapter key="final" onDone={() => finish(CHAPTERS.length)} />
    const { C } = CHAPTERS[screen]
    return <C key={screen} onDone={() => finish(screen)} />
  }

  const nodes = [...CHAPTERS, { title: P.c7Title, emoji: '🏆', color: '#ffe066' }]
  return (
    <div className="ft-map">
      <header className="ft-map__head">
        <Critter kind="bunny" mood="happy" className="ft-bunny" colors={['#fff4fb', '#ffd3ea']} />
        <div>
          <h1>{textOf(P.title, lang)}</h1>
          <div className="ft-map__legend">
            <PerimIcon size={30} /> {textOf(P.perimeter, lang)} <AreaIcon size={30} /> {textOf(P.area, lang)}
          </div>
        </div>
      </header>
      <ol className="ft-path">
        {nodes.map((c, i) => {
          const open = i <= unlocked
          const done = saved.done.includes(i)
          return (
            <li key={i} className={`ft-node${open ? '' : ' ft-node--locked'}${i === unlocked ? ' ft-node--next' : ''}`}>
              <button
                style={{ background: c.color }}
                onClick={() => {
                  if (!open) {
                    sfx.boing()
                    void say(P.pickChapter)
                    return
                  }
                  sfx.pop()
                  setScreen(i)
                }}
              >
                <span className="ft-node__num">{i + 1}</span>
                <span className="ft-node__emoji">{open ? c.emoji : '🔒'}</span>
                <span className="ft-node__title">{textOf(c.title, lang)}</span>
                {done && <span className="ft-node__star">⭐</span>}
              </button>
            </li>
          )
        })}
      </ol>
      {saved.done.includes(CHAPTERS.length) && (
        <button className="ft-badge-link" onClick={() => setScreen('cert')}>
          🏅
        </button>
      )}
    </div>
  )
}

function Certificate({ onMap }: { onMap: () => void }) {
  useEffect(() => {
    sfx.fanfare()
    void say([P.champion, P.recap])
  }, [])
  return (
    <div className="ft-cert">
      <Confetti burst={99} count={40} pieces={['🏆', '⭐', '🌼', '🎉', '🟩', '🧱']} />
      <div className="ft-cert__card">
        <div className="ft-cert__medal">🏅</div>
        <h2>
          <Label p={P.champion} />
        </h2>
        <div className="ft-cert__ideas">
          <div className="ft-idea ft-idea--perim">
            <PerimIcon size={70} />
            <b>
              <Label p={P.perimeter} />
            </b>
            <span>
              <Label p={P.perimMeans} />
            </span>
          </div>
          <div className="ft-idea ft-idea--area">
            <AreaIcon size={70} />
            <b>
              <Label p={P.area} />
            </b>
            <span>
              <Label p={P.areaMeans} />
            </span>
          </div>
        </div>
        <BigButton onClick={onMap}>
          🗺️ <Label p={P.map} />
        </BigButton>
      </div>
    </div>
  )
}
