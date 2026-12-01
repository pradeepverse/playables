import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { games } from '../games/registry'
import { speak } from '../lib/speech'
import { sfx } from '../lib/sound'
import { load, save } from '../lib/storage'

const AGE_FILTERS = [
  { id: 'all', label: 'All', min: 0, max: 99 },
  { id: 'little', label: 'Ages 2–3', min: 2, max: 3 },
  { id: 'big', label: 'Ages 4–6', min: 4, max: 6 },
  { id: 'older', label: 'Ages 7+', min: 7, max: 99 },
] as const

type FilterId = (typeof AGE_FILTERS)[number]['id']

export default function Home() {
  const navigate = useNavigate()
  const [filterId, setFilterId] = useState<FilterId>(() => load<FilterId>('ageFilter', 'all'))
  const filter = AGE_FILTERS.find((f) => f.id === filterId) ?? AGE_FILTERS[0]
  const shown = games.filter((g) => g.minAge <= filter.max && g.maxAge >= filter.min)

  const chooseFilter = (id: FilterId) => {
    setFilterId(id)
    save('ageFilter', id)
  }

  const open = (id: string, title: string) => {
    sfx.pop()
    void speak(title) // pre-readers hear what they picked
    navigate(`/play/${id}`)
  }

  return (
    <div className="home">
      <header className="home__header">
        <h1>
          <span aria-hidden="true">🎈</span> Playables
        </h1>
        <nav className="home__filters" aria-label="Age">
          {AGE_FILTERS.map((f) => (
            <button
              key={f.id}
              className="chip"
              aria-pressed={f.id === filterId}
              onClick={() => chooseFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </nav>
      </header>

      {shown.length === 0 ? (
        <div className="home__empty">
          <div className="home__empty-emoji" aria-hidden="true">🧸</div>
          <p>{games.length === 0 ? 'Games are on their way!' : 'No games for this age yet.'}</p>
        </div>
      ) : (
        <ul className="home__grid">
          {shown.map((g) => (
            <li key={g.id}>
              <button className="card" style={{ background: g.color }} onClick={() => open(g.id, g.title)}>
                <span className="card__emoji" aria-hidden="true">{g.emoji}</span>
                <span className="card__title">{g.title}</span>
                <span className="card__meta">
                  Ages {g.minAge}–{g.maxAge} · {g.skills.join(', ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
