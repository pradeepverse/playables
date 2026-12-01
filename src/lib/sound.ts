/**
 * Tiny synthesized sound effects (Web Audio), so games work offline with
 * no audio assets. Real recorded sounds can go in public/sounds/ later.
 */

let ctx: AudioContext | null = null

function audio(): AudioContext {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0, slideTo?: number) {
  const ac = audio()
  const t = ac.currentTime + delay
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(ac.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

export const sfx = {
  /** Any tap: small and friendly. */
  pop: () => tone(520, 0.12, 'sine', 0.25, 0, 900),
  /** Right answer / discovery. */
  chime: () => [660, 830, 990].forEach((f, i) => tone(f, 0.25, 'triangle', 0.18, i * 0.09)),
  /** Not quite: soft and silly, never a harsh "wrong" buzzer. */
  boing: () => tone(300, 0.35, 'sine', 0.2, 0, 140),
  /** Big celebration. */
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.18, i * 0.12)),
  whoosh: () => tone(200, 0.8, 'sawtooth', 0.05, 0, 1200),
  /** A musical note, for counting or rhythm: step 0 = C5, going up a major scale. */
  note: (step: number) => {
    const scale = [0, 2, 4, 5, 7, 9, 11]
    const semis = scale[step % 7] + 12 * Math.floor(step / 7)
    tone(523.25 * 2 ** (semis / 12), 0.3, 'triangle', 0.2)
  },
}
