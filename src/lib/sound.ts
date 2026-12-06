/**
 * Tiny synthesized sound effects (Web Audio), so games work offline with
 * no audio assets. Real recorded sounds can go in public/sounds/ later.
 */

let ctx: AudioContext | null = null
let bus: GainNode | null = null

function audio(): AudioContext {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume()
  return ctx
}

/** Everything goes through a gentle compressor so stacked effects never get harsh. */
function out(): AudioNode {
  const ac = audio()
  if (!bus) {
    const comp = ac.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 12
    comp.ratio.value = 4
    bus = ac.createGain()
    bus.connect(comp).connect(ac.destination)
  }
  return bus
}

// Stop sounds (a lullaby, a snore loop) while the app is in the background.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) void ctx.suspend()
    else void ctx.resume()
  })
}

type ToneOpts = {
  /** Vibrato: [rate Hz, depth Hz]. */
  vib?: [number, number]
  /** Attack time in seconds (default 10ms). */
  attack?: number
  /** Low-pass filter cutoff in Hz (softens buzzy waves). */
  lp?: number
  q?: number
  /** Pitch path over the whole note, e.g. [230, 340, 150] (overrides freq/slideTo). */
  curve?: number[]
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0, slideTo?: number, o: ToneOpts = {}) {
  const ac = audio()
  const t = ac.currentTime + delay
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  if (o.curve) osc.frequency.setValueCurveAtTime(o.curve, t, dur)
  else {
    osc.frequency.setValueAtTime(freq, t)
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  }
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + (o.attack ?? 0.01))
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  let node: AudioNode = osc
  if (o.lp) {
    const f = ac.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = o.lp
    f.Q.value = o.q ?? 1
    node = node.connect(f)
  }
  node.connect(gain).connect(out())
  if (o.vib) {
    const lfo = ac.createOscillator()
    const depth = ac.createGain()
    lfo.frequency.value = o.vib[0]
    depth.gain.value = o.vib[1]
    lfo.connect(depth).connect(osc.frequency)
    lfo.start(t)
    lfo.stop(t + dur + 0.02)
  }
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

let noiseBuf: AudioBuffer | null = null

/** Filtered white noise: splashes, crunches, breaths. */
function noise(dur: number, freq: number, freqTo?: number, q = 1, vol = 0.1, delay = 0, type: BiquadFilterType = 'bandpass', attack = 0.005) {
  const ac = audio()
  const t = ac.currentTime + delay
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const src = ac.createBufferSource()
  src.buffer = noiseBuf
  src.loop = true
  const f = ac.createBiquadFilter()
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(freq, t)
  if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur)
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(out())
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

/** ±6% pitch, so repeated sounds don't feel robotic. */
const vary = (f: number) => f * (0.94 + Math.random() * 0.12)

const PENTA = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637]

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

  /** Squeaky toy. */
  squeak: () => {
    tone(vary(1500), 0.09, 'square', 0.05, 0, 2300, { vib: [30, 60], lp: 3200 })
    tone(vary(2300), 0.12, 'square', 0.05, 0.12, 1600, { vib: [30, 60], lp: 3200 })
  },
  /** Rubber duck. */
  duck: () => {
    tone(vary(950), 0.28, 'sawtooth', 0.12, 0, 750, { lp: 2200, q: 6, vib: [22, 35] })
    tone(1300, 0.1, 'sawtooth', 0.05, 0.3, 1500, { lp: 2200, q: 6 })
  },
  /** A little giggle. */
  giggle: () => {
    for (let i = 0; i < 5; i++) tone(vary(1000 - 70 * i), 0.08, 'triangle', 0.13, 0.1 * i, 1250 - 70 * i, { vib: [14, 30] })
  },
  /** One bite. */
  chomp: () => {
    tone(140, 0.07, 'sine', 0.3, 0, 60)
    noise(0.06, 1800, 600, 1, 0.2)
  },
  /** Chew, chew, chew… gulp. */
  munch: () => {
    ;[0, 0.18, 0.36].forEach((d) => {
      noise(0.05, 2500, 1200, 1.5, 0.12, d)
      tone(120, 0.05, 'sine', 0.15, d, 70)
    })
    tone(300, 0.1, 'sine', 0.2, 0.62, 520)
  },
  /** Big splash with drips. */
  splash: () => {
    noise(0.45, 5000, 400, 0.7, 0.28, 0, 'lowpass')
    for (let i = 0; i < 6; i++) {
      const f = 900 + Math.random() * 900
      tone(f, 0.06, 'sine', 0.07, Math.random() * 0.35, f * 1.8)
    }
  },
  /** Bubble pop; bigger bubbles (size > 1) sound lower. */
  bubble: (size = 1) => {
    const f = vary(520 / size)
    tone(f, 0.06, 'sine', 0.2, 0, f * 3)
    noise(0.015, 4000, undefined, 1, 0.04, 0, 'highpass')
  },
  slideUp: () => tone(380, 0.6, 'sine', 0.14, 0, 1500, { vib: [6, 12] }),
  slideDown: () => tone(1500, 0.6, 'sine', 0.14, 0, 380, { vib: [6, 12] }),
  /** Magic twinkle. */
  sparkle: () => {
    for (let i = 0; i < 6; i++) {
      const f = PENTA[Math.floor(Math.random() * PENTA.length)]
      tone(f, 0.35, 'sine', 0.06, 0.045 * i)
      tone(f, 0.35, 'sine', 0.03, 0.045 * i + 0.15)
    }
  },
  yawn: () => {
    tone(230, 1.4, 'sawtooth', 0.07, 0, undefined, { curve: [230, 340, 300, 150], attack: 0.25, lp: 1100 })
    noise(1.2, 900, 500, 1, 0.035, 0.1, 'bandpass', 0.3)
  },
  /** One soft snore (call every few seconds). */
  snore: () => {
    noise(1.1, 300, 500, 3, 0.07, 0, 'bandpass', 0.5)
    tone(85, 1, 'sawtooth', 0.035, 0, undefined, { lp: 400, attack: 0.4 })
    tone(1200, 0.6, 'sine', 0.012, 1.3, 1000, { attack: 0.2 })
  },
  burp: () => {
    tone(vary(110), 0.45, 'sawtooth', 0.15, 0, 70, { lp: 600, q: 4, vib: [28, 12] })
    noise(0.3, 400, 200, 2, 0.05)
  },
  /** A baby elephant's toot. */
  trumpet: (long = false) => {
    const d = long ? 0.9 : 0.45
    const k = vary(1)
    tone(520 * k, d, 'sawtooth', 0.11, 0, undefined, { curve: [480, 700, 660, 560].map((f) => f * k), attack: 0.04, lp: 2600, q: 3, vib: [7, 14] })
    tone(1040 * k, d, 'square', 0.02, 0, undefined, { curve: [960, 1400, 1320, 1120].map((f) => f * k), attack: 0.05, lp: 3000 })
  },
  /** Hungry tummy rumble. */
  rumble: () => {
    noise(0.9, 170, 110, 4, 0.2, 0, 'lowpass', 0.2)
    tone(72, 0.9, 'sine', 0.12, 0, 56, { vib: [9, 8], attack: 0.15 })
  },
  /** Toothbrush swish-swish. */
  brush: () => [0, 0.2, 0.4, 0.6].forEach((d) => noise(0.14, 3500, 5200, 1.2, 0.07, d, 'bandpass', 0.03)),
  /** Toy drum: one soft boom. */
  drum: () => {
    tone(vary(140), 0.3, 'sine', 0.35, 0, 60)
    noise(0.09, 1400, 300, 1, 0.12)
  },
  /** A friendly cow. */
  moo: () => {
    tone(vary(150), 1.1, 'sawtooth', 0.12, 0, undefined, { curve: [150, 190, 175, 120], attack: 0.12, lp: 900, q: 3, vib: [5, 6] })
    tone(300, 0.9, 'sawtooth', 0.03, 0.1, undefined, { curve: [300, 380, 340, 240], attack: 0.15, lp: 1200 })
  },
  /** Light switch. */
  click: () => {
    tone(1800, 0.03, 'square', 0.05)
    noise(0.02, 3000, undefined, 1, 0.08)
  },
  /** A music-box note (pass a frequency in Hz). */
  musicBox: (freq: number) => {
    tone(freq, 1.6, 'sine', 0.12)
    tone(freq * 6.27, 0.2, 'sine', 0.018)
  },
  /** School hand-bell: ding-ding-ding (pass how many rings). */
  bell: (rings = 3) => {
    for (let i = 0; i < rings; i++) {
      const d = i * 0.28
      ;[1, 2.76, 5.4].forEach((k, j) => tone(vary(1) * 880 * k, 0.9, 'sine', [0.16, 0.06, 0.025][j], d))
    }
  },
  /** Coach's whistle (a trill). */
  whistle: () => tone(2400, 0.6, 'sine', 0.12, 0, undefined, { vib: [28, 160], attack: 0.03 }),
  /** Two hand claps. */
  clap: () => [0, 0.22].forEach((d) => noise(0.09, 1600, 900, 0.9, 0.35, d)),
  /** Chalk on the board. */
  chalk: () => noise(0.08, vary(4200), 3000, 6, 0.05, 0, 'bandpass', 0.01),
  tada: () => {
    tone(392, 0.1, 'triangle', 0.1)
    tone(523.25, 0.1, 'triangle', 0.1, 0.1)
    ;[523.25, 659.25, 783.99].forEach((f) => {
      tone(f * 1.003, 1.2, 'triangle', 0.07, 0.22)
      tone(f * 0.997, 1.2, 'triangle', 0.07, 0.22)
    })
    for (let i = 0; i < 4; i++) tone(PENTA[4 + (i % 4)], 0.3, 'sine', 0.04, 0.45 + i * 0.06)
  },
}
