import { useCallback, useEffect, useRef, useState } from 'react'
import { listenForSound, listenForSpeech, listenForWords, stopListening, type ListenResult } from '../lib/listen'
import { stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'
import './MicButton.css'

/**
 * A big magic microphone for "say it!" moments. Tapping it listens (rings pulse
 * with the child's loudness). Bump `startKey` to start listening without a tap,
 * e.g. right after the narrator asks a question. Always pair it with a tap
 * alternative: `onResult` gets `heard: false` when it's quiet or there's no mic.
 */
export default function MicButton({
  startKey = 0,
  onResult,
  words = true,
  speech = false,
  maxMs = 8000,
  record = false,
  maxTalkMs,
  className = '',
}: {
  /** keep the recording in `onResult`'s `audio` (for playing it back) */
  record?: boolean
  maxTalkMs?: number
  startKey?: number
  onResult: (r: ListenResult) => void
  /** true: listenForWords (gives a transcript when a key is set); false: any sound. */
  words?: boolean
  /** Understand what they say (browser speech recognition, or ElevenLabs with a key): listenForSpeech. */
  speech?: boolean
  maxMs?: number
  className?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState(0)
  const busy = useRef(false)
  const mounted = useRef(true)
  const resultRef = useRef(onResult)
  resultRef.current = onResult

  const start = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    stopSpeaking()
    setListening(true)
    let smooth = 0
    const listen = speech ? listenForSpeech : words ? listenForWords : listenForSound
    const r = await listen({
      maxMs,
      record,
      maxTalkMs,
      onLevel: (l) => {
        smooth = smooth * 0.6 + l * 0.4
        ref.current?.style.setProperty('--lvl', smooth.toFixed(3))
      },
    })
    busy.current = false
    if (!mounted.current) return
    setListening(false)
    if (r.heard) {
      sfx.chime()
      setHeard((h) => h + 1)
    }
    if (r.heard || r.reason !== 'stopped') resultRef.current(r)
  }, [words, speech, maxMs, record, maxTalkMs])

  // Start only when startKey changes after mount (not for the value it mounted with).
  const seenKey = useRef(startKey)
  useEffect(() => {
    if (startKey === seenKey.current) return
    seenKey.current = startKey
    void start()
  }, [startKey, start])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (busy.current) stopListening()
    }
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      className={`mic ${listening ? 'mic--on' : ''} ${className}`}
      aria-label={listening ? 'Listening' : 'Tap and talk'}
      onClick={() => void start()}
    >
      <span className="mic__ring mic__ring--1" />
      <span className="mic__ring mic__ring--2" />
      <span className="mic__ring mic__ring--3" />
      {heard > 0 && <span key={heard} className="mic__burst" />}
      <span className="mic__core">
        <span className="mic__icon">{listening ? '👂' : '🎤'}</span>
      </span>
    </button>
  )
}
