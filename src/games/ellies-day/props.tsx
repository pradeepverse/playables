/**
 * Scene props drawn to match Ellie: soft gradients, a coloured outline about
 * 1% of the object's size, round joins, a little highlight. Gradient ids come
 * from useId so copies never clash.
 */
import { useId } from 'react'

const uid = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '')

export function Idli({ hot }: { hot: boolean }) {
  const id = uid(useId())
  const dome = 'M14 66 C14 44 34 34 58 34 C82 34 102 44 102 66 C102 78 82 84 58 84 C34 84 14 78 14 66Z'
  return (
    <svg viewBox="0 0 160 110" className="ed-idli" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}i`} cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.65" stopColor="#f7f1e2" />
          <stop offset="1" stopColor="#e3d4b0" />
        </radialGradient>
      </defs>
      {hot && (
        <g className="ed-steam" stroke="#9fb3cf" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.9">
          <path d="M52 30 C42 20 62 12 52 0" />
          <path d="M80 34 C70 22 90 14 80 2" />
          <path d="M108 30 C98 20 118 12 108 0" />
        </g>
      )}
      <ellipse cx="82" cy="98" rx="70" ry="9" fill="#4a3b5c" opacity="0.15" />
      {[0, 46].map((dx, k) => (
        <g key={dx} transform={`translate(${dx} ${k * 8})`}>
          <path d={dome} fill={`url(#${id}i)`} stroke="#c7b083" strokeWidth="2.5" />
          <ellipse cx="44" cy="46" rx="16" ry="6" fill="#fff" opacity="0.85" />
          <g fill="#d9c8a0" opacity="0.7">
            <circle cx="66" cy="50" r="1.8" />
            <circle cx="78" cy="58" r="1.5" />
            <circle cx="40" cy="60" r="1.6" />
            <circle cx="56" cy="66" r="1.4" />
            <circle cx="86" cy="68" r="1.6" />
          </g>
        </g>
      ))}
    </svg>
  )
}

export function Tub() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 400 230" className="ed-tub" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#eef4fc" />
          <stop offset="1" stopColor="#cddcf1" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe6f6" />
        </linearGradient>
        <radialGradient id={`${id}f`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#f3f9ff" />
          <stop offset="1" stopColor="#d4e7fb" />
        </radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe28a" />
          <stop offset="1" stopColor="#e8a92c" />
        </linearGradient>
      </defs>
      {/* feet */}
      {[86, 314].map((x) => (
        <path key={x} d={`M${x - 18} 196 C${x - 20} 214 ${x - 10} 224 ${x} 224 C${x + 10} 224 ${x + 20} 214 ${x + 18} 196Z`} fill={`url(#${id}g)`} stroke="#c88a1c" strokeWidth="4" />
      ))}
      {/* body */}
      <path d="M24 58 H376 C376 58 372 160 326 192 C296 210 256 214 200 214 C144 214 104 210 74 192 C28 160 24 58 24 58Z" fill={`url(#${id}b)`} stroke="#8aa0c8" strokeWidth="5" strokeLinejoin="round" />
      <path d="M52 78 C56 130 74 166 100 184" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.9" />
      {/* rim */}
      <rect x="12" y="44" width="376" height="24" rx="12" fill={`url(#${id}r)`} stroke="#8aa0c8" strokeWidth="5" />
      {/* foam */}
      <g fill={`url(#${id}f)`} stroke="#b9d3ef" strokeWidth="3">
        {[
          [30, 42, 18], [56, 30, 22], [86, 40, 16], [108, 50, 10],
          [292, 50, 10], [314, 40, 16], [344, 30, 22], [370, 42, 18],
        ].map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill="#fff">
        {[[50, 22], [80, 32], [320, 32], [350, 22]].map(([cx, cy]) => (
          <circle key={`${cx}h`} cx={cx} cy={cy} r="5" />
        ))}
      </g>
    </svg>
  )
}

export function RubberDuck() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 120 110" className="ed-duck__svg" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}y`} cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff6b0" />
          <stop offset="0.55" stopColor="#ffd84a" />
          <stop offset="1" stopColor="#f2a900" />
        </radialGradient>
      </defs>
      <path d="M14 70 C14 52 30 46 48 50 C60 52 70 56 84 54 C100 52 112 60 110 74 C108 92 88 100 60 100 C34 100 14 90 14 70Z" fill={`url(#${id}y)`} stroke="#d38a00" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M86 54 C96 44 108 46 110 40 C112 52 104 60 96 62Z" fill="#ffd84a" stroke="#d38a00" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="42" cy="38" r="25" fill={`url(#${id}y)`} stroke="#d38a00" strokeWidth="3.5" />
      <path d="M18 40 C8 40 4 47 10 51 C17 55 26 50 28 46Z" fill="#ff8a3d" stroke="#d9622b" strokeWidth="3" strokeLinejoin="round" />
      <path d="M58 68 C70 60 88 64 90 76 C80 84 64 82 58 72Z" fill="#ffc72e" stroke="#e0a10a" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="37" cy="32" r="5" fill="#2e2338" />
      <circle cx="38.8" cy="30.2" r="1.8" fill="#fff" />
      <ellipse cx="50" cy="44" rx="6" ry="3.5" fill="#ff9e9e" opacity="0.6" />
      <ellipse cx="44" cy="24" rx="9" ry="5" fill="#fff" opacity="0.6" />
    </svg>
  )
}

export function BubbleWand() {
  return (
    <svg viewBox="0 0 80 170" className="ed-wand__svg" aria-hidden="true">
      <rect x="35" y="70" width="10" height="94" rx="5" fill="#ff9ecb" stroke="#d9558f" strokeWidth="3" />
      <circle cx="40" cy="40" r="30" fill="rgba(200,235,255,.25)" stroke="#ff6fae" strokeWidth="9" />
      <path d="M22 30 C26 20 34 16 42 16" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.8" />
    </svg>
  )
}

export function Rainbow() {
  const colors = ['#ff8a8a', '#ffc46b', '#fff07a', '#8fe39a', '#7cc8ff', '#b79bff']
  return (
    <svg viewBox="0 0 400 210" className="ed-rainbow" aria-hidden="true">
      {colors.map((c, i) => (
        <path key={c} d={`M${30 + i * 14} 200 A${170 - i * 14} ${170 - i * 14} 0 0 1 ${370 - i * 14} 200`} stroke={c} strokeWidth="14" fill="none" strokeLinecap="round" opacity="0.85" />
      ))}
    </svg>
  )
}

export function BedBack() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 400 250" className="ed-bed__back" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9b487" />
          <stop offset="1" stopColor="#c2834f" />
        </linearGradient>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfe3f6" />
        </linearGradient>
      </defs>
      <path d="M24 250 V96 C24 44 92 20 200 20 C308 20 376 44 376 96 V250Z" fill={`url(#${id}w)`} stroke="#8c5530" strokeWidth="5" strokeLinejoin="round" />
      <path d="M56 250 V104 C56 66 112 50 200 50 C288 50 344 66 344 104 V250Z" fill="#f3c79d" opacity="0.55" />
      <g fill="#fff" opacity="0.8">
        <path d="M200 64 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2Z" />
      </g>
      <path d="M70 196 C70 150 120 140 200 140 C280 140 330 150 330 196 C330 226 280 234 200 234 C120 234 70 226 70 196Z" fill={`url(#${id}p)`} stroke="#a7aedb" strokeWidth="4" />
    </svg>
  )
}

export function BedFront() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 440 140" className="ed-bed__front" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3a875" />
          <stop offset="1" stopColor="#b8763f" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e4e8fb" />
        </linearGradient>
      </defs>
      <rect x="14" y="6" width="412" height="44" rx="20" fill={`url(#${id}s)`} stroke="#a7aedb" strokeWidth="4" />
      <rect x="6" y="40" width="428" height="72" rx="22" fill={`url(#${id}w)`} stroke="#8c5530" strokeWidth="5" />
      <rect x="30" y="56" width="380" height="12" rx="6" fill="#f3c79d" opacity="0.6" />
      <rect x="20" y="104" width="34" height="32" rx="10" fill="#a8693a" stroke="#8c5530" strokeWidth="4" />
      <rect x="386" y="104" width="34" height="32" rx="10" fill="#a8693a" stroke="#8c5530" strokeWidth="4" />
    </svg>
  )
}

export function Blanket() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 400 200" className="ed-blanket__svg" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}q`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9a8ff" />
          <stop offset="1" stopColor="#8f7ae6" />
        </linearGradient>
        <pattern id={`${id}d`} width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 18 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1Z" fill="#fff6c8" opacity="0.9" />
          <circle cx="6" cy="48" r="3" fill="#fff" opacity="0.7" />
        </pattern>
      </defs>
      <path d="M8 26 C40 6 80 22 120 12 C160 2 200 20 240 10 C280 0 320 18 360 8 C376 4 392 12 392 24 V192 H8Z" fill={`url(#${id}q)`} stroke="#6a55c2" strokeWidth="5" strokeLinejoin="round" />
      <path d="M8 26 C40 6 80 22 120 12 C160 2 200 20 240 10 C280 0 320 18 360 8 C376 4 392 12 392 24 V192 H8Z" fill={`url(#${id}d)`} />
      <path d="M14 40 C60 26 110 36 160 28 C220 18 300 34 386 24" stroke="#fff" strokeWidth="4" strokeDasharray="10 10" fill="none" opacity="0.7" strokeLinecap="round" />
    </svg>
  )
}

export function Lamp({ on }: { on: boolean }) {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 200 300" className="ed-lamp__svg" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}g`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff3c2" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffe08a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffd36b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb3c8" />
          <stop offset="1" stopColor="#ef7fa0" />
        </linearGradient>
      </defs>
      <circle className="ed-lamp__glow" cx="100" cy="238" r="62" fill={`url(#${id}g)`} opacity={on ? 1 : 0} />
      <path d="M100 0 V140" stroke="#7d6b91" strokeWidth="4" />
      <rect x="88" y="134" width="24" height="18" rx="6" fill="#9a88ad" stroke="#6b5a80" strokeWidth="3" />
      <path d="M40 226 C40 178 70 148 100 148 C130 148 160 178 160 226Z" fill={`url(#${id}s)`} stroke="#c45379" strokeWidth="4" strokeLinejoin="round" />
      <path d="M62 204 C64 182 78 166 96 160" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.6" />
      <ellipse cx="100" cy="226" rx="60" ry="10" fill="#d9668c" stroke="#c45379" strokeWidth="3" />
      <circle cx="100" cy="234" r="14" fill={on ? '#fff7d1' : '#d9d4df'} stroke={on ? '#f2c14e' : '#a59cb3'} strokeWidth="3" />
    </svg>
  )
}

export function Toothbrush() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 60 200" className="ed-brush__svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9ff0dc" />
          <stop offset="1" stopColor="#3fb59a" />
        </linearGradient>
      </defs>
      <rect x="14" y="6" width="32" height="38" rx="8" fill="#ffffff" stroke="#7fb2cf" strokeWidth="3" />
      <g stroke="#a8dcf0" strokeWidth="3" strokeLinecap="round">
        <path d="M22 12 V38" />
        <path d="M30 12 V38" />
        <path d="M38 12 V38" />
      </g>
      <rect x="20" y="40" width="20" height="150" rx="10" fill={`url(#${id}h)`} stroke="#2f8f7a" strokeWidth="3" />
      <rect x="24" y="120" width="12" height="56" rx="6" fill="#ffffff" opacity="0.5" />
    </svg>
  )
}

export function Cup() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 100 90" className="ed-cup__svg" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bfe6ff" />
          <stop offset="1" stopColor="#6fb8ea" />
        </linearGradient>
      </defs>
      <path d="M14 8 H86 L76 82 C75 86 72 88 68 88 H32 C28 88 25 86 24 82Z" fill={`url(#${id}c)`} stroke="#4e8fbf" strokeWidth="4" strokeLinejoin="round" />
      <path d="M26 18 L32 76" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
    </svg>
  )
}

export function Moon() {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 120 120" className="ed-moon__svg" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}m`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="1" stopColor="#ffd966" />
        </radialGradient>
        <radialGradient id={`${id}g`} cx="50%" cy="50%" r="50%">
          <stop offset="0.5" stopColor="#fff4c2" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff4c2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="58" fill={`url(#${id}g)`} />
      <path d="M70 18 A42 42 0 1 0 100 82 A34 34 0 1 1 70 18Z" fill={`url(#${id}m)`} stroke="#e8b931" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="56" cy="74" r="2.6" fill="#4a3b5c" />
      <path d="M62 84 Q68 88 74 84" stroke="#4a3b5c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <ellipse cx="54" cy="84" rx="5" ry="3" fill="#ffb3a3" opacity="0.6" />
    </svg>
  )
}

export function Star({ className = '' }: { className?: string }) {
  const id = uid(useId())
  return (
    <svg viewBox="0 0 100 100" className={`ed-star__svg ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}s`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="1" stopColor="#ffcf3f" />
        </radialGradient>
      </defs>
      <path d="M50 8 L61 36 L91 38 L68 57 L76 87 L50 70 L24 87 L32 57 L9 38 L39 36Z" fill={`url(#${id}s)`} stroke="#e8a92c" strokeWidth="6" strokeLinejoin="round" />
      <ellipse cx="42" cy="40" rx="7" ry="4" fill="#fff" opacity="0.8" />
    </svg>
  )
}
