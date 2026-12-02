import type { CritterKind, CritterMood } from '../../components/Critter'
import type { Eyes, Mouth } from '../../components/Ellie'

/** Someone in the picture. x = centre and y = feet, in % of the picture; size = % of picture height. */
export type Actor =
  | { who: 'ellie'; x: number; y: number; size: number; mouth?: Mouth; eyes?: Eyes; act?: string; flip?: boolean; dirty?: boolean }
  | { who: CritterKind; x: number; y: number; size: number; mood?: CritterMood; flip?: boolean; dirty?: boolean; tilt?: number }

/** A prop: an emoji, or a drawn thing ('pit', 'log', 'tower', 'tumble', 'rainbow'). */
export type Prop = { e: string; x: number; y: number; size: number; anim?: 'bob' | 'spin' | 'float' | 'pop' | 'shake' | 'rise' }

export type Page = { text: string; scene: Scene; cast: Actor[]; props?: Prop[] }
export type Scene = 'meadow' | 'pond' | 'home' | 'forest'
export type Book = {
  id: string
  title: string
  cover: string
  color: string
  scene: Scene
  moral: string
  talk: string
  pages: Page[]
  /** Everyday words in this book that don't sound out simply: read whole (with a heart). */
  whole?: string[]
}

const pit = (x = 55, size = 40): Prop => ({ e: 'pit', x, y: 4, size })

export const BOOKS: Book[] = [
  {
    id: 'mud',
    title: "Pig's Big Mud Pit",
    cover: '🐷',
    color: '#e8708a',
    scene: 'meadow',
    moral: 'Sharing makes it more fun, for everyone!',
    talk: 'What could you share with a friend today?',
    pages: [
      { text: 'Pig dug a big mud pit.', scene: 'meadow', cast: [{ who: 'pig', x: 34, y: 8, size: 36, mood: 'happy', dirty: true }], props: [pit(66, 46), { e: '✨', x: 70, y: 30, size: 8, anim: 'pop' }] },
      {
        text: 'Kit and Pup ran up. "Can we get in?"',
        scene: 'meadow',
        cast: [
          { who: 'kitten', x: 22, y: 6, size: 30, mood: 'happy' },
          { who: 'puppy', x: 46, y: 6, size: 30, mood: 'happy' },
          { who: 'pig', x: 76, y: 10, size: 30, mood: 'surprised', dirty: true, flip: true },
        ],
        props: [pit(78, 40), { e: '🦋', x: 30, y: 62, size: 9, anim: 'float' }],
      },
      {
        text: '"No!" said Pig. "It is my mud!"',
        scene: 'meadow',
        cast: [
          { who: 'pig', x: 52, y: 10, size: 40, mood: 'surprised', dirty: true },
          { who: 'kitten', x: 16, y: 6, size: 26, mood: 'sad' },
          { who: 'puppy', x: 86, y: 6, size: 26, mood: 'sad', flip: true },
        ],
        props: [pit(52, 52), { e: '🚩', x: 70, y: 30, size: 12 }],
      },
      {
        text: 'Pig did a big flop. Splat! But it was not fun.',
        scene: 'meadow',
        cast: [{ who: 'pig', x: 50, y: 6, size: 34, mood: 'sad', dirty: true, tilt: -12 }],
        props: [pit(50, 60), { e: '💦', x: 28, y: 26, size: 12, anim: 'pop' }, { e: '💦', x: 72, y: 30, size: 10, anim: 'pop' }, { e: '🪰', x: 66, y: 58, size: 7, anim: 'float' }],
      },
      {
        text: 'Pig was sad. Mud is no fun with no friends.',
        scene: 'meadow',
        cast: [
          { who: 'pig', x: 30, y: 8, size: 36, mood: 'sad', dirty: true },
          { who: 'kitten', x: 70, y: 30, size: 14, mood: 'celebrating' },
          { who: 'puppy', x: 82, y: 30, size: 14, mood: 'celebrating' },
          { who: 'duck', x: 92, y: 30, size: 12, mood: 'happy' },
        ],
        props: [pit(30, 48), { e: '☁️', x: 30, y: 66, size: 14, anim: 'bob' }, { e: '⚽', x: 76, y: 48, size: 6, anim: 'bob' }],
      },
      {
        text: '"Come in, all of you!" said Pig.',
        scene: 'meadow',
        cast: [
          { who: 'pig', x: 30, y: 10, size: 38, mood: 'celebrating', dirty: true },
          { who: 'kitten', x: 62, y: 8, size: 24, mood: 'surprised', flip: true },
          { who: 'puppy', x: 78, y: 8, size: 24, mood: 'surprised', flip: true },
          { who: 'duck', x: 92, y: 8, size: 20, mood: 'happy', flip: true },
        ],
        props: [pit(30, 50), { e: '☀️', x: 82, y: 70, size: 14, anim: 'spin' }],
      },
      {
        text: 'Kit, Pup and Duck got in. Then Ellie got in. SPLAT!',
        scene: 'meadow',
        cast: [
          { who: 'kitten', x: 18, y: 6, size: 22, mood: 'celebrating', dirty: true },
          { who: 'puppy', x: 36, y: 6, size: 22, mood: 'celebrating', dirty: true },
          { who: 'duck', x: 84, y: 6, size: 20, mood: 'surprised', dirty: true },
          { who: 'ellie', x: 60, y: 6, size: 52, mouth: 'laugh', eyes: 'happy', act: 'ellie--wave', dirty: true },
        ],
        props: [pit(50, 92), { e: '💦', x: 46, y: 60, size: 12, anim: 'pop' }, { e: '💦', x: 76, y: 56, size: 10, anim: 'pop' }, { e: '💦', x: 26, y: 50, size: 9, anim: 'pop' }],
      },
      {
        text: 'Mud is best when we share it!',
        scene: 'meadow',
        cast: [
          { who: 'pig', x: 22, y: 6, size: 26, mood: 'celebrating', dirty: true },
          { who: 'kitten', x: 40, y: 4, size: 20, mood: 'celebrating', dirty: true },
          { who: 'ellie', x: 66, y: 4, size: 50, mouth: 'laugh', eyes: 'happy', act: 'ellie--spray', dirty: true },
          { who: 'duck', x: 90, y: 4, size: 18, mood: 'celebrating', dirty: true },
        ],
        props: [pit(50, 96), { e: 'rainbow', x: 50, y: 52, size: 40 }],
      },
    ],
  },
  {
    id: 'toot',
    title: "Ellie's Big Toot",
    cover: '🎺',
    color: '#6f7fd8',
    scene: 'pond',
    moral: 'If it is hard, keep trying. You will get there!',
    talk: 'What was hard for you, but you kept trying?',
    pages: [
      { text: 'Ellie had a big trunk.', scene: 'pond', cast: [{ who: 'ellie', x: 50, y: 4, size: 64, mouth: 'smile' }], props: [{ e: '🦋', x: 78, y: 70, size: 9, anim: 'float' }] },
      {
        text: 'She went to toot. Pfft! Just a puff.',
        scene: 'pond',
        cast: [{ who: 'ellie', x: 46, y: 4, size: 62, mouth: 'o', act: 'ellie--full' }],
        props: [{ e: '💨', x: 76, y: 62, size: 8, anim: 'rise' }, { e: '🦋', x: 86, y: 40, size: 8, anim: 'float' }],
      },
      {
        text: '"Hop, then toot!" said Frog. Hop, hop... pfft!',
        scene: 'pond',
        cast: [
          { who: 'frog', x: 22, y: 8, size: 26, mood: 'celebrating' },
          { who: 'ellie', x: 64, y: 4, size: 58, mouth: 'o', act: 'ellie--wave' },
        ],
        props: [{ e: '💨', x: 86, y: 64, size: 8, anim: 'rise' }],
      },
      {
        text: '"Flap, then toot!" said Duck. Flap, flap... pfft!',
        scene: 'pond',
        cast: [
          { who: 'duck', x: 22, y: 8, size: 26, mood: 'celebrating' },
          { who: 'ellie', x: 64, y: 4, size: 58, mouth: 'o', act: 'ellie--wiggle' },
        ],
        props: [{ e: '💨', x: 86, y: 64, size: 8, anim: 'rise' }, { e: '✨', x: 30, y: 44, size: 7, anim: 'pop' }],
      },
      {
        text: 'Ellie sat on a log. "I can not toot."',
        scene: 'pond',
        cast: [
          { who: 'ellie', x: 58, y: 16, size: 54, mouth: 'sad', act: 'ellie--sad' },
          { who: 'frog', x: 22, y: 8, size: 22, mood: 'sad' },
        ],
        props: [{ e: 'log', x: 58, y: 4, size: 60 }],
      },
      {
        text: 'Then she got up. "I will not quit!"',
        scene: 'pond',
        cast: [{ who: 'ellie', x: 52, y: 4, size: 66, mouth: 'smile', eyes: 'open', act: 'ellie--wave' }],
        props: [{ e: '☀️', x: 84, y: 72, size: 14, anim: 'spin' }, { e: 'log', x: 18, y: 4, size: 34 }],
      },
      {
        text: 'She did a big sniff... TOOT! Frog fell off the log!',
        scene: 'pond',
        cast: [
          { who: 'ellie', x: 60, y: 4, size: 62, mouth: 'laugh', eyes: 'happy', act: 'ellie--slurp' },
          { who: 'frog', x: 20, y: 22, size: 20, mood: 'surprised', tilt: -40 },
        ],
        props: [{ e: '🎵', x: 70, y: 82, size: 10, anim: 'rise' }, { e: '🎶', x: 82, y: 70, size: 9, anim: 'rise' }, { e: '💦', x: 16, y: 10, size: 10, anim: 'pop' }, { e: 'log', x: 24, y: 4, size: 34 }],
      },
      {
        text: 'Keep at it, and you will get it. TOOT!',
        scene: 'pond',
        cast: [
          { who: 'frog', x: 16, y: 6, size: 20, mood: 'celebrating' },
          { who: 'ellie', x: 54, y: 4, size: 62, mouth: 'laugh', eyes: 'happy', act: 'ellie--spray' },
          { who: 'duck', x: 88, y: 6, size: 20, mood: 'celebrating' },
        ],
        props: [{ e: '🎵', x: 62, y: 86, size: 10, anim: 'rise' }, { e: '🎉', x: 84, y: 66, size: 10, anim: 'pop' }],
      },
    ],
  },
  {
    id: 'bump',
    title: 'The Big Bump',
    cover: '🧱',
    color: '#f2a33c',
    scene: 'home',
    moral: 'If you break something, say sorry and help fix it.',
    talk: "What could you do if you bumped a friend's toy?",
    pages: [
      { text: 'Kit had a big stack of blocks.', scene: 'home', cast: [{ who: 'kitten', x: 32, y: 6, size: 36, mood: 'happy' }], props: [{ e: 'tower', x: 70, y: 6, size: 62 }] },
      {
        text: 'Ellie did a spin. Spin, spin, spin!',
        scene: 'home',
        cast: [
          { who: 'ellie', x: 38, y: 4, size: 58, mouth: 'laugh', eyes: 'happy', act: 'ellie--spin' },
          { who: 'kitten', x: 90, y: 6, size: 20, mood: 'surprised', flip: true },
        ],
        props: [{ e: 'tower', x: 74, y: 6, size: 62 }],
      },
      {
        text: 'BUMP! The blocks fell. Crash!',
        scene: 'home',
        cast: [
          { who: 'ellie', x: 34, y: 4, size: 56, mouth: 'o', act: 'ellie--full' },
          { who: 'kitten', x: 88, y: 6, size: 20, mood: 'surprised', flip: true },
        ],
        props: [{ e: 'tumble', x: 66, y: 6, size: 50 }, { e: '💥', x: 60, y: 48, size: 14, anim: 'pop' }],
      },
      {
        text: 'Kit was sad. Ellie ran and hid.',
        scene: 'home',
        cast: [
          { who: 'kitten', x: 30, y: 6, size: 32, mood: 'sad' },
          { who: 'ellie', x: 80, y: 4, size: 40, mouth: 'o', act: 'ellie--sad', flip: true },
        ],
        props: [{ e: 'tumble', x: 30, y: 2, size: 40 }, { e: '🪴', x: 72, y: 4, size: 22 }],
      },
      { text: 'But Ellie felt bad in her tum.', scene: 'home', cast: [{ who: 'ellie', x: 50, y: 4, size: 70, mouth: 'sad', act: 'ellie--sad' }], props: [{ e: '☁️', x: 74, y: 78, size: 12, anim: 'bob' }] },
      {
        text: 'Ellie went back. "Sorry, Kit! Can I help?"',
        scene: 'home',
        cast: [
          { who: 'kitten', x: 24, y: 6, size: 30, mood: 'surprised' },
          { who: 'ellie', x: 66, y: 4, size: 58, mouth: 'smile', flip: true },
        ],
        props: [{ e: 'tumble', x: 30, y: 2, size: 36 }, { e: '🟦', x: 48, y: 30, size: 8, anim: 'bob' }],
      },
      {
        text: 'They set the blocks up, up, up. Ellie did the top!',
        scene: 'home',
        cast: [
          { who: 'kitten', x: 20, y: 6, size: 28, mood: 'celebrating' },
          { who: 'ellie', x: 76, y: 4, size: 56, mouth: 'laugh', eyes: 'happy', act: 'ellie--slurp', flip: true },
        ],
        props: [{ e: 'tower', x: 48, y: 6, size: 76 }, { e: '⭐', x: 48, y: 84, size: 9, anim: 'spin' }],
      },
      {
        text: 'Say sorry, help fix it, and then... a big hug!',
        scene: 'home',
        cast: [
          { who: 'kitten', x: 40, y: 6, size: 30, mood: 'celebrating' },
          { who: 'ellie', x: 62, y: 4, size: 60, mouth: 'laugh', eyes: 'happy', flip: true },
        ],
        props: [{ e: 'tower', x: 14, y: 6, size: 60 }, { e: '💗', x: 50, y: 74, size: 10, anim: 'rise' }, { e: '💛', x: 62, y: 80, size: 8, anim: 'rise' }],
      },
    ],
  },
]
