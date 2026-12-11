import type { ComponentType, LazyExoticComponent } from 'react'
import { lazy } from 'react'
import type { Phrase } from '../lib/speech'
import helpPetsPhrases from './help-the-pets/phrases.json'
import elliePhrases from './ellies-day/phrases.json'
import wakePhrases from './wake-up-words/phrases.json'
import storyPhrases from './story-time/phrases.json'
import peekabooPhrases from './peekaboo-house/phrases.json'
import workshopPhrases from './thathas-workshop/phrases.json'
import fencePhrases from './fence-and-tiles/phrases.json'
import classPhrases from './my-class/phrases.json'
import englishPhrases from './english-time/phrases.json'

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
export const games: GameInfo[] = [
  {
    id: 'help-the-pets',
    title: 'Help the Pets!',
    names: helpPetsPhrases.title,
    emoji: '🐾',
    minAge: 4,
    maxAge: 7,
    skills: ['English words', 'Listening', 'Speaking', 'Kind words'],
    color: '#ffb3c6',
    component: lazy(() => import('./help-the-pets/HelpPets')),
  },
  {
    id: 'ellies-day',
    title: "Ellie's Day",
    names: elliePhrases.title,
    emoji: '🐘',
    minAge: 2,
    maxAge: 3,
    skills: ['First words', 'Food', 'Body parts', 'Daily routine'],
    color: '#c9cff8',
    component: lazy(() => import('./ellies-day/EllieDay')),
  },
  {
    id: 'peekaboo-house',
    title: 'Peekaboo House',
    names: peekabooPhrases.title,
    emoji: '🏠',
    minAge: 2,
    maxAge: 3,
    skills: ['Everyday objects', 'What things are for', 'First words', 'Counting to 6'],
    color: '#ffd0a0',
    component: lazy(() => import('./peekaboo-house/PeekabooHouse')),
  },
  {
    id: 'wake-up-words',
    title: 'Wake-Up Words',
    names: wakePhrases.title,
    emoji: '🔤',
    minAge: 4,
    maxAge: 7,
    skills: ['Letters', 'Spelling', 'Reading', 'English words'],
    color: '#bfe6ff',
    component: lazy(() => import('./wake-up-words/WakeUpWords')),
  },
  {
    id: 'story-time',
    title: 'Story Time',
    names: storyPhrases.title,
    emoji: '📖',
    minAge: 4,
    maxAge: 7,
    skills: ['Reading', 'Phonics', 'Kindness stories', 'English words'],
    color: '#ffd98a',
    component: lazy(() => import('./story-time/StoryTime')),
  },
  {
    id: 'thathas-workshop',
    title: "Thatha's Workshop",
    names: workshopPhrases.title,
    emoji: '🔧',
    minAge: 4,
    maxAge: 7,
    skills: ['How things work', 'Cause and effect', 'Machines at home', 'Doing things in order'],
    color: '#b8e2c8',
    component: lazy(() => import('./thathas-workshop/ThathasWorkshop')),
  },
  {
    id: 'english-time',
    title: 'English Time!',
    names: englishPhrases.title,
    emoji: '🗣️',
    minAge: 4,
    maxAge: 7,
    skills: ['Speaking English', 'Full sentences', 'Confidence', 'Asking questions', 'Storytelling'],
    color: '#c8f0ff',
    component: lazy(() => import('./english-time/EnglishTime')),
  },
  {
    id: 'my-class',
    title: "I'm the Teacher!",
    names: classPhrases.title,
    emoji: '👩‍🏫',
    minAge: 4,
    maxAge: 7,
    skills: ['Pretend play', 'ABC letters', 'Counting', 'Sharing', 'Following instructions'],
    color: '#ffe08a',
    component: lazy(() => import('./my-class/MyClass')),
  },
  {
    id: 'fence-and-tiles',
    title: 'Fence & Tiles',
    names: fencePhrases.title,
    emoji: '📐',
    minAge: 8,
    maxAge: 10,
    skills: ['Perimeter', 'Area', 'Units', 'Maths in real life'],
    color: '#ffc6e0',
    component: lazy(() => import('./fence-and-tiles/FenceAndTiles')),
  },
]

export function findGame(id: string | undefined): GameInfo | undefined {
  return games.find((g) => g.id === id)
}

