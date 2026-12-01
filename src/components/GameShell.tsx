import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GameInfo } from '../games/registry'
import { stopSpeaking } from '../lib/speech'
import { stopListening } from '../lib/listen'
import HoldButton from './HoldButton'

export default function GameShell({ game, children }: { game: GameInfo; children: ReactNode }) {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = `${game.title} · Playables`
    return () => {
      stopSpeaking()
      stopListening()
      document.title = 'Playables'
    }
  }, [game])

  return (
    <div className="game-shell">
      {/* A toddler mashing the screen shouldn't land back on the menu. */}
      <HoldButton label="Hold to go home" className="home-hold" onDone={() => navigate('/')}>
        🏠
      </HoldButton>
      <main className="game-shell__stage">{children}</main>
    </div>
  )
}
