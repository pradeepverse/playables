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
import common from '../voice/common.phrases.json'
import { getLang, type Lang } from './settings'

/** One line in every language. English is required; Tamil falls back to it. */
export type Phrase = { en: string; ta?: string }
/** What `say` accepts: a phrase, plain text, or a sequence of them spoken back to back. */
export type Sayable = Phrase | string | Sayable[]

const clips = manifest as Record<string, string>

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
  if (audio) {
    audio.pause()
    audio = null
  }
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

/** True once at least one narrator clip has been generated (for the credit line). */
export const hasRecordedVoices = Object.keys(clips).length > 0
