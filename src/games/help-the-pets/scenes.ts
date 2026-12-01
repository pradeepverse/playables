import type { CritterKind } from '../../components/Critter'
import type { Phrase } from '../../lib/speech'
import p from './phrases.json'

/** Something to pick. Drawn as an emoji, a coloured balloon, or several emoji. */
export type Item = {
  name: Phrase
  emoji?: string
  balloon?: string
  /** Show the emoji this many times (counting). */
  count?: number
  /** Size of the emoji relative to normal (big / small). */
  scale?: number
  correct?: boolean
}

/** Scenery emoji, placed in % of the scene (x from left, y from bottom), size in cqmin. */
export type Decor = { e: string; x: number; y: number; s: number; cls?: string }

export type Pos = 'ground' | 'tree' | 'left' | 'right'

export type Scene = {
  id: string
  kind: CritterKind
  colors?: [string, string]
  bg: 'day' | 'snow' | 'night' | 'pond' | 'home'
  ask: Phrase
  need: Phrase
  yes: Phrase
  lead: Phrase
  magic: Phrase
  thanks: Phrase
  /** The English word this friend teaches; said again when tapped in the house. */
  word: Phrase
  items: Item[]
  /** Where the friend stands before and after the rescue. */
  pos?: [Pos, Pos]
  /** Always shown. */
  decor?: Decor[]
  /** Shown only before / after the rescue. */
  before?: Decor[]
  after?: Decor[]
  /** Emoji that burst out when rescued. */
  effect: string
  dirty?: boolean
}

export const scenes: Scene[] = [
  {
    id: 'tree',
    kind: 'kitten',
    bg: 'day',
    ask: p.tree_ask, need: p.tree_need, yes: p.tree_yes, lead: p.tree_lead, magic: p.tree_magic, thanks: p.tree_thanks, word: p.tree_word,
    items: [
      { name: p.a_ladder, emoji: '🪜', correct: true },
      { name: p.a_spoon, emoji: '🥄' },
      { name: p.a_sock, emoji: '🧦' },
    ],
    pos: ['tree', 'ground'],
    decor: [{ e: '🌳', x: 58, y: 2, s: 92, cls: 'decor--back' }],
    effect: '⭐',
  },
  {
    id: 'door',
    kind: 'bunny',
    bg: 'day',
    ask: p.door_ask, need: p.door_need, yes: p.door_yes, lead: p.door_lead, magic: p.door_magic, thanks: p.door_thanks, word: p.door_word,
    items: [
      { name: p.a_key, emoji: '🔑', correct: true },
      { name: p.a_carrot, emoji: '🥕' },
      { name: p.a_guitar, emoji: '🎸' },
    ],
    pos: ['left', 'left'],
    before: [{ e: '🚪', x: 74, y: 6, s: 48 }, { e: '🔒', x: 74, y: 30, s: 14, cls: 'decor--wiggle' }],
    after: [{ e: '🏡', x: 74, y: 6, s: 52 }],
    effect: '🔑',
  },
  {
    id: 'apple',
    kind: 'bear',
    bg: 'day',
    ask: p.apple_ask, need: p.apple_need, yes: p.apple_yes, lead: p.apple_lead, magic: p.apple_magic, thanks: p.apple_thanks, word: p.apple_word,
    items: [
      { name: p.the_big_apple, emoji: '🍎', scale: 1.35, correct: true },
      { name: p.the_small_apple, emoji: '🍎', scale: 0.75 },
      { name: p.the_tiny_apple, emoji: '🍎', scale: 0.45 },
    ],
    decor: [{ e: '🌳', x: 18, y: 4, s: 56, cls: 'decor--back' }],
    effect: '😋',
  },
  {
    id: 'duck',
    kind: 'duck',
    bg: 'pond',
    ask: p.duck_ask, need: p.duck_need, yes: p.duck_yes, lead: p.duck_lead, magic: p.duck_magic, thanks: p.duck_thanks, word: p.duck_word,
    items: [
      { name: p.an_umbrella, emoji: '☂️', correct: true },
      { name: p.a_basket, emoji: '🧺' },
      { name: p.a_bucket, emoji: '🪣' },
    ],
    pos: ['left', 'left'],
    before: [{ e: '☂️', x: 76, y: 8, s: 28 }],
    after: [{ e: '🐣', x: 74, y: 8, s: 20, cls: 'decor--hop' }],
    effect: '💛',
  },
  {
    id: 'balloon',
    kind: 'kitten',
    colors: ['#C9C3D9', '#F3F0FA'],
    bg: 'day',
    ask: p.balloon_ask, need: p.balloon_need, yes: p.balloon_yes, lead: p.balloon_lead, magic: p.balloon_magic, thanks: p.balloon_thanks, word: p.balloon_word,
    items: [
      { name: p.the_red_balloon, balloon: '#FF5A6E', correct: true },
      { name: p.the_blue_balloon, balloon: '#4DA3FF' },
      { name: p.the_yellow_balloon, balloon: '#FFD23F' },
    ],
    before: [{ e: '☁️', x: 24, y: 70, s: 20, cls: 'decor--drift' }],
    effect: '🎈',
  },
  {
    id: 'frog',
    kind: 'frog',
    bg: 'pond',
    ask: p.frog_ask, need: p.frog_need, yes: p.frog_yes, lead: p.frog_lead, magic: p.frog_magic, thanks: p.frog_thanks, word: p.frog_word,
    items: [
      { name: p.three_pads, emoji: '🪷', count: 3, correct: true },
      { name: p.one_pad, emoji: '🪷', count: 1 },
      { name: p.two_pads, emoji: '🪷', count: 2 },
    ],
    pos: ['left', 'right'],
    after: [
      { e: '🪷', x: 36, y: 10, s: 12 },
      { e: '🪷', x: 50, y: 14, s: 12 },
      { e: '🪷', x: 64, y: 10, s: 12 },
    ],
    effect: '💦',
  },
  {
    id: 'snow',
    kind: 'bunny',
    colors: ['#D9C7FF', '#F6F0FF'],
    bg: 'snow',
    ask: p.snow_ask, need: p.snow_need, yes: p.snow_yes, lead: p.snow_lead, magic: p.snow_magic, thanks: p.snow_thanks, word: p.snow_word,
    items: [
      { name: p.a_scarf, emoji: '🧣', correct: true },
      { name: p.an_ice_cream, emoji: '🍦' },
      { name: p.sunglasses, emoji: '🕶️' },
    ],
    decor: [{ e: '⛄', x: 18, y: 6, s: 30 }],
    after: [{ e: '☀️', x: 80, y: 70, s: 22, cls: 'decor--spin' }],
    effect: '☀️',
  },
  {
    id: 'dark',
    kind: 'bear',
    colors: ['#8E6A4A', '#D9B994'],
    bg: 'night',
    ask: p.dark_ask, need: p.dark_need, yes: p.dark_yes, lead: p.dark_lead, magic: p.dark_magic, thanks: p.dark_thanks, word: p.dark_word,
    items: [
      { name: p.a_flashlight, emoji: '🔦', correct: true },
      { name: p.a_sock, emoji: '🧦' },
      { name: p.a_cookie, emoji: '🍪' },
    ],
    decor: [{ e: '🌙', x: 80, y: 72, s: 16 }],
    after: [{ e: '⭐', x: 20, y: 76, s: 10, cls: 'decor--twinkle' }],
    effect: '✨',
  },
  {
    id: 'mud',
    kind: 'pig',
    bg: 'day',
    ask: p.mud_ask, need: p.mud_need, yes: p.mud_yes, lead: p.mud_lead, magic: p.mud_magic, thanks: p.mud_thanks, word: p.mud_word,
    items: [
      { name: p.soap, emoji: '🧼', correct: true },
      { name: p.a_sandwich, emoji: '🥪' },
      { name: p.a_ball, emoji: '⚽' },
    ],
    dirty: true,
    before: [{ e: '🟫', x: 50, y: 2, s: 10, cls: 'decor--puddle' }],
    after: [{ e: '🛁', x: 20, y: 4, s: 26 }],
    effect: '🫧',
  },
  {
    id: 'paw',
    kind: 'puppy',
    bg: 'day',
    ask: p.paw_ask, need: p.paw_need, yes: p.paw_yes, lead: p.paw_lead, magic: p.paw_magic, thanks: p.paw_thanks, word: p.paw_word,
    items: [
      { name: p.a_bandage, emoji: '🩹', correct: true },
      { name: p.a_pizza, emoji: '🍕' },
      { name: p.a_drum, emoji: '🥁' },
    ],
    decor: [{ e: '🦴', x: 20, y: 6, s: 14 }],
    effect: '💖',
  },
  {
    id: 'teddy',
    kind: 'puppy',
    colors: ['#F2E2C4', '#FFFAF0'],
    bg: 'home',
    ask: p.teddy_ask, need: p.teddy_need, yes: p.teddy_yes, lead: p.teddy_lead, magic: p.teddy_magic, thanks: p.teddy_thanks, word: p.teddy_word,
    items: [
      { name: p.a_teddy, emoji: '🧸', correct: true },
      { name: p.a_banana, emoji: '🍌' },
      { name: p.a_shoe, emoji: '👟' },
    ],
    decor: [{ e: '🛏️', x: 20, y: 4, s: 30 }],
    effect: '❤️',
  },
]
