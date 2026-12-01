/**
 * Spoken prompts via the browser's built-in voice: the main "UI" for
 * kids who can't read yet. No audio files needed.
 */

let voice: SpeechSynthesisVoice | null = null

function pickVoice() {
  if (!('speechSynthesis' in window)) return
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
  const own = navigator.language.toLowerCase()
  voice =
    voices.find((v) => v.lang.toLowerCase() === own && v.localService) ??
    voices.find((v) => v.lang.toLowerCase() === own) ??
    voices.find((v) => v.localService) ??
    voices[0] ??
    null
}

if ('speechSynthesis' in window) {
  pickVoice()
  speechSynthesis.addEventListener('voiceschanged', pickVoice)
}

export type SpeakOptions = { rate?: number; pitch?: number }

/**
 * Says `text`, cutting off anything still being said (kids tap fast).
 * Resolves when finished, or after a length-based timeout because some
 * browsers never fire `end`.
 */
export function speak(text: string, { rate = 0.9, pitch = 1.15 }: SpeakOptions = {}): Promise<void> {
  if (!('speechSynthesis' in window)) return Promise.resolve()
  speechSynthesis.cancel()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    if (voice) u.voice = voice
    u.rate = rate
    u.pitch = pitch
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

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

export const NUMBER_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
]
