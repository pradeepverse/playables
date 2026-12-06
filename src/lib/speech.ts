/**
 * Spoken prompts: the main "UI" for kids who can't read yet.
 *
 * Voice lookup order for each phrase:
 *   1. a pre-recorded narrator clip (public/voice/, made by `npm run voices`)
 *   2. the device's built-in voice for that language
 *
 * Games should write their lines in a `phrases.json` (English + Tamil) and
 * call `say(phrases.key)`. That picks the parent's chosen language and is what
 * `npm run voices` turns into clips. `speak('plain text')` still works for
 * one-offs, but only gets a clip if that exact text is in some phrases file.
 */
import manifest from '../voice/manifest.json'
import timingsJson from '../voice/timings.json'
import common from '../voice/common.phrases.json'
import { getLang, type Lang } from './settings'

/** One line in every language. English is required; Tamil falls back to it. */
export type Phrase = { en: string; ta?: string }
/** What `say` accepts: a phrase, plain text, or a sequence of them spoken back to back. */
export type Sayable = Phrase | string | Sayable[]

const clips = manifest as Record<string, string>
/** Per-clip word timings ([word, startSec, endSec]) for phrases recorded with "timed": true. */
const timings = timingsJson as unknown as Record<string, [string, number, number][]>

/** Shared lines every game can use: praise, numbers 0–20, colours. */
export const phrases = common satisfies Record<string, Phrase>

/** Number word as a phrase, e.g. numberPhrase(3) → { en: 'three', ta: 'மூன்று' }. */
export function numberPhrase(n: number): Phrase {
  return (phrases as Record<string, Phrase>)[`n${n}`] ?? { en: String(n), ta: String(n) }
}

export const NUMBER_WORDS = Array.from({ length: 21 }, (_, n) => numberPhrase(n).en)

/** Text for a phrase in the chosen language, e.g. for an on-screen label. */
export function textOf(p: Phrase | string, lang: Lang = getLang()): string {
  return typeof p === 'string' ? p : (lang === 'ta' && p.ta) || p.en
}

const isTamil = (s: string) => /[஀-௿]/.test(s)

// ---------- device voices (fallback) ----------

const deviceVoice: Partial<Record<Lang, SpeechSynthesisVoice | null>> = {}

function pickVoices() {
  if (!('speechSynthesis' in window)) return
  const all = speechSynthesis.getVoices()
  const own = navigator.language.toLowerCase()
  for (const l of ['en', 'ta'] as Lang[]) {
    const voices = all.filter((v) => v.lang.toLowerCase().startsWith(l))
    deviceVoice[l] =
      voices.find((v) => v.lang.toLowerCase() === own && v.localService) ??
      voices.find((v) => v.lang.toLowerCase() === own) ??
      (l === 'ta' ? voices.find((v) => v.lang.toLowerCase() === 'ta-in') : undefined) ??
      voices.find((v) => v.localService) ??
      voices[0] ??
      null
  }
}

if ('speechSynthesis' in window) {
  pickVoices()
  speechSynthesis.addEventListener('voiceschanged', pickVoices)
}

export type SpeakOptions = { rate?: number; pitch?: number; lang?: Lang }

// Each say/speak bumps this, so an older sequence stops when a newer one starts.
let generation = 0
let audio: HTMLAudioElement | null = null

function playClip(src: string, gen: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (gen !== generation) return resolve(true)
    const a = new Audio(`${import.meta.env.BASE_URL}${src}`)
    audio = a
    let settled = false
    const done = (ok: boolean) => {
      if (settled) return
      settled = true
      if (audio === a) audio = null
      resolve(ok)
    }
    a.onended = () => done(true)
    a.onerror = () => done(false)
    a.onpause = () => done(true) // stopped by a newer line
    a.play().catch(() => done(false))
  })
}

function speakDevice(text: string, lang: Lang, rate: number, pitch: number): Promise<void> {
  if (!('speechSynthesis' in window)) return Promise.resolve()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    const v = deviceVoice[lang]
    if (v) u.voice = v
    u.lang = v?.lang ?? (lang === 'ta' ? 'ta-IN' : 'en-US')
    u.rate = rate
    u.pitch = pitch
    // Some browsers never fire `end`, so resolve after a length-based guess too.
    const fallback = window.setTimeout(resolve, 1500 + text.length * 90)
    const done = () => {
      window.clearTimeout(fallback)
      resolve()
    }
    u.onend = done
    u.onerror = done
    speechSynthesis.speak(u)
  })
}

function flatten(s: Sayable, out: Sayable[] = []): (Phrase | string)[] {
  if (Array.isArray(s)) s.forEach((x) => flatten(x, out))
  else out.push(s)
  return out as (Phrase | string)[]
}

/**
 * Says a phrase (or a sequence, e.g. `[phrases.youFound, numberPhrase(3)]`) in
 * the parent's chosen language, cutting off anything still being said (kids
 * tap fast). Resolves when finished.
 */
export async function say(what: Sayable, { rate = 0.9, pitch = 1.15, lang }: SpeakOptions = {}): Promise<void> {
  stopSpeaking()
  const gen = generation
  const chosen = lang ?? getLang()
  for (const part of flatten(what)) {
    if (gen !== generation) return
    const text = textOf(part, chosen)
    if (!text) continue
    // A plain string is in whatever script it's written in.
    const l: Lang = typeof part === 'string' ? (isTamil(text) ? 'ta' : 'en') : chosen === 'ta' && part.ta ? 'ta' : 'en'
    const clip = clips[`${l}|${text}`]
    if (clip && (await playClip(clip, gen))) continue
    if (gen !== generation) return
    await speakDevice(text, l, rate, pitch)
  }
}

/** Says plain text (same as `say(text)`). Prefer `say(phrase)` so Tamil works. */
export function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  return say(text, opts)
}

export function stopSpeaking() {
  generation++
  for (const a of extras.splice(0)) a.pause()
  if (audio) {
    audio.pause()
    audio = null
  }
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

// ---------- children's voices ----------

// Chorus copies that play alongside `audio`, stopped together with it.
const extras: HTMLAudioElement[] = []

function playKidClip(src: string, gen: number, rate: number, voices: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (gen !== generation) return resolve(true)
    const make = (r: number) => {
      const a = new Audio(`${import.meta.env.BASE_URL}${src}`)
      a.preservesPitch = false // faster = higher: sounds like a child
      a.playbackRate = r
      return a
    }
    const lead = make(rate)
    audio = lead
    let settled = false
    const done = (ok: boolean) => {
      if (settled) return
      settled = true
      if (audio === lead) audio = null
      resolve(ok)
    }
    lead.onended = () => done(true)
    lead.onerror = () => done(false)
    lead.onpause = () => done(true)
    lead.play().catch(() => done(false))
    for (let i = 1; i < voices; i++) {
      const a = make(rate * (1 + (i % 2 ? 0.05 : -0.04) * Math.ceil(i / 2)))
      a.volume = 0.55
      extras.push(a)
      window.setTimeout(() => gen === generation && void a.play().catch(() => {}), 40 + i * 55)
    }
  })
}

/**
 * Says a line as a child would: the narrator's clip played a little faster and
 * higher. `voices` > 1 makes a whole class chorus ("Good mor-ning, tea-cher!").
 */
export async function sayKid(what: Sayable, { voices = 1, rate = 1.14, lang }: { voices?: number; rate?: number; lang?: Lang } = {}): Promise<void> {
  stopSpeaking()
  const gen = generation
  const chosen = lang ?? getLang()
  for (const part of flatten(what)) {
    if (gen !== generation) return
    const { text, l, clip } = clipKey(part, chosen)
    if (!text) continue
    if (clip && (await playKidClip(clip, gen, rate, voices))) continue
    if (gen !== generation) return
    await speakDevice(text, l, 1, 1.7)
  }
}

/** True once at least one narrator clip has been generated (for the credit line). */
export const hasRecordedVoices = Object.keys(clips).length > 0

// ---------- reading along (storybooks) ----------

function clipKey(p: Phrase | string, lang: Lang): { text: string; l: Lang; clip?: string } {
  const text = textOf(p, lang)
  const l: Lang = typeof p === 'string' ? (isTamil(text) ? 'ta' : 'en') : lang === 'ta' && p.ta ? 'ta' : 'en'
  return { text, l, clip: clips[`${l}|${text}`] }
}

/** Word timings for a phrase's recorded clip, if it was recorded with "timed": true. */
export function wordTimesOf(p: Phrase | string, lang: Lang = getLang()): [string, number, number][] | undefined {
  const { clip } = clipKey(p, lang)
  return clip ? timings[clip] : undefined
}

/**
 * Says a sentence and calls `onWord(i)` as each word starts (karaoke), then
 * `onWord(-1)` at the end. Uses the recorded clip's word timings, or the
 * device voice's word-boundary events.
 */
export async function sayAlong(p: Phrase | string, onWord: (i: number) => void, lang: Lang = getLang()): Promise<void> {
  stopSpeaking()
  const gen = generation
  const { text, l, clip } = clipKey(p, lang)
  const times = clip ? timings[clip] : undefined
  if (clip && times) {
    await new Promise<void>((resolve) => {
      const a = new Audio(`${import.meta.env.BASE_URL}${clip}`)
      audio = a
      let raf = 0
      let last = -1
      const tick = () => {
        let i = -1
        for (let k = 0; k < times.length; k++) if (a.currentTime >= times[k][1] - 0.05) i = k
        if (i !== last) onWord((last = i))
        raf = requestAnimationFrame(tick)
      }
      const done = () => {
        cancelAnimationFrame(raf)
        if (audio === a) audio = null
        resolve()
      }
      a.onended = done
      a.onerror = done
      a.onpause = done
      a.play().then(() => (raf = requestAnimationFrame(tick)), done)
    })
    if (gen === generation) onWord(-1)
    return
  }
  // Device voice: follow its word boundaries where the browser reports them.
  if (!('speechSynthesis' in window)) return
  const starts: number[] = []
  text.replace(/\S+/g, (m, at: number) => (starts.push(at), m))
  await new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    const v = deviceVoice[l]
    if (v) u.voice = v
    u.lang = v?.lang ?? (l === 'ta' ? 'ta-IN' : 'en-US')
    u.rate = 0.85
    u.pitch = 1.1
    u.onboundary = (e) => {
      if (gen !== generation) return
      let i = 0
      for (let k = 0; k < starts.length; k++) if (e.charIndex >= starts[k]) i = k
      onWord(i)
    }
    const fallback = window.setTimeout(resolve, 2000 + text.length * 110)
    u.onend = u.onerror = () => {
      window.clearTimeout(fallback)
      resolve()
    }
    speechSynthesis.speak(u)
  })
  if (gen === generation) onWord(-1)
}

/**
 * Says word number `index` of a recorded sentence by playing just its slice of
 * the clip. Without timings it speaks `fallbackWord` with the device voice.
 */
export async function sayWordOf(p: Phrase | string, index: number, fallbackWord: string, lang: Lang = getLang()): Promise<void> {
  stopSpeaking()
  const gen = generation
  const { clip } = clipKey(p, lang)
  const w = clip ? timings[clip]?.[index] : undefined
  if (!clip || !w) return void (await say(fallbackWord, { lang: 'en' }))
  await new Promise<void>((resolve) => {
    const a = new Audio(`${import.meta.env.BASE_URL}${clip}`)
    audio = a
    let raf = 0
    const end = w[2] + 0.08
    const done = () => {
      cancelAnimationFrame(raf)
      a.pause()
      if (audio === a) audio = null
      resolve()
    }
    const tick = () => {
      if (gen !== generation || a.currentTime >= end) return done()
      raf = requestAnimationFrame(tick)
    }
    a.onerror = done
    a.onended = done
    a.onloadedmetadata = () => {
      a.currentTime = Math.max(0, w[1] - 0.04)
      a.play().then(() => (raf = requestAnimationFrame(tick)), done)
    }
    a.load()
  })
}
