import type { ComponentType, LazyExoticComponent } from 'react'
import type { Phrase } from '../lib/speech'
// Adding the first game? Also: import { lazy } from 'react'

export type GameInfo = {
  /** URL slug: the game is played at /play/<id>. Never change it once shipped. */
  id: string
  title: string
  /** Title in each language, usually `phrases.title` from the game's phrases.json.
   *  Spoken when the card is tapped and shown in the parent's chosen language. */
  names?: Phrase
  /** Big picture on the home card; kids who can't read pick by this. */
  emoji: string
  /** Inclusive age range in years, used by the home-screen age filter. */
  minAge: number
  maxAge: number
  /** What the game teaches, shown on the card for parents. */
  skills: string[]
  /** Card background colour. */
  color: string
  /** Default export of the game's folder, loaded only when played. */
  component: LazyExoticComponent<ComponentType>
}

/**
 * Every game is registered here, and nowhere else.
 * Add an entry like:
 *
 *   {
 *     id: 'my-game',
 *     title: 'My Game',
 *     names: myGamePhrases.title,   // import myGamePhrases from './my-game/phrases.json'
 *     emoji: '🎈',
 *     minAge: 2, maxAge: 4,
 *     skills: ['Colours'],
 *     color: '#8fd3ff',
 *     component: lazy(() => import('./my-game/MyGame')),
 *   },
 */
export const games: GameInfo[] = []

export function findGame(id: string | undefined): GameInfo | undefined {
  return games.find((g) => g.id === id)
}

