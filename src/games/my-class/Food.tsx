import type { FoodKind } from './types'

const INK = '#4a3b5c'

/** South Indian tiffin, drawn small: idli, vada, dosa, laddu. */
export function Food({ kind }: { kind: FoodKind }) {
  return (
    <svg viewBox="0 0 100 100" className={`mc-food mc-food--${kind}`} aria-hidden="true">
      {kind === 'idli' && (
        <g stroke={INK} strokeWidth="4">
          <ellipse cx="50" cy="60" rx="40" ry="24" fill="#fffdf4" />
          <path d="M18 54 Q50 40 82 54" fill="none" stroke="#e8dfc8" strokeWidth="5" />
          <circle cx="40" cy="62" r="2" fill="#d9cfb4" stroke="none" />
          <circle cx="60" cy="66" r="2" fill="#d9cfb4" stroke="none" />
        </g>
      )}
      {kind === 'vada' && (
        <g stroke={INK} strokeWidth="4">
          <circle cx="50" cy="52" r="38" fill="#c8812e" />
          <circle cx="50" cy="52" r="11" fill="#fff4dc" />
          <circle cx="32" cy="40" r="3" fill="#7a4a17" stroke="none" />
          <circle cx="68" cy="62" r="3" fill="#7a4a17" stroke="none" />
        </g>
      )}
      {kind === 'dosa' && (
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <path d="M8 74 L92 30 L92 74Z" fill="#e9a93a" />
          <path d="M30 70 L86 40" stroke="#c5801c" strokeWidth="3" fill="none" />
        </g>
      )}
      {kind === 'laddu' && (
        <g stroke={INK} strokeWidth="4">
          <circle cx="50" cy="52" r="36" fill="#ffad33" />
          {[[38, 40], [58, 36], [64, 58], [44, 64], [52, 50]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3" fill="#e07b00" stroke="none" />
          ))}
        </g>
      )}
    </svg>
  )
}
