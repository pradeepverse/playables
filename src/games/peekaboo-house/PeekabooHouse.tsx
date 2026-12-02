import { useEffect, useRef, useState } from 'react'
import Confetti from '../../components/Confetti'
import { useLater } from '../../lib/useLater'
import { PeekabooGame } from './game'
import './PeekabooHouse.css'

/**
 * Peekaboo House: a 3D room for a 2-year-old. Tap the fridge, cupboard,
 * toy box or wardrobe; something real pops out, gets named, and shows what
 * it's for. The three.js scene lives in `game.ts`; this just mounts it.
 */
export default function PeekabooHouse() {
  const host = useRef<HTMLDivElement>(null)
  const later = useLater()
  const [burst, setBurst] = useState(0)
  const [showConfetti, setShowConfetti] = useState(false)
  const [noWebGL, setNoWebGL] = useState(false)

  useEffect(() => {
    if (!host.current) return
    let game: PeekabooGame | null = null
    try {
      game = new PeekabooGame(host.current, () => {
        setBurst((b) => b + 1)
        setShowConfetti(true)
        later(() => setShowConfetti(false), 3500)
      })
    } catch {
      setNoWebGL(true)
    }
    return () => game?.dispose()
  }, [later])

  return (
    <div className="ph" ref={host}>
      {noWebGL && <div className="ph__fallback">🏠🧸🍎</div>}
      {showConfetti && <Confetti burst={burst} pieces={['🎉', '⭐', '🍎', '🧸', '🥛', '🎈']} />}
    </div>
  )
}
