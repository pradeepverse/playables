import type { CritterKind, CritterMood } from '../../components/Critter'
import type { Eyes, Mouth } from '../../components/Ellie'
import type { Arms, Who } from '../../components/chennai/Character'

/** Someone in the picture. x = centre and y = feet, in % of the picture; size = % of picture height. */
export type Actor =
  | { who: 'ellie'; x: number; y: number; size: number; mouth?: Mouth; eyes?: Eyes; act?: string; flip?: boolean; dirty?: boolean }
  | { who: CritterKind; x: number; y: number; size: number; mood?: CritterMood; flip?: boolean; dirty?: boolean; tilt?: number }
  | { c: Who; x: number; y: number; size: number; mouth?: 'smile' | 'laugh' | 'o' | 'sad'; eyes?: 'open' | 'happy' | 'closed'; arms?: Arms; mood?: 'sad' | 'surprised'; hop?: boolean | 'loop'; flip?: boolean }

/** A prop: an emoji, or a drawn thing ('pit', 'log', 'tower', 'tumble', 'rainbow'). */
export type Prop = { e: string; x: number; y: number; size: number; anim?: 'bob' | 'spin' | 'float' | 'pop' | 'shake' | 'rise' }

export type Page = { text: string; scene: Scene; cast: Actor[]; props?: Prop[] }
export type Scene = 'meadow' | 'pond' | 'home' | 'forest' | 'homefront' | 'ckitchen' | 'terrace' | 'beach'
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

  // ---------------- Nila's books: everyday Chennai English, full stops only ----------------
  {
    id: 'kolam',
    title: 'Nila Helps Paati',
    cover: '🌸',
    color: '#d6457c',
    scene: 'homefront',
    moral: 'When something goes wrong we can fix it together.',
    talk: 'What can you do when something you made gets spoiled?',
    whole: ['morning', 'makes', 'make', 'she', 'little', 'white', 'oh', 'no', 'cow', 'walks', 'the', 'laughs', 'says', 'we', 'again', 'now', 'flower', 'moo', 'thank', 'you', 'gives', 'jasmine', 'paati', 'nila', 'kolam'],
    pages: [
      { text: 'It is morning. Paati makes a big kolam.', scene: 'homefront', cast: [{ c: 'paati', x: 36, y: 6, size: 66 }, { c: 'thatha', x: 84, y: 12, size: 60, eyes: 'closed' }], props: [{ e: 'kolam-half', x: 56, y: 2, size: 70 }, { e: 'tumbler', x: 72, y: 12, size: 14 }, { e: 'bowl', x: 22, y: 3, size: 12 }] },
      { text: 'Nila helps. She makes little white dots.', scene: 'homefront', cast: [{ c: 'nila', x: 30, y: 4, size: 53, arms: 'hold' }, { c: 'paati', x: 76, y: 6, size: 64, eyes: 'happy' }], props: [{ e: 'kolam-dots', x: 52, y: 2, size: 64 }, { e: 'bowl', x: 44, y: 2, size: 12 }] },
      { text: 'Oh no. A cow walks on the kolam.', scene: 'homefront', cast: [{ c: 'cow', x: 58, y: 3, size: 46 }, { c: 'nila', x: 18, y: 4, size: 53, mouth: 'o', mood: 'surprised', arms: 'up' }], props: [{ e: 'kolam-smudged', x: 56, y: 1, size: 70 }] },
      { text: 'Nila is sad. Paati laughs and laughs.', scene: 'homefront', cast: [{ c: 'nila', x: 24, y: 4, size: 53, mouth: 'sad', mood: 'sad' }, { c: 'paati', x: 58, y: 6, size: 64, mouth: 'laugh', eyes: 'happy' }, { c: 'cow', x: 88, y: 3, size: 38 }], props: [{ e: 'kolam-smudged', x: 50, y: 1, size: 70 }] },
      { text: 'Paati says we can make it again.', scene: 'homefront', cast: [{ c: 'nila', x: 28, y: 4, size: 53 }, { c: 'paati', x: 64, y: 6, size: 64, arms: 'hug' }], props: [{ e: 'bowl', x: 46, y: 3, size: 14 }] },
      { text: 'Paati and Nila make the kolam again.', scene: 'homefront', cast: [{ c: 'nila', x: 28, y: 4, size: 53, arms: 'hold', eyes: 'happy' }, { c: 'paati', x: 72, y: 6, size: 64, eyes: 'happy' }], props: [{ e: 'kolam-full', x: 50, y: 2, size: 70 }, { e: 'bowl', x: 40, y: 2, size: 12 }] },
      { text: 'Now it has a big flower. The cow says moo.', scene: 'homefront', cast: [{ c: 'nila', x: 24, y: 4, size: 53, arms: 'up', mouth: 'laugh', eyes: 'happy', hop: 'loop' }, { c: 'cow', x: 84, y: 3, size: 40, mouth: 'o', mood: 'surprised' }], props: [{ e: 'kolam-flower', x: 52, y: 2, size: 70 }] },
      { text: 'Paati says thank you. She gives Nila jasmine.', scene: 'homefront', cast: [{ c: 'nila', x: 32, y: 4, size: 53, mouth: 'laugh', eyes: 'happy' }, { c: 'paati', x: 60, y: 6, size: 64, arms: 'hug', mouth: 'laugh' }, { c: 'thatha', x: 88, y: 12, size: 58, arms: 'wave' }], props: [{ e: 'kolam-flower', x: 50, y: 1, size: 66 }, { e: 'jasmine', x: 34, y: 52, size: 9 }, { e: 'tumbler', x: 78, y: 12, size: 12 }] },
    ],
  },
  {
    id: 'crow',
    title: 'Rice for the Crow',
    cover: '🍚',
    color: '#3f8f6f',
    scene: 'terrace',
    moral: 'When we share everyone gets a turn to be happy.',
    talk: 'Why did Nila give her appalam to the little crow?',
    whole: ['time', 'makes', 'rice', 'gives', 'little', 'for', 'the', 'crow', 'crows', 'goes', 'to', 'terrace', 'caw', 'one', 'comes', 'two', 'three', 'eat', 'no', 'looks', 'some', 'have', 'nila', 'amma', 'paati', 'sambar', 'appalam'],
    pages: [
      { text: 'It is lunch time. Amma makes rice and sambar.', scene: 'ckitchen', cast: [{ c: 'amma', x: 38, y: 4, size: 66 }, { c: 'nila', x: 80, y: 4, size: 53, mouth: 'o' }], props: [{ e: 'sambar', x: 58, y: 4, size: 16 }, { e: '🍚', x: 20, y: 4, size: 15 }] },
      { text: 'Paati gives Nila a little rice for the crow.', scene: 'ckitchen', cast: [{ c: 'paati', x: 32, y: 4, size: 66, arms: 'give' }, { c: 'nila', x: 74, y: 4, size: 53, arms: 'hold' }], props: [{ e: 'plate', x: 52, y: 34, size: 14 }] },
      { text: 'Nila goes up to the terrace. Caw caw.', scene: 'terrace', cast: [{ c: 'nila', x: 38, y: 4, size: 55, arms: 'hold' }, { c: 'crow', x: 80, y: 28, size: 18, flip: true }], props: [{ e: 'plate', x: 38, y: 22, size: 12 }] },
      { text: 'One crow comes. Two crows. Three crows.', scene: 'terrace', cast: [{ c: 'nila', x: 26, y: 4, size: 55, mouth: 'o', mood: 'surprised' }, { c: 'crow', x: 58, y: 28, size: 16, flip: true }, { c: 'crow', x: 73, y: 28, size: 16, flip: true }, { c: 'crow', x: 88, y: 28, size: 16, flip: true }], props: [{ e: 'plate', x: 26, y: 2, size: 12 }] },
      { text: 'The big crows eat the rice.', scene: 'terrace', cast: [{ c: 'crow', x: 46, y: 4, size: 22, mouth: 'laugh' }, { c: 'crow', x: 66, y: 4, size: 22, mouth: 'laugh', flip: true }, { c: 'nila', x: 18, y: 4, size: 53, mouth: 'laugh', eyes: 'happy' }], props: [{ e: 'plate', x: 56, y: 2, size: 14 }] },
      { text: 'A little crow gets no rice. It looks sad.', scene: 'terrace', cast: [{ c: 'crow', x: 80, y: 28, size: 13, mouth: 'sad', mood: 'sad', flip: true }, { c: 'nila', x: 34, y: 4, size: 55, mouth: 'o' }], props: [{ e: 'plate-empty', x: 56, y: 2, size: 14 }] },
      { text: 'Nila gives some appalam to the little crow.', scene: 'terrace', cast: [{ c: 'nila', x: 36, y: 4, size: 55, arms: 'hold' }, { c: 'crow', x: 70, y: 4, size: 15, mouth: 'o', mood: 'surprised', hop: 'loop', flip: true }], props: [{ e: 'appalam', x: 50, y: 22, size: 14 }] },
      { text: 'Nila and the crows have lunch. Caw caw!', scene: 'terrace', cast: [{ c: 'nila', x: 44, y: 4, size: 53, mouth: 'laugh', eyes: 'happy' }, { c: 'crow', x: 16, y: 4, size: 15 }, { c: 'crow', x: 72, y: 4, size: 15, flip: true }, { c: 'crow', x: 86, y: 4, size: 12, flip: true, mouth: 'laugh' }], props: [{ e: 'leaf', x: 44, y: 1, size: 12 }] },
    ],
  },
  {
    id: 'beach',
    title: 'A Clean Beach',
    cover: '🌊',
    color: '#2f8fc8',
    scene: 'beach',
    moral: 'We keep the beach clean so people and animals can play safely.',
    talk: 'What can we do with our rubbish when we go to the beach?',
    whole: ['go', 'to', 'the', 'beach', 'look', 'looks', 'waves', 'buys', 'corn', 'comes', 'nose', 'takes', 'there', 'are', 'more', 'all', 'they', 'clean', 'thatha', 'nila', 'splash', 'yum'],
    pages: [
      { text: 'Thatha and Nila go to the beach.', scene: 'beach', cast: [{ c: 'thatha', x: 38, y: 4, size: 66 }, { c: 'nila', x: 64, y: 4, size: 53, arms: 'wave' }], props: [{ e: '🪁', x: 82, y: 72, size: 9, anim: 'float' }] },
      { text: 'Look at the big waves. Splash splash.', scene: 'beach', cast: [{ c: 'nila', x: 40, y: 6, size: 53, arms: 'up', mouth: 'laugh', eyes: 'happy', hop: 'loop' }, { c: 'thatha', x: 76, y: 4, size: 64, mouth: 'laugh', eyes: 'happy' }], props: [{ e: '💦', x: 30, y: 40, size: 9, anim: 'pop' }, { e: '💦', x: 52, y: 44, size: 8, anim: 'pop' }, { e: '🐚', x: 14, y: 4, size: 9 }] },
      { text: 'Thatha buys hot corn. Yum yum.', scene: 'beach', cast: [{ c: 'thatha', x: 32, y: 4, size: 66, arms: 'give' }, { c: 'nila', x: 70, y: 4, size: 53, mouth: 'laugh', eyes: 'happy', arms: 'hold' }], props: [{ e: '🌽', x: 52, y: 36, size: 14 }] },
      { text: 'A puppy comes. A cup is on its nose.', scene: 'beach', cast: [{ c: 'puppy', x: 56, y: 4, size: 32, mouth: 'o', mood: 'surprised' }, { c: 'nila', x: 18, y: 4, size: 53, mouth: 'o' }, { c: 'thatha', x: 88, y: 4, size: 64, mouth: 'o' }], props: [{ e: 'cup', x: 56, y: 20, size: 10 }] },
      { text: 'Nila takes off the cup. The puppy is happy.', scene: 'beach', cast: [{ c: 'nila', x: 34, y: 4, size: 53, arms: 'hold' }, { c: 'puppy', x: 64, y: 4, size: 32, mouth: 'laugh', eyes: 'happy', hop: 'loop' }], props: [{ e: 'cup', x: 34, y: 24, size: 10 }] },
      { text: 'Nila looks. There are more cups and bags.', scene: 'beach', cast: [{ c: 'nila', x: 26, y: 4, size: 53, mouth: 'o', mood: 'sad' }], props: [{ e: 'cup', x: 52, y: 4, size: 10 }, { e: 'bag', x: 66, y: 3, size: 15 }, { e: 'cup', x: 80, y: 6, size: 9 }, { e: 'bag', x: 90, y: 2, size: 14 }, { e: '🌽', x: 44, y: 3, size: 9 }] },
      { text: 'Nila and Thatha pick them all up.', scene: 'beach', cast: [{ c: 'nila', x: 28, y: 4, size: 53, arms: 'hold' }, { c: 'thatha', x: 56, y: 4, size: 64, arms: 'give' }, { c: 'puppy', x: 84, y: 4, size: 28, mouth: 'laugh' }], props: [{ e: '🧺', x: 42, y: 3, size: 15 }, { e: 'cup', x: 84, y: 20, size: 9 }, { e: 'bag', x: 70, y: 36, size: 12 }] },
      { text: 'Into the bin they go. The beach is clean!', scene: 'beach', cast: [{ c: 'nila', x: 44, y: 4, size: 53, arms: 'up', mouth: 'laugh', eyes: 'happy', hop: 'loop' }, { c: 'thatha', x: 18, y: 4, size: 64, arms: 'wave', mouth: 'laugh' }, { c: 'puppy', x: 88, y: 4, size: 28, mouth: 'laugh', hop: 'loop' }], props: [{ e: 'bin', x: 68, y: 3, size: 24 }, { e: '🪁', x: 30, y: 76, size: 9, anim: 'float' }, { e: '🪁', x: 82, y: 82, size: 7, anim: 'float' }] },
    ],
  },
]
