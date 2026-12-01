import type { ComponentType, LazyExoticComponent } from 'react'
// Adding the first game? Also: import { lazy } from 'react'

export type GameInfo = {
  /** URL slug: the game is played at /play/<id>. Never change it once shipped. */
  id: string
  title: string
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

