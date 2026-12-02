import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GameInfo } from '../games/registry'
import { stopSpeaking } from '../lib/speech'
import { stopListening } from '../lib/listen'
import { clearGame } from '../lib/storage'
import { sfx } from '../lib/sound'
import HoldButton from './HoldButton'

export default function GameShell({ game, children }: { game: GameInfo; children: ReactNode }) {
  const navigate = useNavigate()
  // Bumping this remounts the game: a fresh start.
  const [run, setRun] = useState(0)
  const reset = () => {
    stopSpeaking()
    stopListening()
    clearGame(game.id)
    sfx.whoosh()
    setRun((r) => r + 1)
  }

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
      {/* Start over (and forget this game's saved progress). Also a hold, so it's parent-only. */}
      <HoldButton label="Hold to start over" className="reset-hold" onDone={reset}>
        🔄
      </HoldButton>
      <main className="game-shell__stage" key={run}>
        {children}
      </main>
    </div>
  )
}
