/**
 * One school child, drawn as a parametrised inline-SVG rig (original art).
 * Pose with `arms`, `mouth`, `eyes` and `act`; the look (skin, hair style,
 * ribbons, glasses…) comes from the roster in kids.ts.
 */
export type HairStyle = 'crop' | 'side' | 'curly' | 'plaits' | 'puffs' | 'bun' | 'bob'
export type KidLook = {
  skin: string
  hair: string
  style: HairStyle
  girl?: boolean
  ribbon?: string
  bindi?: boolean
  glasses?: boolean
  flower?: boolean
  tilak?: boolean
  /** 0.85 = tiny, 1 = normal */
  size?: number
}
export type KidArms = 'down' | 'up' | 'out' | 'raise' | 'wave' | 'hold' | 'shh'
export type KidMouth = 'smile' | 'laugh' | 'o' | 'sad' | 'talk'
export type KidEyes = 'open' | 'happy' | 'closed' | 'wide'
export type KidAct = 'idle' | 'walk' | 'sleep' | 'dance' | 'hiccup' | 'jump' | 'squat' | 'bounce' | 'shy' | 'wobble'

const INK = '#4a3b5c'
/** viewBox that frames just the head (register photos, cards). */
export const FACE = '30 14 140 150'
const SHIRT = '#8fd0ee'
const NAVY = '#33508f'

function HairBack({ look }: { look: KidLook }) {
  const h = look.hair
  switch (look.style) {
    case 'plaits':
      return (
        <g>
          {[
            ['M56 96 Q38 140 44 196', 44, 196],
            ['M144 96 Q162 140 156 196', 156, 196],
          ].map(([d, x, y]) => (
            <g key={String(d)}>
              <path d={String(d)} stroke={INK} strokeWidth="19" fill="none" strokeLinecap="round" />
              <path d={String(d)} stroke={h} strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray="9 3" />
              <g transform={`translate(${x} ${y})`}>
                <path d="M0 0 L-14 -9 L-14 9Z M0 0 L14 -9 L14 9Z" fill={look.ribbon ?? '#e84a5f'} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
                <circle r="4" fill={look.ribbon ?? '#e84a5f'} stroke={INK} strokeWidth="2.5" />
              </g>
            </g>
          ))}
        </g>
      )
    case 'bun':
      return <circle cx="100" cy="36" r="24" fill={h} stroke={INK} strokeWidth="3" />
    case 'puffs':
      return (
        <g fill={h} stroke={INK} strokeWidth="3">
          <circle cx="46" cy="70" r="21" />
          <circle cx="154" cy="70" r="21" />
        </g>
      )
    case 'bob':
      return <path d="M46 100 Q40 150 62 150 L138 150 Q160 150 154 100Z" fill={h} stroke={INK} strokeWidth="3" />
    default:
      return null
  }
}

function HairFront({ look }: { look: KidLook }) {
  const h = look.hair
  const p = { fill: h, stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const }
  switch (look.style) {
    case 'crop':
      return <path d="M49 98 Q44 40 100 38 Q156 40 151 98 Q146 70 128 64 Q114 72 100 66 Q86 72 72 64 Q54 70 49 98Z" {...p} />
    case 'side':
      return <path d="M49 100 Q42 38 104 38 Q158 42 151 100 Q148 72 134 62 Q100 58 76 76 Q86 62 84 60 Q60 66 49 100Z" {...p} />
    case 'curly':
      return (
        <g {...p}>
          {[
            [56, 78], [64, 56], [82, 44], [100, 40], [118, 44], [136, 56], [144, 78],
          ].map(([x, y]) => <circle key={x} cx={x} cy={y} r="16" />)}
          <path d="M50 84 Q100 48 150 84 Q100 66 50 84Z" stroke="none" />
        </g>
      )
    case 'bob':
      return <path d="M47 104 Q42 38 100 38 Q158 38 153 104 Q150 74 130 70 Q100 78 70 70 Q50 74 47 104Z" {...p} />
    default:
      // Girls: middle parting
      return <path d="M48 104 Q42 40 100 40 Q158 40 152 104 Q150 66 106 60 L100 70 L94 60 Q50 66 48 104Z" {...p} />
  }
}

function Mouth({ mouth }: { mouth: KidMouth }) {
  switch (mouth) {
    case 'laugh':
      return (
        <g>
          <path d="M84 118 Q100 144 116 118Z" fill="#6b2b3a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M92 132 Q100 126 108 132 Q100 140 92 132Z" fill="#ff8fa3" />
        </g>
      )
    case 'o':
      return <ellipse cx="100" cy="127" rx="6" ry="8" fill="#6b2b3a" stroke={INK} strokeWidth="3" />
    case 'sad':
      return <path d="M88 132 Q100 120 112 132" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    case 'talk':
      return <ellipse className="kid__talk" cx="100" cy="126" rx="9" ry="8" fill="#6b2b3a" stroke={INK} strokeWidth="3" />
    default:
      return <path d="M86 120 Q100 134 114 120" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
  }
}

function Eyes({ eyes }: { eyes: KidEyes }) {
  if (eyes === 'happy')
    return (
      <g stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M74 104 Q82 94 90 104" />
        <path d="M110 104 Q118 94 126 104" />
      </g>
    )
  if (eyes === 'closed')
    return (
      <g stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M74 101 Q82 108 90 101" />
        <path d="M110 101 Q118 108 126 101" />
      </g>
    )
  const r = eyes === 'wide' ? 1.25 : 1
  return (
    <g className="kid__eyes">
      {[82, 118].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="101" rx={6.5 * r} ry={8.5 * r} fill="#2b2033" />
          <circle cx={x + 2.5} cy="97" r="2.6" fill="#fff" />
        </g>
      ))}
    </g>
  )
}

export default function Kid({
  look,
  arms = 'down',
  mouth = 'smile',
  eyes = 'open',
  act = 'idle',
  className = '',
  crop,
}: {
  /** a viewBox to show only part, e.g. FACE for the head */
  crop?: string
  look: KidLook
  arms?: KidArms
  mouth?: KidMouth
  eyes?: KidEyes
  act?: KidAct
  className?: string
}) {
  const skin = look.skin
  const arm = (side: 'l' | 'r') => {
    const sx = side === 'l' ? 66 : 134
    const dir = side === 'l' ? -1 : 1
    return (
      <g className={`kid__arm kid__arm--${side}`}>
        <path d={`M${sx} 170 Q${sx + dir * 8} 200 ${sx + dir * 4} 226`} stroke={INK} strokeWidth="18" fill="none" strokeLinecap="round" />
        <path d={`M${sx} 170 Q${sx + dir * 8} 200 ${sx + dir * 4} 226`} stroke={skin} strokeWidth="13" fill="none" strokeLinecap="round" />
        <path d={`M${sx} 168 L${sx + dir * 5} 186`} stroke={SHIRT} strokeWidth="20" strokeLinecap="round" />
        <circle cx={sx + dir * 4} cy="228" r="9" fill={skin} stroke={INK} strokeWidth="3" />
      </g>
    )
  }
  return (
    <svg
      viewBox={crop ?? '0 0 200 300'}
      className={`kid kid--${act} ${crop ? 'kid--crop' : ''} ${className}`}
      data-arms={arms}
      style={{ ['--kid-size' as string]: look.size ?? 1 }}
      aria-hidden="true"
    >
      <ellipse className="kid__shadow" cx="100" cy="290" rx="46" ry="7" fill="#0002" />
      <g className="kid__whole">
        <g className="kid__legs">
          {[80, 120].map((x) => (
            <g key={x}>
              <rect x={x - 9} y="236" width="18" height="44" rx="8" fill={skin} stroke={INK} strokeWidth="3" />
              <path d={`M${x - 14} 288 Q${x - 14} 274 ${x} 274 Q${x + 16} 274 ${x + 16} 288Z`} fill="#3a2e3f" />
            </g>
          ))}
          {!look.girl && <path d="M60 228 L140 228 L144 256 L104 256 L100 246 L96 256 L56 256Z" fill={NAVY} stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
        </g>
        <g className="kid__upper">
          <g className="kid__hairback">
            <HairBack look={look} />
          </g>
          {/* shirt / pinafore */}
          <path d="M62 168 Q100 150 138 168 L144 236 Q100 246 56 236Z" fill={SHIRT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {look.girl && <path d="M74 176 L126 176 L148 252 Q100 262 52 252Z" fill={NAVY} stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
          <path d="M84 158 L100 176 L116 158 L108 160 L100 168 L92 160Z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          {!look.girl && <path d="M96 172 L104 172 L106 206 L100 214 L94 206Z" fill="#c0392b" stroke={INK} strokeWidth="2" />}
          {arm('l')}
          <g className="kid__head">
            <circle cx="52" cy="106" r="11" fill={skin} stroke={INK} strokeWidth="3" />
            <circle cx="148" cy="106" r="11" fill={skin} stroke={INK} strokeWidth="3" />
            <ellipse cx="100" cy="100" rx="51" ry="55" fill={skin} stroke={INK} strokeWidth="3" />
            <HairFront look={look} />
            {look.flower && (
              <g fill="#fff" stroke={INK} strokeWidth="1.5">
                {[[142, 60], [150, 72], [154, 86], [146, 50]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="6" />)}
                <path d="M138 46 L144 40" stroke="#4caf50" strokeWidth="3" />
              </g>
            )}
            {(look.style === 'puffs' || look.style === 'bob') && look.ribbon && (
              <path d="M128 52 L144 44 L144 60Z M128 52 L114 44 L114 60Z" fill={look.ribbon} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            )}
            <circle cx="70" cy="118" r="9" fill="#ff8fa0" opacity=".45" />
            <circle cx="130" cy="118" r="9" fill="#ff8fa0" opacity=".45" />
            <Eyes eyes={eyes} />
            {look.glasses && (
              <g stroke={INK} strokeWidth="3.5" fill="#ffffff30">
                <circle cx="82" cy="101" r="15" />
                <circle cx="118" cy="101" r="15" />
                <path d="M97 99 Q100 95 103 99" fill="none" />
              </g>
            )}
            {look.bindi && <circle cx="100" cy="80" r="4" fill="#d7263d" />}
            {look.tilak && <rect x="97.5" y="70" width="5" height="14" rx="2.5" fill="#e85d04" />}
            <Mouth mouth={mouth} />
          </g>
          {arm('r')}
        </g>
      </g>
    </svg>
  )
}
