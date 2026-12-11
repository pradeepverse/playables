import { createContext, useContext, useEffect, useRef, useState } from 'react'
import Character from '../../components/chennai/Character'
import MicButton from '../../components/MicButton'
import { stopSpeaking, textOf, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { stopListening, type ListenResult } from '../../lib/listen'
import { KILI } from './days'
import { matchOpt, type Opt } from './talk'

export type KiliLook = { talking: boolean; mood?: 'sad' | 'surprised'; as?: string; bubble?: string; hop: number }

export type Room = {
  /** Kili says a line, beak moving, with the words in a speech bubble. */
  kiliSay: (line: Sayable, opts?: { mood?: 'sad' | 'surprised'; as?: string }) => Promise<void>
  hop: () => void
  /** She spoke a sentence: count it (the count only ever goes up). */
  spoke: () => void
}

export const RoomCtx = createContext<Room | null>(null)
export const useRoom = () => useContext(RoomCtx)!

/** A ref that turns false on unmount, so async flows stop cleanly. */
export function useAlive() {
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  return alive
}

export const textLine = (l: Sayable): string =>
  Array.isArray(l) ? l.map(textLine).filter(Boolean).join(' ') : textOf(l)

/** Kili the parrot, the English buddy (or a role: 👵 on the phone, 🧑‍🌾 at the shop). */
export function Kili({ look }: { look: KiliLook }) {
  return (
    <div className={`et-kili ${look.talking ? 'et-kili--talk' : ''}`}>
      {look.bubble && (
        <div className="et-kili__bubble" key={look.bubble}>
          {look.bubble}
        </div>
      )}
      <div className="et-kili__body" key={look.hop}>
        {look.as ? (
          <span className="et-kili__as">{look.as}</span>
        ) : (
          <Character who="parrot" mouth={look.talking ? 'laugh' : 'smile'} mood={look.mood} hop={look.hop > 0} follow />
        )}
      </div>
    </div>
  )
}

export type Heard = {
  /** What she said (when speech recognition understood it). */
  text?: string
  alts?: string[]
  /** The picture she named or tapped. */
  opt?: Opt
  /** She tapped this picture instead of talking. */
  tapped?: Opt
  /** Show time: her recording. */
  audio?: Blob
  /** She stayed quiet even after Kili's nudges. */
  quiet?: boolean
}
/** next: the engine moves on · again: listen again · wait: wait for a tap (or a mic tap) */
export type Verdict = 'next' | 'again' | 'wait'

/**
 * A real conversation turn: Kili asks, the mic opens by itself, and whatever
 * she says goes to `onAnswer`, which decides Kili's reply. Pictures are a tap
 * alternative. If she's quiet, Kili nudges (never a failure), then lets her tap.
 */
export function useListen(onAnswer: (h: Heard) => Promise<Verdict>, { maxQuiet = 2, record = false }: { maxQuiet?: number; record?: boolean } = {}) {
  const room = useRoom()
  const alive = useAlive()
  const [micKey, setMicKey] = useState(0)
  const [heard, setHeard] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const opts = useRef<Opt[]>([])
  const phase = useRef<'asking' | 'open' | 'answering'>('asking')
  const quiet = useRef(0)
  const answerRef = useRef(onAnswer)
  answerRef.current = onAnswer

  const open = () => {
    phase.current = 'open'
    // Next tick: the mic may be mounting in this same render, and it only starts on a key change after mount.
    window.setTimeout(() => alive.current && setMicKey((k) => k + 1), 40)
  }

  const ask = async (line?: Sayable, o: Opt[] = [], look?: { mood?: 'sad' | 'surprised'; as?: string }) => {
    phase.current = 'asking'
    opts.current = o
    quiet.current = 0
    setHeard(null)
    setHint(false)
    if (line) await room.kiliSay(line, look)
    if (alive.current) open()
  }

  const answer = async (h: Heard) => {
    phase.current = 'answering'
    const v = await answerRef.current(h)
    if (!alive.current || phase.current !== 'answering') return
    if (v === 'again') open()
    else if (v === 'wait') {
      phase.current = 'open'
      setHint(true)
    }
  }

  const onMic = async (r: ListenResult) => {
    if (phase.current === 'answering' || !alive.current) return
    if (r.heard) {
      room.spoke()
      if (r.text) setHeard(r.text)
      const opt = matchOpt([r.text, ...(r.alts ?? [])], opts.current)
      return void answer({ text: r.text, alts: r.alts, opt, audio: r.audio })
    }
    if (r.reason === 'no-mic') {
      phase.current = 'open'
      setHint(true)
      return
    }
    quiet.current++
    if (quiet.current <= maxQuiet) {
      phase.current = 'asking'
      if (quiet.current > 1 || maxQuiet === 1) setHint(true)
      await room.kiliSay(quiet.current === 1 ? KILI.listening : KILI.tellOrTap)
      if (alive.current) open()
      return
    }
    setHint(true)
    void answer({ quiet: true })
  }

  const tap = (o: Opt) => {
    if (phase.current === 'answering') return
    stopListening()
    stopSpeaking()
    sfx.pop()
    void answer({ tapped: o, opt: o })
  }

  const mic = (
    <div className="et-microw">
      <MicButton
        startKey={micKey}
        speech={!record}
        words={record}
        record={record}
        maxMs={9000}
        maxTalkMs={record ? 12000 : 8000}
        onResult={(r) => void onMic(r)}
      />
      {heard && (
        <div className="et-heard" key={heard}>
          🗣️ {heard}
        </div>
      )}
    </div>
  )
  return { ask, tap, open, mic, hint, setHint }
}

/** A big picture button that wiggles when it's not the one. */
export function PicButton({ pic, label, onTap, state, size = 'm', hint = false }: { pic: string; label?: string; onTap: () => void; state?: 'right' | 'wrong' | 'dim'; size?: 's' | 'm' | 'l'; hint?: boolean }) {
  return (
    <button className={`et-pic et-pic--${size} ${state ? `et-pic--${state}` : ''} ${hint && !state ? 'et-pulse' : ''}`} onClick={onTap}>
      <span className="et-pic__emoji">{pic}</span>
      {label && <span className="et-pic__label">{label}</span>}
    </button>
  )
}

export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
