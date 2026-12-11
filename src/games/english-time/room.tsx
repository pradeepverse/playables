import { createContext, useContext, useEffect, useRef, useState } from 'react'
import Character from '../../components/chennai/Character'
import MicButton from '../../components/MicButton'
import { say, textOf, type Sayable } from '../../lib/speech'
import { sfx } from '../../lib/sound'
import { pick } from '../../lib/random'
import type { ListenResult } from '../../lib/listen'
import { PRAISE } from './days'
import p from './phrases.json'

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

type Lines = string | string[]
const asList = (l: Lines) => (Array.isArray(l) ? l : [l])

/**
 * The heart of the game: she says a sentence out loud.
 * Kili models it, then the mic listens. Any voice counts (no right or wrong);
 * if it stays quiet, they say it together, and the 👍 always lets her go on.
 */
export function SayIt({
  line,
  pic,
  onDone,
  model = true,
  record = false,
  big = false,
  intro,
}: {
  line: Lines
  pic?: string
  onDone: (audio?: Blob) => void
  /** Kili says it first (false on show time: she tries alone first). */
  model?: boolean
  record?: boolean
  big?: boolean
  intro?: Sayable
}) {
  const room = useRoom()
  const alive = useAlive()
  const [micKey, setMicKey] = useState(0)
  const [heardText, setHeardText] = useState<string | null>(null)
  const [thumb, setThumb] = useState(false)
  const [done, setDone] = useState(false)
  const tries = useRef(0)
  const finished = useRef(false)
  const lines = asList(line)

  useEffect(() => {
    void (async () => {
      if (intro) await room.kiliSay(intro)
      if (!alive.current) return
      if (model) {
        await room.kiliSay(lines)
        if (!alive.current) return
        await say(p.yourTurn)
      }
      if (alive.current) setMicKey((k) => k + 1)
      window.setTimeout(() => alive.current && setThumb(true), 2500)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async (audio?: Blob) => {
    if (finished.current) return
    finished.current = true
    setDone(true)
    sfx.sparkle()
    room.spoke()
    room.hop()
    await room.kiliSay(pick(PRAISE))
    if (alive.current) onDone(audio)
  }

  const heard = async (r: ListenResult) => {
    if (finished.current || !alive.current) return
    if (r.heard) {
      if (r.text) setHeardText(r.text)
      return void finish(r.audio)
    }
    if (r.reason === 'no-mic') return setThumb(true)
    tries.current++
    if (tries.current <= 1) {
      await say(p.together)
      if (!alive.current) return
      await room.kiliSay(lines)
      if (alive.current) setMicKey((k) => k + 1)
    } else {
      setThumb(true)
      void say(p.tapThumb)
    }
  }

  return (
    <div className={`et-sayit ${big ? 'et-sayit--big' : ''} ${done ? 'et-sayit--done' : ''}`}>
      <div className="et-card">
        {pic && <span className="et-card__pic">{pic}</span>}
        <div className="et-card__text">
          {lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        <button className="et-iconbtn et-card__hear" aria-label="Hear it" onClick={() => void room.kiliSay(lines)}>
          🔊
        </button>
      </div>
      {heardText && <div className="et-heard">🗣️ “{heardText}”</div>}
      <div className="et-sayit__row">
        <MicButton startKey={micKey} words maxMs={9000} maxTalkMs={record ? 12000 : 8000} record={record} onResult={(r) => void heard(r)} />
        <button className={`et-thumb ${thumb ? 'et-thumb--show' : ''}`} aria-label="I said it" onClick={() => void finish()}>
          👍
        </button>
      </div>
    </div>
  )
}

/** A big picture button that wiggles when it's not the one. */
export function PicButton({ pic, label, onTap, state, size = 'm' }: { pic: string; label?: string; onTap: () => void; state?: 'right' | 'wrong' | 'dim'; size?: 's' | 'm' | 'l' }) {
  return (
    <button className={`et-pic et-pic--${size} ${state ? `et-pic--${state}` : ''}`} onClick={onTap}>
      <span className="et-pic__emoji">{pic}</span>
      {label && <span className="et-pic__label">{label}</span>}
    </button>
  )
}

export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
