import { useCallback, useRef, useState } from 'react'
import { say, stopSpeaking, type Phrase } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { useLater } from '../../lib/useLater'
import p from './phrases.json'
import Breakfast from './Breakfast'
import Bath from './Bath'
import Bedtime from './Bedtime'
import './EllieDay.css'
import './Scenes.css'

type SceneId = 'breakfast' | 'bath' | 'bed'

const NEXT: Record<SceneId, { to: SceneId; icon: string; line: Phrase }> = {
  breakfast: { to: 'bath', icon: '🛁', line: p.bathTime },
  bath: { to: 'bed', icon: '🌙', line: p.bedtime },
  bed: { to: 'breakfast', icon: '🌞', line: p.newDay },
}

/**
 * Ellie's day for a 2-year-old: breakfast → bath → bedtime. Each scene calls
 * `onDone` after its celebration; a big bouncing picture then offers the next
 * part of the day, so the child sets the pace (nothing moves on by itself).
 */
export default function EllieDay() {
  const later = useLater()
  const [scene, setScene] = useState<SceneId>('breakfast')
  const [day, setDay] = useState(0)
  const [ready, setReady] = useState(false)
  const [wipe, setWipe] = useState(false)
  const sceneRef = useRef(scene)
  sceneRef.current = scene

  // A scene finished: offer the next part of the day ("Bath time!").
  const done = useCallback(() => {
    setReady(true)
    later(() => void say(NEXT[sceneRef.current].line), 250)
  }, [later])

  const goNext = () => {
    const n = NEXT[scene]
    setReady(false)
    stopSpeaking()
    sfx.slideUp()
    setWipe(true)
    later(() => {
      if (n.to === 'breakfast') setDay((d) => d + 1)
      setScene(n.to)
      later(() => setWipe(false), 60)
    }, 520)
  }

  const next = NEXT[scene]
  return (
    <div className={`ed ed--${scene}`}>
      {scene === 'breakfast' && <Breakfast key={`b${day}`} first={day === 0} onDone={done} />}
      {scene === 'bath' && <Bath key={`w${day}`} onDone={done} />}
      {scene === 'bed' && <Bedtime key={`n${day}`} onDone={done} />}

      {ready && (
        <button type="button" className="ed-next" onClick={goNext} aria-label="Next">
          <span className="ed-next__icon">{next.icon}</span>
        </button>
      )}
      <div className={`ed-wipe ${wipe ? 'ed-wipe--on' : ''}`} aria-hidden="true" />
    </div>
  )
}
