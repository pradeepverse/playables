export type PipMood = 'idle' | 'think' | 'happy'

/** Pip, an original round lilac owlet who perches on the picture card. */
export default function Pip({ mood }: { mood: PipMood }) {
  const happy = mood === 'happy'
  const think = mood === 'think'
  const wy = happy ? 52 : 64
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g>
        <ellipse cx="17" cy={wy} rx="10" ry="17" fill="#9c7ff5" transform={`rotate(${happy ? -40 : 20} 17 ${wy})`} />
        <ellipse cx="83" cy={wy} rx="10" ry="17" fill="#9c7ff5" transform={`rotate(${happy ? 40 : -20} 83 ${wy})`} />
      </g>
      <path d="M26 30 L22 12 L40 24 Z" fill="#9c7ff5" />
      <path d="M74 30 L78 12 L60 24 Z" fill="#9c7ff5" />
      <ellipse cx="50" cy="58" rx="36" ry="35" fill="url(#lw-pip-body)" />
      <ellipse cx="44" cy="34" rx="14" ry="6" fill="#fff" opacity=".35" transform="rotate(-15 44 34)" />
      <ellipse cx="50" cy="72" rx="21" ry="18" fill="#f4eeff" />
      <path d="M42 70q4 3 8 0q4 3 8 0" fill="none" stroke="#d9ccff" strokeWidth="2" strokeLinecap="round" />
      {happy ? (
        <>
          <path d="M30 50q7-9 14 0" fill="none" stroke="#3b2f2f" strokeWidth="4" strokeLinecap="round" />
          <path d="M56 50q7-9 14 0" fill="none" stroke="#3b2f2f" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="37" cy="49" r="12" fill="#fff" />
          <circle cx="63" cy="49" r="12" fill="#fff" />
          <circle cx={think ? 35 : 39} cy={think ? 47 : 51} r="6.5" fill="#3b2f2f" />
          <circle cx="61" cy={think ? 47 : 51} r="6.5" fill="#3b2f2f" />
          <circle cx={think ? 37 : 41} cy={think ? 45 : 49} r="2.2" fill="#fff" />
          <circle cx="63" cy={think ? 45 : 49} r="2.2" fill="#fff" />
          <ellipse className="lid" cx="37" cy="49" rx="12.5" ry="12.5" fill="#b49bff" />
          <ellipse className="lid" cx="63" cy="49" rx="12.5" ry="12.5" fill="#b49bff" />
        </>
      )}
      <ellipse cx="27" cy="62" rx="5" ry="3" fill="#ff8fb1" opacity=".6" />
      <ellipse cx="73" cy="62" rx="5" ry="3" fill="#ff8fb1" opacity=".6" />
      <path d={`M45 58 L55 58 L50 ${happy ? 68 : 65} Z`} fill="#ffa23a" stroke="#ffa23a" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="40" cy="93" rx="6" ry="3.5" fill="#ffa23a" />
      <ellipse cx="60" cy="93" rx="6" ry="3.5" fill="#ffa23a" />
    </svg>
  )
}
