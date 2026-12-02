/**
 * Splitting words into sounds for "tap a word to sound it out".
 * Each grapheme maps to one recorded phoneme clip (phrases.json keys "ph_<id>").
 */

/** Words read whole (they don't follow the rules yet): shown with a little heart. */
export const TRICKY = new Set([
  'a', 'the', 'i', 'to', 'no', 'go', 'he', 'she', 'we', 'me', 'be', 'was', 'you', 'they', 'all', 'are', 'my',
  'her', 'said', 'have', 'like', 'so', 'do', 'some', 'come', 'of', 'what', 'friends', 'share', 'sorry', 'say', 'ellie',
  'pfft', // a noise word: just say it
])

// Longest first. Double letters and -ck are one sound.
const MULTI = ['igh', 'tch', 'sh', 'ch', 'th', 'wh', 'ck', 'ng', 'qu', 'ee', 'oo', 'ai', 'ay', 'oa', 'ar', 'or', 'ur', 'er', 'ow', 'oi', 'oy', 'll', 'ss', 'ff', 'zz', 'tt', 'pp', 'dd', 'gg', 'nn', 'mm', 'bb', 'rr']

/** Grapheme → phoneme clip id. */
const SOUND: Record<string, string> = {
  a: 'a', b: 'b', c: 'k', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'i', j: 'j', k: 'k', l: 'l', m: 'm', n: 'n',
  o: 'o', p: 'p', r: 'r', s: 's', t: 't', u: 'u', v: 'v', w: 'w', x: 'x', y: 'y', z: 'z',
  ck: 'k', ll: 'l', ss: 's', ff: 'f', zz: 'z', tt: 't', pp: 'p', dd: 'd', gg: 'g', nn: 'n', mm: 'm', bb: 'b', rr: 'r',
  sh: 'sh', ch: 'ch', tch: 'ch', th: 'th', wh: 'w', ng: 'ng', qu: 'qu', ee: 'ee', oo: 'oo', ai: 'ai', ay: 'ai',
  oa: 'oa', ar: 'ar', or: 'or', ur: 'ur', er: 'ur', ow: 'ow', oi: 'oi', oy: 'oi', igh: 'igh',
}

/** Hand-set splits where the rules would be wrong. [grapheme, phoneme] */
const OVERRIDE: Record<string, [string, string][]> = {
  is: [['i', 'i'], ['s', 'z']],
  his: [['h', 'h'], ['i', 'i'], ['s', 'z']],
  has: [['h', 'h'], ['a', 'a'], ['s', 'z']],
}

export type Sound = { g: string; ph: string }

/** "ship" → [{ g: 'sh' }, { g: 'i' }, { g: 'p' }], each with the phoneme clip to play. */
export function soundsOf(word: string): Sound[] {
  const w = word.toLowerCase()
  if (OVERRIDE[w]) return OVERRIDE[w].map(([g, ph]) => ({ g, ph }))
  const out: Sound[] = []
  for (let i = 0; i < w.length; ) {
    const m = MULTI.find((g) => w.startsWith(g, i))
    const g = m ?? w[i]
    out.push({ g, ph: SOUND[g] ?? g })
    i += g.length
  }
  const last = out[out.length - 1]
  const before = out[out.length - 2]
  // happy, puppy: a final y after a consonant says "ee"
  if (out.length > 2 && last.g === 'y') last.ph = 'ee'
  // bags, dogs: a final s after a voiced sound says "z"
  if (last.g === 's' && before && /^(b|d|g|l|m|n|r|v|w|ll|ee|oo|ar|or|ur|ow|oi|ai)$/.test(before.g)) last.ph = 'z'
  return out
}

/** Strips punctuation; keeps the original case for display. */
export function bare(token: string): string {
  return token.replace(/[^A-Za-z']/g, '').replace(/'s$/, '')
}

export const isTricky = (word: string) => TRICKY.has(word.toLowerCase())

/** Phoneme clip ids we record (keys "ph_<id>" in phrases.json). */
export const PHONEMES = [...new Set(Object.values(SOUND).concat(['z']))]
