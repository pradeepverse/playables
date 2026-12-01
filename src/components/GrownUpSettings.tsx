import { useState } from 'react'
import { LANGS, getSttKey, setLang, setSttKey, useLang } from '../lib/settings'
import { phrases, say } from '../lib/speech'
import { listenForWords, micSupported, stopListening } from '../lib/listen'

/** Opened from Home by press-and-hold on ⚙️, so kids don't wander in. */
export default function GrownUpSettings({ onClose }: { onClose: () => void }) {
  const lang = useLang()
  const [key, setKey] = useState(getSttKey)
  const [status, setStatus] = useState('')
  const [testing, setTesting] = useState(false)

  const chooseLang = (id: (typeof LANGS)[number]['id']) => {
    setLang(id)
    void say(phrases.hello)
  }

  const saveKey = () => {
    setSttKey(key)
    setStatus(key.trim() ? 'Saved on this device.' : 'Removed. "Say it" games will only listen for sounds.')
  }

  const test = async () => {
    setSttKey(key)
    setTesting(true)
    setStatus('Listening… say a word.')
    const r = await listenForWords({ maxMs: 6000 })
    setTesting(false)
    if (!r.heard) setStatus(r.reason === 'no-mic' ? 'No microphone access. Check the browser permission.' : "Didn't hear anything.")
    else if (r.text !== undefined) setStatus(`Heard: "${r.text}" ✓`)
    else setStatus(key.trim() ? 'Heard a sound, but speech-to-text failed. Check the key, internet, and that ElevenLabs allows browser calls.' : 'Heard a sound ✓ (no key, so words are not understood)')
  }

  return (
    <div className="settings" role="dialog" aria-modal="true" aria-label="Grown-up settings">
      <div className="settings__panel">
        <h2>Grown-ups</h2>

        <h3>Language</h3>
        <p>Every game speaks in this language.</p>
        <div className="settings__row">
          {LANGS.map((l) => (
            <button key={l.id} className="chip" aria-pressed={l.id === lang} onClick={() => chooseLang(l.id)}>
              {l.label}
            </button>
          ))}
        </div>

        <h3>Understanding words (optional)</h3>
        <p>
          Without a key, "say it" games only listen for any sound, which works offline and sends nothing
          anywhere. With an ElevenLabs key, they also try to understand the word, which sends the recording
          to ElevenLabs. The key stays on this device only.
        </p>
        <div className="settings__row">
          <input
            type="password"
            autoComplete="off"
            placeholder="ElevenLabs API key"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button className="settings__btn" onClick={saveKey}>Save</button>
          {micSupported() && (
            <button className="settings__btn" disabled={testing} onClick={test}>🎤 Test</button>
          )}
        </div>
        <p className="settings__status" role="status">{status}</p>

        <button
          className="settings__btn settings__btn--primary settings__done"
          onClick={() => {
            stopListening()
            onClose()
          }}
        >
          Done
        </button>
      </div>
    </div>
  )
}
