import { useEffect, useRef, useState } from 'react'
import Character from '../../components/chennai/Character'
import Confetti from '../../components/Confetti'
import { useLater } from '../../lib/useLater'
import { MACHINES, Workshop, type Ui } from './engine'
import './ThathasWorkshop.css'

/**
 * Thatha's Workshop: a 3D verandah of real machines (hand pump, table fan,
 * mixie, well pulley) a 5-year-old operates with their fingers, while Thatha
 * explains cause and effect. The three.js scene lives in `engine.ts`; this
 * mounts it and draws Thatha, the machine badges and the x-ray glasses on top.
 */
export default function ThathasWorkshop() {
  const host = useRef<HTMLDivElement>(null)
  const game = useRef<Workshop | null>(null)
  const later = useLater()
  const [ui, setUi] = useState<Ui | null>(null)
  const [noWebGL, setNoWebGL] = useState(false)
  const [confetti, setConfetti] = useState(false)
  const [cheering, setCheering] = useState(false)
  const [mouthOpen, setMouthOpen] = useState(false)
  const lastCheer = useRef(0)

  useEffect(() => {
    if (!host.current) return
    try {
      game.current = new Workshop(host.current, setUi)
    } catch {
      setNoWebGL(true)
    }
    return () => {
      game.current?.dispose()
      game.current = null
    }
  }, [])

  // celebrate each finished machine
  useEffect(() => {
    if (!ui || ui.cheer === lastCheer.current) return
    lastCheer.current = ui.cheer
    setConfetti(true)
    setCheering(true)
    later(() => setConfetti(false), 3500)
    later(() => setCheering(false), 2200)
  }, [ui, later])

  // Thatha's mouth moves while he talks
  const talking = ui?.talking ?? false
  useEffect(() => {
    if (!talking) {
      setMouthOpen(false)
      return
    }
    const id = window.setInterval(() => setMouthOpen((o) => !o), 170)
    return () => window.clearInterval(id)
  }, [talking])

  const index = ui?.index ?? 0
  const busy = ui?.busy ?? true
  return (
    <div className="tw" ref={host}>
      {noWebGL && <div className="tw__fallback">👴🔧🚰🌀🥥🪣</div>}
      {ui && !noWebGL && (
        <>
          <div className="tw__badges">
            {MACHINES.map((m, i) => (
              <button
                key={m.id}
                className={`tw__badge${i === index ? ' is-here' : ''}`}
                onClick={() => game.current?.go(i)}
                disabled={busy}
                aria-label={m.id}
              >
                <span>{m.emoji}</span>
                {ui.done[i] > 0 && <i className="tw__star">⭐</i>}
              </button>
            ))}
          </div>
          {index > 0 && (
            <button className="tw__arrow tw__arrow--left" onClick={() => game.current?.go(index - 1)} disabled={busy} aria-label="Back">
              ◀
            </button>
          )}
          {index < MACHINES.length - 1 && (
            <button className="tw__arrow tw__arrow--right" onClick={() => game.current?.go(index + 1)} disabled={busy} aria-label="Next">
              ▶
            </button>
          )}
          <button
            className={`tw__xray${ui.xray ? ' is-on' : ''}`}
            onClick={() => game.current?.toggleXray()}
            aria-label="See inside"
          >
            👓
          </button>
          <div className={`tw__thatha${cheering ? ' is-cheering' : ''}`}>
            <Character
              who="thatha"
              mouth={cheering ? 'laugh' : mouthOpen ? 'o' : 'smile'}
              eyes={cheering ? 'happy' : 'open'}
              arms={cheering ? 'up' : talking ? 'give' : 'down'}
              hop={cheering}
            />
          </div>
        </>
      )}
      {confetti && <Confetti burst={ui?.cheer ?? 0} pieces={['🎉', '⭐', '🔧', '💧', '🌸', '✨']} />}
    </div>
  )
}
