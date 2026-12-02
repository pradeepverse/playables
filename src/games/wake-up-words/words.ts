import { shuffle } from '../../lib/random'

/** A picturable word. `scene` tints the picture card. `miss` limits which letters may go missing. */
export type Word = { w: string; e: string; scene: string; miss?: number[] }

/** Short-vowel words (consonant, vowel, consonant): levels 1–3. */
export const CVC: Word[] = [
  { w: 'sun', e: '☀️', scene: '#bfe6ff' },
  { w: 'cat', e: '🐱', scene: '#ffd6c2' },
  { w: 'dog', e: '🐶', scene: '#cdeec0' },
  { w: 'pig', e: '🐷', scene: '#ffd9e6' },
  { w: 'hat', e: '🎩', scene: '#e5dcff' },
  { w: 'map', e: '🗺️', scene: '#d9f2e4' },
  { w: 'bus', e: '🚌', scene: '#fff0b8' },
  { w: 'ten', e: '🔟', scene: '#d6ecff' },
  { w: 'nut', e: '🥜', scene: '#f6e2c8' },
  { w: 'bed', e: '🛏️', scene: '#e3e0ff' },
  { w: 'pen', e: '🖊️', scene: '#d4f1ff' },
  { w: 'box', e: '📦', scene: '#f5e3c7' },
  { w: 'fox', e: '🦊', scene: '#ffe1c4' },
  { w: 'bat', e: '🦇', scene: '#e2dcf5' },
  { w: 'rat', e: '🐀', scene: '#ece6e0' },
  { w: 'log', e: '🪵', scene: '#eadbc8' },
  { w: 'hut', e: '🛖', scene: '#f4e6c6' },
  { w: 'cup', e: '🥤', scene: '#ffdede' },
  { w: 'web', e: '🕸️', scene: '#e8eef5' },
  { w: 'bug', e: '🐛', scene: '#dcf5c8' },
  { w: 'leg', e: '🦵', scene: '#ffe6d6' },
  { w: 'lip', e: '👄', scene: '#ffe0e6' },
  { w: 'pin', e: '📌', scene: '#ffe0e0' },
]

/** Four-letter words with blends and -ck: level 4. */
export const LONG: Word[] = [
  { w: 'frog', e: '🐸', scene: '#d8f5c8', miss: [0, 3] },
  { w: 'drum', e: '🥁', scene: '#ffe0d0', miss: [0, 3] },
  { w: 'crab', e: '🦀', scene: '#ffd8d0', miss: [0, 3] },
  { w: 'flag', e: '🚩', scene: '#ffe4e4', miss: [0, 3] },
  { w: 'milk', e: '🥛', scene: '#e6f2ff', miss: [0, 3] },
  { w: 'hand', e: '✋', scene: '#fff0d8', miss: [0, 3] },
  { w: 'tent', e: '⛺', scene: '#dff3e6', miss: [0, 3] },
  { w: 'duck', e: '🦆', scene: '#e0f0ff', miss: [0] },
  { w: 'sock', e: '🧦', scene: '#ffe6f0', miss: [0] },
  { w: 'gift', e: '🎁', scene: '#ffe8d0', miss: [0, 3] },
  { w: 'bell', e: '🔔', scene: '#fff3c4', miss: [0] },
  { w: 'star', e: '⭐', scene: '#e6e2ff', miss: [0, 3] },
  { w: 'fish', e: '🐟', scene: '#d6f0ff', miss: [0] },
  { w: 'plug', e: '🔌', scene: '#eceaf2', miss: [0, 3] },
]

export const ALL = new Map([...CVC, ...LONG].map((x) => [x.w, x]))

export type Level = 1 | 2 | 3 | 4
export type Puzzle = { word: Word; idx: number; choices: string[]; level: Level }

const VOWELS = ['a', 'e', 'i', 'o', 'u']
// Early consonants: clear shapes and sounds. No q/x/z/v/w/j/k/f/y at first.
const EASY = ['s', 'm', 't', 'h', 'c', 'r', 'n', 'l', 'p', 'b', 'g', 'd']
const MORE = [...EASY, 'f', 'k', 'w', 'j', 'v', 'z']

// Pairs that look alike (b/d/p/q, m/n, u/n, i/l) or sound alike for Tamil speakers
// (p/b, t/d, k/g, c/k, v/w, f/p, s/z). Kept apart until level 4.
const CONFUSE = [['b', 'd', 'p', 'q'], ['m', 'n'], ['u', 'n'], ['i', 'l'], ['t', 'd'], ['c', 'k', 'g'], ['v', 'w'], ['f', 'p'], ['s', 'z'], ['c', 's']]
const confusable = (a: string, b: string) => CONFUSE.some((g) => g.includes(a) && g.includes(b))

const swapAt = (w: string, i: number, ch: string) => w.slice(0, i) + ch + w.slice(i + 1)

/** A different real word made by putting `ch` in the gap (for "silly swaps"), if we have its picture. */
export function sillyWord(word: Word, idx: number, ch: string): Word | undefined {
  const other = ALL.get(swapAt(word.w, idx, ch))
  return other && other.w !== word.w ? other : undefined
}

/** Picks the letter choices: the answer plus distractors that are clearly different early on. */
export function makeChoices(word: Word, idx: number, level: Level, n: number, vowelsSeen: number): string[] {
  const ans = word.w[idx]
  const isVowel = VOWELS.includes(ans)
  let pool = isVowel ? (vowelsSeen < 5 ? ['a', 'o', 'u'] : VOWELS) : level >= 4 ? MORE : EASY
  pool = pool.filter((l) => l !== ans && (level >= 4 || !confusable(ans, l)))
  const picked: string[] = []
  // About 40% of the time include a letter that makes another real word: a silly swap.
  const swaps = shuffle(pool.filter((l) => sillyWord(word, idx, l)))
  if (swaps.length && Math.random() < 0.45) picked.push(swaps[0])
  for (const l of shuffle(pool)) {
    if (picked.length >= n - 1) break
    if (picked.includes(l) || picked.some((x) => confusable(x, l) && level < 4)) continue
    picked.push(l)
  }
  return shuffle([ans, ...picked])
}

/** Where the gap goes for each level. */
export function gapFor(word: Word, level: Level): number {
  if (word.w.length === 4) {
    const ok = word.miss ?? [0]
    return ok[Math.floor(Math.random() * ok.length)]
  }
  if (level === 1) return 0
  if (level === 2) return 2
  return 1
}
