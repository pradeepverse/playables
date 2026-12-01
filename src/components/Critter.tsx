import './Critter.css'

export type CritterKind = 'kitten' | 'bunny' | 'puppy' | 'duck' | 'bear' | 'frog' | 'pig'
export type CritterMood = 'happy' | 'sad' | 'surprised' | 'celebrating'

const INK = '#4A3B5C'

/** [body, belly, ear/accent] */
const PALETTE: Record<CritterKind, [string, string, string]> = {
  kitten: ['#FFB870', '#FFE7C7', '#FF9EB1'],
  bunny: ['#F4F0FF', '#FFFFFF', '#FFB3C6'],
  puppy: ['#E0B98A', '#FFF1DC', '#B98B5E'],
  duck: ['#FFE066', '#FFF6C2', '#FFA94D'],
  bear: ['#B98B5E', '#E9CBA7', '#8E6640'],
  frog: ['#8FD694', '#DFF5D0', '#5FBF7A'],
  pig: ['#FFC2D0', '#FFE3EA', '#FF8FAB'],
}

const MOUTH: Record<CritterMood, string> = {
  happy: 'M88 134 Q100 146 112 134',
  sad: 'M88 142 Q100 132 112 142',
  surprised: '',
  celebrating: 'M86 132 Q100 154 114 132 Z',
}

/**
 * A round, original cartoon animal drawn in inline SVG. It breathes, blinks and
 * wiggles its ears by itself; `mood` changes its face and how it moves.
 * Size it with CSS (width/height on the element or a parent).
 */
export default function Critter({
  kind,
  mood = 'happy',
  colors,
  dirty = false,
  className = '',
}: {
  kind: CritterKind
  mood?: CritterMood
  /** Override [body, belly] to make a differently coloured friend. */
  colors?: [string, string]
  /** Mud spots (for a "wash me" scene). */
  dirty?: boolean
  className?: string
}) {
  const [b0, b1, ear] = PALETTE[kind]
  const body = colors?.[0] ?? b0
  const belly = colors?.[1] ?? b1
  const snout = kind === 'duck' || kind === 'pig'
  const mouthShift = snout ? 'translate(0 12)' : undefined

  return (
    <svg viewBox="0 0 200 200" className={`critter critter--${mood} ${className}`} aria-hidden="true">
      <ellipse className="critter__shadow" cx="100" cy="190" rx="54" ry="8" fill="#0002" />
      <g className="critter__bob">
        {/* ears / head features behind the body */}
        <g className="critter__ears">
          {kind === 'kitten' && (
            <>
              <path d="M42 92 L52 30 L92 64Z" fill={body} strokeLinejoin="round" />
              <path d="M158 92 L148 30 L108 64Z" fill={body} />
              <path d="M54 80 L58 46 L80 64Z" fill={ear} />
              <path d="M146 80 L142 46 L120 64Z" fill={ear} />
            </>
          )}
          {kind === 'pig' && (
            <>
              <path d="M46 84 L54 38 L90 62Z" fill={ear} />
              <path d="M154 84 L146 38 L110 62Z" fill={ear} />
            </>
          )}
          {kind === 'bunny' && (
            <>
              <ellipse cx="76" cy="44" rx="15" ry="40" fill={body} transform="rotate(-8 76 44)" />
              <ellipse cx="124" cy="44" rx="15" ry="40" fill={body} transform="rotate(8 124 44)" />
              <ellipse cx="76" cy="46" rx="7" ry="28" fill={ear} transform="rotate(-8 76 46)" />
              <ellipse cx="124" cy="46" rx="7" ry="28" fill={ear} transform="rotate(8 124 46)" />
            </>
          )}
          {kind === 'bear' && (
            <>
              <circle cx="52" cy="68" r="20" fill={body} />
              <circle cx="148" cy="68" r="20" fill={body} />
              <circle cx="52" cy="68" r="10" fill={ear} />
              <circle cx="148" cy="68" r="10" fill={ear} />
            </>
          )}
          {kind === 'frog' && (
            <>
              <circle cx="68" cy="74" r="28" fill={body} />
              <circle cx="132" cy="74" r="28" fill={body} />
            </>
          )}
          {kind === 'duck' && (
            <path d="M94 62 q2 -22 8 -4 q8 -16 8 6" stroke={body} strokeWidth="7" fill="none" strokeLinecap="round" />
          )}
        </g>

        {/* feet, body, belly */}
        <ellipse cx="72" cy="180" rx="20" ry="10" fill={kind === 'duck' ? ear : body} />
        <ellipse cx="128" cy="180" rx="20" ry="10" fill={kind === 'duck' ? ear : body} />
        <ellipse cx="100" cy="122" rx="70" ry="62" fill={body} />
        <ellipse cx="100" cy="152" rx="40" ry="26" fill={belly} />

        {kind === 'puppy' && (
          <g className="critter__ears">
            <ellipse cx="42" cy="100" rx="18" ry="36" fill={ear} transform="rotate(25 42 100)" />
            <ellipse cx="158" cy="100" rx="18" ry="36" fill={ear} transform="rotate(-25 158 100)" />
          </g>
        )}

        {/* paws */}
        <g className="critter__paws">
          <ellipse className="critter__paw critter__paw--l" cx="40" cy="150" rx="15" ry="12" fill={body} />
          <ellipse className="critter__paw critter__paw--r" cx="160" cy="150" rx="15" ry="12" fill={body} />
        </g>

        {dirty && (
          <g className="critter__mud" fill="#8B5E3C" opacity="0.85">
            <circle cx="62" cy="96" r="9" />
            <circle cx="140" cy="150" r="12" />
            <circle cx="120" cy="80" r="6" />
            <ellipse cx="80" cy="162" rx="11" ry="7" />
            <circle cx="152" cy="112" r="5" />
          </g>
        )}

        {/* eyes */}
        <Eyes mood={mood} frog={kind === 'frog'} />

        {/* cheeks */}
        <ellipse cx="56" cy="134" rx="11" ry="7" fill="#FF9EB1" opacity=".7" />
        <ellipse cx="144" cy="134" rx="11" ry="7" fill="#FF9EB1" opacity=".7" />

        {/* nose / snout */}
        {kind === 'duck' && <ellipse cx="100" cy="130" rx="20" ry="10" fill={ear} />}
        {kind === 'pig' && (
          <>
            <ellipse cx="100" cy="128" rx="17" ry="12" fill={ear} />
            <circle cx="94" cy="128" r="3" fill={INK} />
            <circle cx="106" cy="128" r="3" fill={INK} />
          </>
        )}
        {kind === 'kitten' && <path d="M94 122 L106 122 L100 129Z" fill={ear} />}
        {kind === 'bunny' && <ellipse cx="100" cy="124" rx="5" ry="4" fill={ear} />}
        {(kind === 'puppy' || kind === 'bear') && <ellipse cx="100" cy="124" rx="8" ry="6" fill={INK} />}

        {/* mouth */}
        <g transform={mouthShift}>
          {mood === 'surprised' ? (
            <ellipse cx="100" cy="138" rx="7" ry="9" fill={INK} />
          ) : mood === 'celebrating' ? (
            <>
              <path d={MOUTH.celebrating} fill={INK} />
              <ellipse cx="100" cy="146" rx="6" ry="4" fill="#FF8FA3" />
            </>
          ) : (
            <path d={MOUTH[mood]} stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>
    </svg>
  )
}

function Eyes({ mood, frog }: { mood: CritterMood; frog: boolean }) {
  const y = frog ? 72 : 108
  const lx = frog ? 68 : 74
  const rx = frog ? 132 : 126
  if (mood === 'celebrating') {
    return (
      <g stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round">
        <path d={`M${lx - 10} ${y + 4} Q${lx} ${y - 8} ${lx + 10} ${y + 4}`} />
        <path d={`M${rx - 10} ${y + 4} Q${rx} ${y - 8} ${rx + 10} ${y + 4}`} />
      </g>
    )
  }
  const big = mood === 'surprised' ? 1.2 : 1
  return (
    <>
      <g className="critter__eyes" style={{ transformOrigin: `100px ${y}px` }}>
        {frog && (
          <>
            <circle cx={lx} cy={y} r="16" fill="#fff" />
            <circle cx={rx} cy={y} r="16" fill="#fff" />
          </>
        )}
        <ellipse cx={lx} cy={y} rx={10 * big} ry={13 * big} fill={INK} />
        <ellipse cx={rx} cy={y} rx={10 * big} ry={13 * big} fill={INK} />
        <circle cx={lx + 4} cy={y - 5} r="4" fill="#fff" />
        <circle cx={rx + 4} cy={y - 5} r="4" fill="#fff" />
      </g>
      {mood === 'sad' && (
        <>
          <g stroke={INK} strokeWidth="4" strokeLinecap="round">
            <path d={`M${lx - 12} ${y - 16} L${lx + 8} ${y - 24}`} />
            <path d={`M${rx + 12} ${y - 16} L${rx - 8} ${y - 24}`} />
          </g>
          <path className="critter__tear" d={`M${lx - 4} ${y + 16} q-6 10 0 14 q6 -4 0 -14Z`} fill="#7CC8FF" />
        </>
      )}
    </>
  )
}
