/**
 * App-wide grown-up settings (chosen behind the hold-to-open gate on Home).
 * Read them anywhere with get*, or reactively in components with useLang().
 */
import { useSyncExternalStore } from 'react'
import { load, save } from './storage'

export type Lang = 'en' | 'ta'
export const LANGS: { id: Lang; label: string; bcp47: string }[] = [
  { id: 'en', label: 'English', bcp47: 'en' },
  { id: 'ta', label: 'தமிழ்', bcp47: 'ta' },
]

let lang: Lang = load<Lang>('lang', 'en') === 'ta' ? 'ta' : 'en'
const listeners = new Set<() => void>()

export function getLang(): Lang {
  return lang
}

export function setLang(next: Lang) {
  lang = next
  save('lang', next)
  listeners.forEach((l) => l())
}

/** Re-renders the component when the parent switches language. */
export function useLang(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => lang,
  )
}

/**
 * Optional ElevenLabs key for speech-to-text, typed in by a parent on this
 * device. Never committed and never baked into the build.
 */
export function getSttKey(): string {
  return load<string>('sttKey', '')
}

export function setSttKey(key: string) {
  save('sttKey', key.trim())
}
