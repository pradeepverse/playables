/**
 * Kili's ears and brain: turns what the child actually said into Kili's reply.
 *
 * - `matchOpt` finds which picture she named (keywords, negatives first).
 * - `echo` says her own words back to her ("I eated dosa" → "Oh, you ate dosa!"):
 *   pronouns flipped, common grammar slips recast, never called wrong.
 * - `kiliAnswers` lets her ask Kili anything (name, food, home…).
 * Pure functions, no React, so gen-phrases can pre-record the fixed lines.
 */
import { pick } from '../../lib/random'

/** A picture she can name or tap. `keys` are words that mean it; `recast` is Kili's full-sentence reply. */
export type Opt = { pic: string; keys: string[]; recast?: string; neg?: boolean }

export const norm = (s: string) => ` ${s.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()} `
const has = (said: string, w: string) => said.includes(norm(w))

export const YES = ['yes', 'yeah', 'yep', 'ya', 'yah', 'yess', 'ok', 'okay', 'sure', 'of course', 'i do', 'it is', 'true', 'right', 'correct', 'aama', 'haan']
export const NO = ['no', 'nope', 'nah', 'not', "don't", 'dont', 'do not', "can't", 'cant', 'cannot', 'never', "isn't", "doesn't", 'false', 'wrong', 'illa', 'vendam']
export const said = (text: string | undefined, words: string[]) => !!text && words.some((w) => has(norm(text), w))
export const saysNo = (text?: string) => said(text, NO)
export const saysYes = (text?: string) => !saysNo(text) && said(text, YES)

/** Words a picture can be called (in English, plus a few Tamil family words she may use). */
export const WORDS: Record<string, string[]> = {
  '😀': ['happy', 'smile', 'smiling', 'laugh'],
  '😊': ['fine', 'good', 'happy', 'great', 'okay'],
  '😢': ['sad', 'cry', 'crying', 'tears'],
  '😴': ['sleepy', 'sleep', 'sleeping', 'tired'],
  '😠': ['angry', 'cross', 'mad'],
  '🤩': ['excited', 'wow', 'star'],
  '😨': ['scared', 'afraid', 'fear', 'frightened'],
  '😫': ['tired', 'sleepy'],
  '👨': ['father', 'dad', 'daddy', 'appa', 'papa'],
  '👩': ['mother', 'mom', 'mummy', 'mum', 'mama', 'amma'],
  '👵': ['grandma', 'granny', 'grandmother', 'paati', 'patti', 'ammamma'],
  '👴': ['grandpa', 'grandfather', 'thatha', 'tatha'],
  '👦': ['brother', 'boy', 'anna', 'thambi'],
  '👧': ['sister', 'girl', 'akka', 'thangachi'],
  '🍌': ['banana', 'bananas', 'yellow'],
  '🍎': ['apple', 'red'],
  '🥭': ['mango', 'mangoes'],
  '🥕': ['carrot', 'orange'],
  '🍅': ['tomato', 'tomatoes'],
  '🧅': ['onion'],
  '🥛': ['milk', 'white'],
  '🥒': ['cucumber', 'bitter gourd', 'gourd', 'green'],
  '🚗': ['car'],
  '🧸': ['teddy', 'bear', 'toy', 'doll'],
  '⚽': ['ball', 'football'],
  '🪀': ['yoyo', 'yo yo'],
  '🐶': ['dog', 'puppy'],
  '🐱': ['cat', 'kitten', 'kitty'],
  '🐮': ['cow'],
  '🍕': ['pizza'],
  '📷': ['camera', 'photo'],
  '🖍️': ['crayon', 'crayons', 'colour pencil', 'pencil'],
  '🛏️': ['bed', 'bedroom', 'pillow', 'sleep'],
  '🍳': ['kitchen', 'cook', 'cooking'],
  '🛁': ['bath', 'bathroom', 'bathtub', 'tub'],
  '🛋️': ['hall', 'sofa', 'living room', 'couch'],
  '📥': ['in', 'inside', 'into'],
  '⬆️': ['on', 'on top', 'top', 'above'],
  '⬇️': ['under', 'below', 'underneath', 'beneath'],
  '🫣': ['behind', 'back'],
  '↔️': ['near', 'next to', 'beside'],
  '🪑': ['chair', 'table'],
  '📦': ['box'],
  '👟': ['shoe', 'shoes'],
  '🧺': ['basket'],
  '🪴': ['plant', 'tree', 'pot plant'],
  '♚': ['king'],
  '♛': ['queen'],
  '♞': ['knight', 'horse'],
  '♜': ['rook', 'castle', 'elephant'],
  '♝': ['bishop', 'camel'],
  '🏊': ['swim', 'swimming'],
  '🏃': ['run', 'running'],
  '💃': ['dance', 'dancing'],
  '🦁': ['lion'],
  '🐘': ['elephant'],
  '🐄': ['cow'],
  '🦜': ['parrot', 'bird'],
  '🐒': ['monkey'],
  '🛝': ['park', 'slide', 'swing', 'play'],
  '🏪': ['shop', 'store', 'buy', 'market'],
  '🏥': ['hospital', 'doctor'],
  '🛕': ['temple', 'pray', 'god'],
  '🚏': ['bus stop', 'bus'],
  '🪨': ['stone', 'stones', 'rock', 'rocks', 'pebble'],
  '💧': ['water'],
  '🏺': ['pot', 'jar'],
  '🐦‍⬛': ['crow'],
  '🥵': ['thirsty', 'hot'],
  '🚰': ['wash', 'washing', 'washed', 'tap'],
  '🔪': ['cut', 'cutting', 'knife'],
  '🥣': ['mix', 'mixing', 'mixed', 'bowl'],
  '😋': ['eat', 'eating', 'ate', 'yummy', 'drank', 'drink', 'tasty'],
  '🌅': ['morning', 'woke', 'wake'],
  '🏫': ['school'],
  '🎹': ['piano', 'music'],
  '🌙': ['night', 'slept', 'sleep', 'bed'],
  '♟️': ['chess'],
  '🎨': ['draw', 'drawing', 'paint', 'painting', 'colour'],
  '🩷': ['pink'],
  '💙': ['blue'],
  '💜': ['purple', 'violet'],
  '💛': ['yellow'],
  '🍚': ['rice', 'lemon rice', 'curd rice', 'sambar'],
  '🫓': ['dosa', 'chapati', 'roti'],
  '🍙': ['idli', 'idly'],
  '👏': ['clap', 'clapping'],
  '🦘': ['jump', 'jumping', 'hop'],
  '👃': ['nose'],
  '🙆': ['head'],
  '🤷': ['shoulders', 'shoulder'],
  '🦵': ['knees', 'knee', 'legs', 'leg'],
  '🦶': ['toes', 'toe', 'feet', 'foot'],
  '👂': ['ears', 'ear', 'hear'],
  '👀': ['eyes', 'eye', 'see'],
  '🙌': ['hands', 'hand', 'hands up'],
  '👍': YES,
  '👎': NO,
  '🙅': NO,
}

const STOP = new Set(
  'i me my we our you your he she it they the a an is am are was were be to of in on at and or but so with for this that it\'s is not do does did can will yes no please here there now then very too also just like love play want have has had go going went'.split(' '),
)

/** Content words of a sentence (for matching her answer to a picture). */
const contentWords = (s: string) => norm(s).trim().split(' ').filter((w) => w.length > 2 && !STOP.has(w))

const NEG_PICS = new Set(['👎', '🙅'])

/**
 * Turns pictures (with the sentence each one stands for) into options she can
 * name: the picture's words plus any word only its sentence has.
 */
export function optsFor(items: { pic: string; say?: string }[]): Opt[] {
  const words = items.map((it) => contentWords(it.say ?? ''))
  return items.map((it, n) => {
    const own = words[n].filter((w) => !words.some((o, m) => m !== n && o.includes(w)))
    const neg = NEG_PICS.has(it.pic) || /\b(don't|can't|not|no)\b/i.test(it.say ?? '')
    return { pic: it.pic, keys: [...(WORDS[it.pic] ?? []), ...own], recast: it.say ? recast(it.say) : undefined, neg }
  })
}

/** Which option did she name? Negative options win when she says no / don't. */
export function matchOpt(texts: (string | undefined)[], opts: Opt[]): Opt | undefined {
  for (const t of texts) {
    if (!t) continue
    const s = norm(t)
    const neg = saysNo(t)
    const hits = opts.filter((o) => o.keys.some((k) => !(o.neg && NO.includes(k)) && has(s, k)))
    const negOpt = opts.find((o) => o.neg)
    if (neg && negOpt) return negOpt
    const best = hits.find((o) => !o.neg) ?? hits[0]
    if (best) return best
    if (!neg && opts.some((o) => o.neg) && saysYes(t)) return opts.find((o) => !o.neg)
  }
  return undefined
}

// ---------------- echo: her words, back in Kili's mouth ----------------

/** Common slips → the form Kili models (recasting, never correcting). */
const SLIPS: [RegExp, string][] = [
  [/\beated\b/g, 'ate'],
  [/\bgoed\b/g, 'went'],
  [/\brunned\b/g, 'ran'],
  [/\bbuyed\b/g, 'bought'],
  [/\bdrinked\b/g, 'drank'],
  [/\bsleeped\b/g, 'slept'],
  [/\bcomed\b/g, 'came'],
  [/\bmaked\b/g, 'made'],
  [/\bsinged\b/g, 'sang'],
  [/\bswimmed\b/g, 'swam'],
  [/\bfalled\b/g, 'fell'],
  [/\bseed\b/g, 'saw'],
  [/\bwrited\b/g, 'wrote'],
  [/\bdrawed\b/g, 'drew'],
  [/\bcatched\b/g, 'caught'],
  [/\bbringed\b/g, 'brought'],
  [/\bthinked\b/g, 'thought'],
  [/\bteached\b/g, 'taught'],
  [/\bsitted\b/g, 'sat'],
  [/\bcutted\b/g, 'cut'],
  [/\bputted\b/g, 'put'],
  [/\bgived\b/g, 'gave'],
  [/\btaked\b/g, 'took'],
  [/\btelled\b/g, 'told'],
  [/\bflied\b/g, 'flew'],
  [/\bbreaked\b/g, 'broke'],
  [/\bfinded\b/g, 'found'],
  [/\bgetted\b/g, 'got'],
  [/\bdoed\b/g, 'did'],
  [/\bwinned\b/g, 'won'],
  [/\bfoots\b/g, 'feet'],
  [/\bmouses\b/g, 'mice'],
  [/\bchilds\b/g, 'children'],
  [/\b(he|she|it) don't\b/g, "$1 doesn't"],
  [/\b(he|she|it) have\b/g, '$1 has'],
  [/\bmore better\b/g, 'better'],
]

const OBJ_BEFORE = new Set('to with for at from about than love like see thank help tell give hug miss know call show ask and or'.split(' '))

/** "I like my dog" → "you like your dog"; "you are my friend" → "I am your friend". */
export function flip(text: string): string {
  const toks = text.replace(/[’]/g, "'").split(/\s+/).filter(Boolean)
  const out = toks.map((w, n) => {
    const prev = toks[n - 1]?.toLowerCase().replace(/[^a-z']/g, '')
    const bare = w.toLowerCase().replace(/[^a-z']/g, '')
    const tail = w.slice(w.toLowerCase().indexOf(bare) + bare.length)
    const map: Record<string, string> = {
      i: 'you',
      "i'm": "you're",
      im: "you're",
      "i've": "you've",
      "i'll": "you'll",
      my: 'your',
      me: 'you',
      mine: 'yours',
      myself: 'yourself',
      we: 'you',
      "we're": "you're",
      our: 'your',
      us: 'you',
      your: 'my',
      yours: 'mine',
      "you're": "I'm",
      "you've": "I've",
      "you'll": "I'll",
      yourself: 'myself',
      you: prev && OBJ_BEFORE.has(prev) ? 'me' : 'I',
    }
    let r = map[bare]
    if (bare === 'am' && (prev === 'i')) r = 'are'
    if (bare === 'are' && prev === 'you') r = 'am'
    if (bare === 'were' && prev === 'you') r = 'was'
    if (bare === 'was' && prev === 'i') r = 'were'
    return r ? r + tail : w
  })
  return out
    .join(' ')
    .replace(/\byou is\b/g, 'you are')
    .replace(/\byou has\b/g, 'you have')
    .replace(/\byou does\b/g, 'you do')
    .replace(/\bI are\b/g, 'I am')
    .replace(/\bI is\b/g, 'I am')
    .replace(/\bi\b/g, 'I')
}

export const fixSlips = (s: string) => SLIPS.reduce((acc, [re, to]) => acc.replace(new RegExp(re.source, 'gi'), to), s)

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Lower-case the first letter for "Oh, …", but keep "I" and names. */
const low = (s: string) => (/^(I\b|I'|[A-Z][a-z]+\b(?<!\b(?:You|Your|My|It|This|That|The|A|An|We|He|She|They|Yes|No|First|Then|Next|Finally|Yesterday|Today)))/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))
const wordsOf = (s?: string) => (s ? s.trim().split(/\s+/).filter(Boolean).length : 0)

/** Kili's full-sentence version of a learner line: "I am washing the apple." → "You are washing the apple." */
export function recast(line: string): string {
  return cap(flip(fixSlips(line.replace(/^(I think|Is it) /i, (m) => (/^is/i.test(m) ? 'It is ' : ''))).replace(/\?$/, '!')))
    .replace(/([.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\bnithu\b/gi, 'Nithu')
    .replace(/\bkili\b/gi, 'Kili')
    .replace(/\bamma\b/gi, 'Amma')
    .replace(/\bgrandma\b/gi, 'Grandma')
}

const QWORDS = ['what', 'whats', "what's", 'where', 'wheres', "where's", 'who', 'whos', "who's", 'why', 'how', 'when', 'which']
const QNEXT = new Set(['is', 'are', 'do', 'does', 'did', 'can', 'will', 'was', 'were', 'you', 'your', 'old', 'much', 'many', 'about', 'colour', 'color', 'time', 'food'])
const AUX = ['can you', 'do you', 'are you', 'did you', 'will you', 'is it', 'is your', 'have you', 'does it']

/** The question part of what she said ("I am fine, how are you" → "how are you"), if any. */
export function questionIn(text?: string): string | undefined {
  if (!text) return
  const w = norm(text).trim().split(' ')
  for (let n = 0; n < w.length; n++) {
    const two = `${w[n]} ${w[n + 1] ?? ''}`
    if ((QWORDS.includes(w[n]) && (n < 2 || QNEXT.has(w[n + 1] ?? ''))) || (n < 3 && AUX.includes(two))) return w.slice(n).join(' ')
  }
  if (text.trim().endsWith('?')) return text
}
export const isQuestion = (text?: string) => questionIn(text) !== undefined

const SAD = ['sad', 'tired', 'sick', 'angry', 'scared', 'hurt', 'cry', 'crying', 'bored', 'not well', 'not good', 'not fine', 'bad', 'upset', 'pain', 'fever', 'hungry', 'sleepy', 'afraid']

/** Little things Kili always answers the same way. */
export const CANNED: { on: string[]; kili: string; whole?: boolean }[] = [
  { on: ['i love you', 'love you kili'], kili: 'I love you too! You are my best friend!' },
  { on: ['thank you', 'thanks'], kili: 'You are welcome!', whole: true },
  { on: ['sorry'], kili: "That's okay! Don't worry!", whole: true },
  { on: ['bye', 'bye bye', 'see you', 'good night'], kili: 'Bye-bye! See you soon!', whole: true },
  { on: ['hello', 'hi', 'hey', 'hello kili', 'hi kili', 'vanakkam'], kili: 'Hello, hello! I am so happy to see you!', whole: true },
]

/** Kili's answers when she asks Kili something. Checked in order. */
export const FACTS: { on: string[]; kili: string }[] = [
  { on: ['your name', 'who are you'], kili: 'My name is Kili! I am a green parrot.' },
  { on: ['how are you'], kili: 'I am very happy, thank you!' },
  { on: ['how old', 'your age'], kili: 'I am three years old!' },
  { on: ['doing'], kili: 'I am eating a mango! Yum yum!' },
  { on: ['eat', 'food', 'hungry', 'lunch', 'breakfast'], kili: 'I like to eat mangoes and green chillies!' },
  { on: ['drink'], kili: 'I drink water from the river!' },
  { on: ['live', 'your house', 'your home', 'where are you'], kili: 'I live in a big mango tree in Chennai!' },
  { on: ['colour', 'color'], kili: 'My favourite colour is green, like me!' },
  { on: ['friend'], kili: 'You are my best friend!' },
  { on: ['fly'], kili: 'Yes, I can fly! Whoosh!' },
  { on: ['sing', 'song'], kili: 'Yes! La la la! I love to sing!' },
  { on: ['dance'], kili: 'Yes! Look, I am dancing!' },
  { on: ['chess'], kili: 'I like chess, but you are better at it!' },
  { on: ['play', 'game'], kili: 'I love to play hide and seek!' },
  { on: ['school'], kili: 'I go to the tree school!' },
  { on: ['sleep', 'bed'], kili: 'I sleep in my nest at night.' },
  { on: ['why'], kili: 'Because they are sweet and yummy!' },
  { on: ['like', 'love', 'favourite', 'favorite'], kili: 'I like talking with you!' },
  { on: ['where'], kili: 'I am up in my tree!' },
  { on: ['who'], kili: 'I am Kili, your parrot friend!' },
]
export const GOOD_QUESTION = 'Ooh, good question! Hmm… I think yes!'

export function cannedReply(text?: string): string | undefined {
  if (!text) return
  const s = norm(text)
  for (const c of CANNED) {
    if (!c.on.some((w) => has(s, w))) continue
    if (c.whole && wordsOf(text) > c.on.reduce((m, w) => Math.max(m, w.split(' ').length), 0) + 1) continue
    return c.kili
  }
}

export function kiliAnswers(text: string): string {
  const s = norm(text)
  return FACTS.find((f) => f.on.some((w) => has(s, w)))?.kili ?? GOOD_QUESTION
}

export const REACT = ['How lovely!', 'Wow!', 'I love that!', 'How nice!', 'That is so cool!', 'Super!']
export const REACT_SAD = ['Oh no! Here is a big hug for you!', 'Aww. I am here with you!']
export const REACT_NO = ['I see!', 'Okay! Thank you for telling me!']
export const LONG = 'I love listening to you! You talk so well!'

/** "Oh, you ate dosa! How lovely!" — her own answer, said back the right way. */
export function echo(text: string): string {
  // Drop a question she tacked on ("I am fine, how are you") and any thank-you.
  let t = text.replace(/\b(thank you|thanks|please)\b/gi, ' ')
  const s = norm(t).trim().split(' ')
  const q = s.findIndex((w, n) => n > 1 && ['how', 'what', 'where', 'who', 'why', 'and you'].includes(w))
  if (q > 0) t = s.slice(0, q).join(' ')
  t = t.replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()
  if (!t) return pick(REACT)
  if (wordsOf(t) > 12) return LONG
  // Just "no" / "no I don't": no need to say it back.
  if (saysNo(t) && norm(t).trim().split(' ').every((w) => [...NO, 'i', 'it', 'we', 'do', 'am', 'is', 'thank', 'you'].includes(w))) return pick(REACT_NO)
  const back = recast(t)
  if (said(text, SAD)) return `Oh, ${low(back)}. ${pick(REACT_SAD)}`
  if (saysNo(text)) return `${back}. ${pick(REACT_NO)}`
  if (/^(yes|yeah|yep|ya)\b/i.test(back) && wordsOf(t) > 1) return `${back.replace(/^(\w+)[,\s]+/, '$1, ')}! ${pick(REACT)}`
  return wordsOf(t) <= 2 ? `${back}! ${pick(REACT)}` : `Oh, ${low(back)}! ${pick(REACT)}`
}

/**
 * Kili's reply to one answer in a chat.
 * `asked`: Kili had just asked her something (so echo her answer).
 * `scripted`: Kili's next line already answers her (role-play), so stay quiet.
 */
export function replyTo(a: { text?: string; tapped?: Opt; matched?: Opt }, ctx: { asked: boolean; scripted: boolean }): string | null {
  if (a.tapped) return a.tapped.recast ?? null
  const text = a.text
  if (!text) return null
  const canned = cannedReply(text)
  if (canned && !ctx.scripted) return canned
  const q = questionIn(text)
  // She asked Kili something: answer it (unless Kili's next line already does).
  if (q) {
    if (ctx.scripted) return ctx.asked && norm(text).indexOf(norm(q)) > 2 ? echo(text) : null
    return kiliAnswers(q)
  }
  if (!ctx.asked) return ctx.scripted ? null : echo(text)
  // A one-word answer that names a picture: Kili says the full sentence.
  if (a.matched?.recast && wordsOf(text) <= 2) return `${cap(text.trim())}! ${a.matched.recast}`
  return echo(text)
}
