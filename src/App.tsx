import { Suspense } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import Home from './pages/Home'
import GameShell from './components/GameShell'
import { findGame } from './games/registry'

function Play() {
  const { id } = useParams()
  const game = findGame(id)
  if (!game) return <Navigate to="/" replace />
  const Game = game.component
  return (
    <GameShell game={game}>
      <Suspense fallback={<div className="loading">{game.emoji}</div>}>
        <Game />
      </Suspense>
    </GameShell>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/play/:id" element={<Play />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
