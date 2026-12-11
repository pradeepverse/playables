/**
 * Microphone helpers for "say it!" games.
 *
 * Kid-friendly rules baked in:
 * - `listenForSound` (default) counts ANY real sound as success. It works offline,
 *   needs no key, and nothing leaves the device.
 * - `listenForWords` also tries ElevenLabs speech-to-text when a parent has
 *   entered a key in grown-up settings. Treat the transcript as a bonus ("you
 *   said RED!"), never as pass/fail: toddler speech is often misheard.
 * - Always offer a tap alternative. Mic permission can be refused, and some
 *   kids won't talk.
 */
import { getLang, getSttKey, type Lang } from './settings'

export type ListenResult =
  /** The child made a sound. `text` is set when speech-to-text understood it. */
  | { heard: true; text?: string; audio?: Blob; alts?: string[] }
  /** Nothing loud enough before `maxMs` (or listening was stopped). */
  | { heard: false; reason: 'quiet' | 'stopped' }
  /** No microphone, or permission refused. Fall back to tapping. */
  | { heard: false; reason: 'no-mic' }

export type ListenOptions = {
  /** Give up after this long with no sound. Default 8s. */
  maxMs?: number
  /** 0–1 loudness that counts as a sound. Default 0.06 (a quiet voice). */
  threshold?: number
  /** Called ~30×/s with the current loudness 0–1, e.g. to animate a mic. */
  onLevel?: (level: number) => void
  /** Also keep the recording (returned as `audio`, never uploaded unless a key is set), e.g. to play it back. */
  record?: boolean
  /** Once they start talking, stop after this long even without a pause. Default 6s. */
  maxTalkMs?: number
}

export const STT_MODEL = 'scribe_v1' // ElevenLabs speech-to-text model id

let stopCurrent: (() => void) | null = null

/** Stops any listening in progress (GameShell calls this on exit). */
export function stopListening() {
  stopCurrent?.()
}

export function micSupported(): boolean {
  return !!navigator.mediaDevices?.getUserMedia && typeof AudioContext !== 'undefined'
}

/** Can listenForWords understand words, or only hear sounds? */
export function canTranscribe(): boolean {
  return micSupported() && typeof MediaRecorder !== 'undefined' && getSttKey() !== ''
}

type Session = {
  stream: MediaStream
  ctx: AudioContext
  level: () => number
  close: () => void
}

async function open(): Promise<Session | null> {
  if (!micSupported()) return null
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
  } catch {
    return null
  }
  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(analyser)
  const buf = new Float32Array(analyser.fftSize)
  return {
    stream,
    ctx,
    level: () => {
      analyser.getFloatTimeDomainData(buf)
      let sum = 0
      for (const x of buf) sum += x * x
      return Math.min(1, Math.sqrt(sum / buf.length) * 4) // RMS, scaled so speech lands ~0.1–0.6
    },
    close: () => {
      stream.getTracks().forEach((t) => t.stop())
      void ctx.close()
    },
  }
}

/**
 * Listens until it hears ~0.25s of sound (any sound counts), or gives up after
 * `maxMs`. Offline, no key, nothing is recorded or sent.
 */
export async function listenForSound(opts: ListenOptions = {}): Promise<ListenResult> {
  return run(opts, false)
}

/**
 * Like listenForSound, but records the child until they pause, and, if a
 * speech-to-text key is set, returns what they said in `text`. With no key or
 * no internet it still resolves `{ heard: true }` once they make a sound.
 */
export async function listenForWords(opts: ListenOptions & { lang?: Lang } = {}): Promise<ListenResult> {
  return run(opts, canTranscribe())
}

async function run(
  { maxMs = 8000, threshold = 0.06, onLevel, lang, record = false, maxTalkMs = 6000 }: ListenOptions & { lang?: Lang },
  transcribe: boolean,
): Promise<ListenResult> {
  stopListening()
  const s = await open()
  if (!s) return { heard: false, reason: 'no-mic' }

  let recorder: MediaRecorder | null = null
  const chunks: Blob[] = []
  if ((transcribe || record) && typeof MediaRecorder !== 'undefined') {
    try {
      recorder = new MediaRecorder(s.stream)
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      recorder.start() // record from the start so the first syllable isn't lost
    } catch {
      recorder = null
    }
  }

  const outcome = await new Promise<'heard' | 'quiet' | 'stopped'>((resolve) => {
    const started = performance.now()
    let loudSince = 0
    let heardAt = 0
    let lastLoud = 0
    const timer = window.setInterval(() => {
      const now = performance.now()
      const lvl = s.level()
      onLevel?.(lvl)
      if (lvl >= threshold) {
        lastLoud = now
        if (!loudSince) loudSince = now
        if (!heardAt && now - loudSince >= 250) heardAt = now
      } else if (now - lastLoud > 150) loudSince = 0

      if (heardAt) {
        // Sounds-only: done as soon as we heard them. Words: wait for a pause
        // (0.9s of quiet) or a 6s cap, so we capture the whole word.
        if (!recorder || now - lastLoud > 900 || now - heardAt > maxTalkMs) finish('heard')
      } else if (now - started > maxMs) finish('quiet')
    }, 33)
    const finish = (r: 'heard' | 'quiet' | 'stopped') => {
      window.clearInterval(timer)
      stopCurrent = null
      resolve(r)
    }
    stopCurrent = () => finish('stopped')
  })

  const audio =
    recorder && recorder.state !== 'inactive'
      ? await new Promise<Blob>((resolve) => {
          recorder!.onstop = () => resolve(new Blob(chunks, { type: recorder!.mimeType || 'audio/webm' }))
          recorder!.stop()
        })
      : null
  s.close()
  onLevel?.(0)

  if (outcome !== 'heard') return { heard: false, reason: outcome }
  if (!audio) return { heard: true }
  const kept = record ? audio : undefined
  if (!transcribe) return { heard: true, audio: kept }
  const text = await transcribeClip(audio, lang ?? getLang()).catch(() => undefined)
  return { heard: true, text, audio: kept }
}

/** Sends a recording to ElevenLabs speech-to-text. Throws with the API's message on failure. */
export async function transcribeClip(audio: Blob, lang: Lang = getLang(), key = getSttKey()): Promise<string> {
  if (!key) throw new Error('No speech-to-text key set')
  const form = new FormData()
  form.append('model_id', STT_MODEL)
  form.append('language_code', lang)
  form.append('tag_audio_events', 'false')
  form.append('file', audio, 'speech.webm')
  const ctl = new AbortController()
  const t = window.setTimeout(() => ctl.abort(), 15000)
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': key },
      body: form,
      signal: ctl.signal,
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json?.detail?.message ?? json?.detail ?? `HTTP ${res.status}`)
    return String(json.text ?? '').trim()
  } finally {
    window.clearTimeout(t)
  }
}

/**
 * Lenient check for "did they say it?": ignores case, punctuation and extra
 * words, so "it's red!" matches "red". Pass every acceptable answer, in both
 * languages if you like: saidAny(text, ['red', 'சிவப்பு']).
 */
export function saidAny(text: string | undefined, answers: string[]): boolean {
  if (!text) return false
  const norm = (s: string) => ` ${s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `
  const said = norm(text)
  return answers.some((a) => said.includes(norm(a)))
}

// ---------------- real conversation: what did they say? ----------------

type Recognition = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  onspeechstart: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

function recognitionCtor(): (new () => Recognition) | null {
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => Recognition) | null
}

/** Can listenForSpeech understand words (browser speech recognition, or an ElevenLabs key)? */
export function speechSupported(): boolean {
  return canTranscribe() || !!recognitionCtor()
}

/**
 * Listens for one spoken answer and returns what was said in `text` (plus other
 * guesses in `alts`), for games where a character answers the child.
 * Uses ElevenLabs when a parent set a key, otherwise the browser's own speech
 * recognition (Chrome / Safari send the audio to Google / Apple to transcribe).
 * With neither, or offline, it still resolves `{ heard: true }` on any sound.
 */
export async function listenForSpeech(opts: ListenOptions & { lang?: Lang } = {}): Promise<ListenResult> {
  if (canTranscribe()) return listenForWords(opts)
  const Ctor = recognitionCtor()
  if (!Ctor) return listenForSound(opts)
  stopListening()
  const { maxMs = 8000, onLevel, maxTalkMs = 8000 } = opts
  const lang = opts.lang ?? getLang()
  const outcome = await new Promise<ListenResult | 'fallback'>((resolve) => {
    let rec: Recognition
    try {
      rec = new Ctor()
    } catch {
      return resolve('fallback')
    }
    rec.lang = lang === 'ta' ? 'ta-IN' : 'en-IN'
    rec.interimResults = true
    rec.maxAlternatives = 3
    rec.continuous = false
    let best = ''
    let alts: string[] = []
    let spoke = false
    let done = false
    let pulse = 0
    const pulser = window.setInterval(() => onLevel?.(spoke ? 0.25 + 0.35 * Math.abs(Math.sin(pulse++ / 3)) : 0.05), 60)
    let giveUp = window.setTimeout(() => rec.abort(), maxMs)
    const finish = (r: ListenResult | 'fallback') => {
      if (done) return
      done = true
      window.clearInterval(pulser)
      window.clearTimeout(giveUp)
      stopCurrent = null
      onLevel?.(0)
      resolve(r)
    }
    stopCurrent = () => {
      rec.abort()
      finish({ heard: false, reason: 'stopped' })
    }
    rec.onspeechstart = () => {
      spoke = true
      window.clearTimeout(giveUp)
      giveUp = window.setTimeout(() => rec.stop(), maxTalkMs)
    }
    rec.onresult = (e) => {
      spoke = true
      const parts: string[] = []
      const more: string[] = []
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i]
        parts.push(r[0]?.transcript ?? '')
        for (let j = 1; j < r.length; j++) more.push(r[j].transcript)
      }
      best = parts.join(' ').replace(/\s+/g, ' ').trim()
      alts = more
    }
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'audio-capture') finish({ heard: false, reason: 'no-mic' })
      else if (e.error === 'network' || e.error === 'service-not-allowed' || e.error === 'language-not-supported') finish('fallback')
      else if (e.error === 'aborted') finish(best ? { heard: true, text: best, alts } : { heard: false, reason: 'quiet' })
      // 'no-speech' and others: onend decides
    }
    rec.onend = () => finish(best ? { heard: true, text: best, alts } : spoke ? { heard: true } : { heard: false, reason: 'quiet' })
    try {
      rec.start()
    } catch {
      finish('fallback')
    }
  })
  return outcome === 'fallback' ? listenForSound(opts) : outcome
}
