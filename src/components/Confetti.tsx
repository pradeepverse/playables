import { useMemo } from 'react'

/** Falling-emoji celebration. Mount it to fire; unmount (or change `burst`) to replay. */
export default function Confetti({ burst = 0, pieces = ['🎉', '⭐', '🎈', '✨', '💛'], count = 28 }: {
  burst?: number
  pieces?: string[]
  count?: number
}) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: `${burst}-${i}`,
        emoji: pieces[i % pieces.length],
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 1.8 + Math.random() * 1.2,
        size: 1.6 + Math.random() * 1.6,
      })),
    [burst, count], // `pieces` left out on purpose: a new array each render would re-randomize
  )
  return (
    <div className="confetti" aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s`, fontSize: `${p.size}rem` }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  )
}
