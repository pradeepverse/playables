/**
 * Everyday Chennai things for Nila's books, drawn in the same soft style as the
 * scenes: soft gradients, darker-shade outlines, a little highlight.
 */
import { useId } from 'react'

const uid = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '')

export type KolamState = 'dots' | 'half' | 'full' | 'flower' | 'smudged'

/** A rice-flour kolam seen at a low angle: a grid of dots with loops around them. */
export function Kolam({ state }: { state: KolamState }) {
  const dots: [number, number][] = []
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (Math.abs(r - 2) + Math.abs(c - 2) <= 2) dots.push([60 + c * 40, 20 + r * 20])
  const loops = state !== 'dots'
  const full = state === 'full' || state === 'flower' || state === 'smudged'
  return (
    <svg viewBox="0 0 280 120" className="st-kolam" aria-hidden="true">
      <ellipse cx="140" cy="60" rx="136" ry="58" fill="#c9a578" opacity="0.25" />
      <g fill="#fffdf6">
        {dots.map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="4" ry="2.4" />
        ))}
      </g>
      {loops && (
        <g fill="none" stroke="#fffdf6" strokeWidth="3" strokeLinecap="round" opacity="0.95">
          <path d="M140 2 C176 2 196 30 180 40 C196 50 176 78 140 78 C104 78 84 50 100 40 C84 30 104 2 140 2Z" />
          {full && (
            <>
              <path d="M140 42 C196 42 236 52 236 60 C236 68 196 78 140 78" />
              <path d="M140 42 C84 42 44 52 44 60 C44 68 84 78 140 78" />
              <path d="M140 80 C176 80 196 108 140 118 C84 108 104 80 140 80Z" />
            </>
          )}
        </g>
      )}
      {state === 'flower' && (
        <g>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx="140" cy="49" rx="9" ry="5" fill="#ff8fb1" transform={`rotate(${a} 140 60) translate(0 -2)`} />
          ))}
          <circle cx="140" cy="60" r="6" fill="#ffc93c" />
          <g fill="#ff5c8a" opacity="0.9">
            <circle cx="60" cy="60" r="4" />
            <circle cx="220" cy="60" r="4" />
          </g>
        </g>
      )}
      {state === 'smudged' && (
        <g fill="#a98a5e" opacity="0.75">
          {[
            [112, 34],
            [132, 58],
            [152, 46],
            [172, 72],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(-20)`}>
              <ellipse cx="-4" cy="0" rx="4.5" ry="6" />
              <ellipse cx="5" cy="0" rx="4.5" ry="6" />
            </g>
          ))}
          <path d="M100 40 C120 60 150 60 190 50" stroke="#c9a578" strokeWidth="10" fill="none" opacity="0.5" />
        </g>
      )}
    </svg>
  )
}

/** Steel filter-coffee tumbler and davara. */
export function Tumbler() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 80 100" className="st-svgprop" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#8d9aa8" />
          <stop offset="0.3" stopColor="#f4f7fa" />
          <stop offset="0.6" stopColor="#c6cfd8" />
          <stop offset="1" stopColor="#7c8896" />
        </linearGradient>
      </defs>
      <path d="M20 12 C24 8 30 8 34 12 C34 12 30 22 28 30" stroke="#f2f2f0" strokeWidth="3" fill="none" opacity="0.6" />
      <path d="M22 30 H58 L54 74 H26 Z" fill={`url(#${id}s)`} stroke="#6b7684" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="40" cy="30" rx="18" ry="4" fill="#c49a6c" stroke="#6b7684" strokeWidth="2" />
      <path d="M8 74 H72 L66 90 H14 Z" fill={`url(#${id}s)`} stroke="#6b7684" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="40" cy="74" rx="32" ry="5" fill="#e8edf2" stroke="#6b7684" strokeWidth="2" />
    </svg>
  )
}

/** Small bowl of white kolam powder. */
export function PowderBowl() {
  return (
    <svg viewBox="0 0 90 60" className="st-svgprop" aria-hidden="true">
      <ellipse cx="45" cy="22" rx="34" ry="10" fill="#fffdf6" />
      <path d="M11 22 C14 46 30 54 45 54 C60 54 76 46 79 22 Z" fill="#c96f3b" stroke="#8f4a22" strokeWidth="3" strokeLinejoin="round" />
      <path d="M20 32 C26 44 36 48 46 48" stroke="#e59a63" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="45" cy="21" rx="30" ry="7" fill="#fffdf6" />
    </svg>
  )
}

/** Steel plate with a ball of rice (for the crow). */
export function RicePlate({ empty = false }: { empty?: boolean }) {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 120 60" className="st-svgprop" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}p`} cx="40%" cy="40%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#d5dde5" />
          <stop offset="1" stopColor="#8c99a7" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="40" rx="56" ry="16" fill={`url(#${id}p)`} stroke="#6b7684" strokeWidth="2.5" />
      <ellipse cx="60" cy="38" rx="42" ry="10" fill="#e9eef3" opacity="0.8" />
      {!empty && (
        <g>
          <path d="M38 38 C38 16 82 16 82 38 Z" fill="#fffdf6" stroke="#d6cdb5" strokeWidth="2" />
          {[44, 52, 60, 68, 76, 50, 64].map((x, i) => (
            <ellipse key={i} cx={x} cy={i > 4 ? 24 : 32} rx="2.6" ry="1.4" fill="#ece3cc" />
          ))}
        </g>
      )}
    </svg>
  )
}

/** Banana leaf with rice, sambar and an appalam. */
export function BananaLeaf() {
  return (
    <svg viewBox="0 0 200 90" className="st-svgprop" aria-hidden="true">
      <path d="M6 60 C30 20 120 6 194 26 C170 70 90 88 6 60 Z" fill="#4fb55a" stroke="#2f7d3a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M10 58 C70 40 130 32 190 28" stroke="#8fd694" strokeWidth="3" fill="none" />
      <path d="M70 52 C70 30 114 30 114 52 Z" fill="#fffdf6" stroke="#d6cdb5" strokeWidth="2" />
      <ellipse cx="140" cy="44" rx="18" ry="8" fill="#e07b2c" stroke="#a5531a" strokeWidth="2" />
      <circle cx="44" cy="46" r="18" fill="#f4d58c" stroke="#c9a04e" strokeWidth="2" />
      <g fill="#d9b25c">
        <circle cx="38" cy="42" r="2" />
        <circle cx="50" cy="48" r="2" />
        <circle cx="44" cy="54" r="1.6" />
      </g>
    </svg>
  )
}

/** A crisp round appalam (papad). */
export function Appalam() {
  return (
    <svg viewBox="0 0 80 80" className="st-svgprop" aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill="#f4d58c" stroke="#c9a04e" strokeWidth="3" />
      <g fill="#d9b25c">
        {[
          [28, 30],
          [50, 26],
          [40, 46],
          [58, 50],
          [24, 52],
          [44, 62],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" />
        ))}
      </g>
      <path d="M50 6 L44 22 L60 18" fill="#fffdf6" opacity="0.5" />
    </svg>
  )
}

/** A steel pot of sambar with steam. */
export function SambarPot() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 120 110" className="st-svgprop" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#7c8896" />
          <stop offset="0.35" stopColor="#f4f7fa" />
          <stop offset="1" stopColor="#7c8896" />
        </linearGradient>
      </defs>
      <g stroke="#ffffff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.8" className="st-steam">
        <path d="M44 30 C36 20 52 14 44 2" />
        <path d="M76 30 C68 20 84 14 76 2" />
      </g>
      <path d="M14 44 C14 92 30 104 60 104 C90 104 106 92 106 44 Z" fill={`url(#${id}s)`} stroke="#5d6774" strokeWidth="3" />
      <ellipse cx="60" cy="44" rx="46" ry="10" fill="#e07b2c" stroke="#5d6774" strokeWidth="3" />
      <path d="M6 50 H16 M104 50 H114" stroke="#5d6774" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

/** A string of jasmine buds (malli poo). */
export function Jasmine() {
  return (
    <svg viewBox="0 0 160 40" className="st-svgprop" aria-hidden="true">
      <path d="M6 20 C40 34 120 34 154 20" stroke="#5fa86a" strokeWidth="2" fill="none" />
      {Array.from({ length: 11 }, (_, i) => {
        const x = 12 + i * 13.6
        const y = 20 + Math.sin((i / 10) * Math.PI) * 10
        return <ellipse key={i} cx={x} cy={y} rx="6.5" ry="4.5" fill="#fffdf8" stroke="#d8d2c2" strokeWidth="1.2" transform={`rotate(${i % 2 ? 20 : -20} ${x} ${y})`} />
      })}
    </svg>
  )
}

export function PaperCup() {
  return (
    <svg viewBox="0 0 60 70" className="st-svgprop" aria-hidden="true">
      <path d="M8 6 H52 L44 66 H16 Z" fill="#ffffff" stroke="#b9c2cc" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 26 H48" stroke="#ff8fb1" strokeWidth="6" />
    </svg>
  )
}

export function PlasticBag({ tint = '#bfe6ff' }: { tint?: string }) {
  return (
    <svg viewBox="0 0 70 80" className="st-svgprop" aria-hidden="true">
      <path d="M14 22 C10 50 12 72 35 74 C58 72 60 50 56 22 Z" fill={tint} opacity="0.85" stroke="#7aa7c4" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M20 22 C18 6 30 6 28 22 M42 22 C40 6 52 6 50 22" stroke="#7aa7c4" strokeWidth="3" fill="none" />
      <path d="M22 34 C24 50 30 60 36 62" stroke="#fff" strokeWidth="3" fill="none" opacity="0.7" />
    </svg>
  )
}

export function Bin() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 80 100" className="st-svgprop" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" x2="1">
          <stop offset="0" stopColor="#2f9e5c" />
          <stop offset="0.4" stopColor="#5fd08b" />
          <stop offset="1" stopColor="#23804a" />
        </linearGradient>
      </defs>
      <rect x="10" y="20" width="60" height="76" rx="8" fill={`url(#${id}b)`} stroke="#1d6b3d" strokeWidth="3" />
      <rect x="6" y="12" width="68" height="12" rx="5" fill="#3fb874" stroke="#1d6b3d" strokeWidth="3" />
      <path d="M30 46 L40 36 L50 46 M40 36 V68" stroke="#e8fff0" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
