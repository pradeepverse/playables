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
