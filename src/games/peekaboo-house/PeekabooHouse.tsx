import { useEffect, useRef, useState } from 'react'
import Confetti from '../../components/Confetti'
import { sfx } from '../../lib/sound'
import { useLater } from '../../lib/useLater'
import { PeekabooGame } from './game'
import { ROOMS } from './models'
import './PeekabooHouse.css'

/**
 * Peekaboo House: a 3D room for a 2-year-old. Tap the fridge, cupboard,
 * toy box or wardrobe; something real pops out, gets named, and shows what
 * it's for. The three.js scene lives in `game.ts`; this just mounts it and
 * adds the room-switch button (a picture of the other room).
 */
export default function PeekabooHouse() {
  const host = useRef<HTMLDivElement>(null)
  const game = useRef<PeekabooGame | null>(null)
  const later = useLater()
  const [burst, setBurst] = useState(0)
  const [showConfetti, setShowConfetti] = useState(false)
  const [noWebGL, setNoWebGL] = useState(false)
  const [room, setRoom] = useState(0)
  const [wiggle, setWiggle] = useState(0)

  useEffect(() => {
    if (!host.current) return
    try {
      game.current = new PeekabooGame(
        host.current,
        () => {
          setBurst((b) => b + 1)
          setShowConfetti(true)
          later(() => setShowConfetti(false), 3500)
        },
        setRoom,
      )
    } catch {
      setNoWebGL(true)
    }
    return () => {
      game.current?.dispose()
      game.current = null
    }
  }, [later])

  const other = ROOMS[(room + 1) % ROOMS.length]
  const switchRoom = () => {
    setWiggle((w) => w + 1)
    if (game.current?.goToOtherRoom()) sfx.pop()
    else sfx.boing()
  }

  return (
    <div className="ph" ref={host}>
      {noWebGL && <div className="ph__fallback">🏠🧸🍎</div>}
      {!noWebGL && (
        <button key={wiggle} className="ph__room" onClick={switchRoom} aria-label="Go to the other room">
          <span className="ph__room-door">🚪</span>
          <span className="ph__room-icon">{other.icon}</span>
        </button>
      )}
      {showConfetti && <Confetti burst={burst} pieces={['🎉', '⭐', '🍎', '🧸', '🥛', '🎈']} />}
    </div>
  )
}
