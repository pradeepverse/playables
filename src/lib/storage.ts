/** localStorage that never throws (private mode, blocked storage). */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`playables:${key}`)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T) {
  try {
    localStorage.setItem(`playables:${key}`, JSON.stringify(value))
  } catch {
    /* progress just won't persist */
  }
}

/**
 * Forgets everything a game saved: the key `<gameId>` and any `<gameId>:…` keys.
 * GameShell's hold-to-reset button calls this, so save progress under the game id.
 */
export function clearGame(gameId: string) {
  try {
    const base = `playables:${gameId}`
    for (const k of Object.keys(localStorage)) if (k === base || k.startsWith(`${base}:`)) localStorage.removeItem(k)
  } catch {
    /* nothing saved, or storage blocked */
  }
}
