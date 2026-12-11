import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../lib/sound'
import { pick, shuffle } from '../../lib/random'
import p from './phrases.json'
import { KILI, plainLine, simonLine, type Choice, type Place, type Step, type Turn } from './days'
import { PicButton, SayIt, useAlive, useRoom, wait } from './room'

type Done = { onDone: () => void }

export function StepView({ step, onDone }: { step: Step } & Done) {
  switch (step.kind) {
    case 'actions':
      return step.simon ? <Simon step={step} onDone={onDone} /> : <Actions step={step} onDone={onDone} />
    case 'choose':
      return <Choose step={step} onDone={onDone} />
    case 'yesno':
      return <YesNo step={step} onDone={onDone} />
    case 'talk':
      return <Talk step={step} onDone={onDone} />
    case 'order':
      return <Order step={step} onDone={onDone} />
    case 'roll':
      return <Roll step={step} onDone={onDone} />
  }
}

/** Show a step's name and have Kili introduce it, then run `go`. */
function useIntro(intro: string, go: () => void) {
  const room = useRoom()
  const alive = useAlive()
  useEffect(() => {
    void (async () => {
      await room.kiliSay(intro)
      if (alive.current) go()
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------------- actions: Head-shoulders, Mirror Me, Animal walk ----------------

function Actions({ step, onDone }: { step: Extract<Step, { kind: 'actions' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const order = useMemo(() => (step.title.startsWith('Head') ? [...step.items, ...step.items] : shuffle(step.items)), [step])
  const [i, setI] = useState(-1)
  const [doing, setDoing] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const busy = useRef(true)

  const call = async (n: number) => {
    setI(n)
    busy.current = true
    await room.kiliSay(order[n].call)
    busy.current = false
  }
  useIntro(step.intro, () => void call(0))

  const tap = async (pic: string) => {
    if (busy.current || i < 0) return
    const want = order[i]
    if (pic !== want.pic) {
      sfx.boing()
      setWrong(pic)
      window.setTimeout(() => setWrong(null), 500)
      return
    }
    busy.current = true
    sfx.chime()
    setDoing(pic)
    room.hop()
    await room.kiliSay(want.me)
    if (!alive.current) return
    setDoing(null)
    if (i + 1 < order.length) return void call(i + 1)
    onDone()
  }

  return (
    <div className="et-stage">
      {doing && <div className="et-doing">{doing}</div>}
      <div className="et-grid">
        {step.items.map((it) => (
          <PicButton key={it.pic} pic={it.pic} size="l" onTap={() => void tap(it.pic)} state={wrong === it.pic ? 'wrong' : undefined} />
        ))}
      </div>
    </div>
  )
}

// ---------------- Simon Says (then she is Simon) ----------------

function Simon({ step, onDone }: { step: Extract<Step, { kind: 'actions' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const rounds = useMemo(() => {
    const r = shuffle([...step.items, ...step.items]).slice(0, 5).map((it) => ({ it, simon: true }))
    r[1].simon = false
    r[3].simon = false
    return r
  }, [step])
  const [i, setI] = useState(-1)
  const [doing, setDoing] = useState<string | null>(null)
  const [swap, setSwap] = useState(false)
  const busy = useRef(true)

  const call = async (n: number) => {
    setI(n)
    busy.current = true
    const r = rounds[n]
    await room.kiliSay(r.simon ? simonLine(r.it.call) : plainLine(r.it.call))
    busy.current = false
  }
  useIntro(step.intro, () => void call(0))

  const next = async () => {
    await wait(300)
    if (!alive.current) return
    setDoing(null)
    if (i + 1 < rounds.length) return void call(i + 1)
    if (step.swap) {
      await room.kiliSay(KILI.simonSwap)
      if (alive.current) setSwap(true)
    } else onDone()
  }

  const tap = async (pic: string | 'still') => {
    if (busy.current || i < 0) return
    const r = rounds[i]
    busy.current = true
    if (pic === 'still') {
      if (r.simon) {
        sfx.boing()
        busy.current = false
        return
      }
      sfx.chime()
      await room.kiliSay(KILI.simonGood)
      return void next()
    }
    if (!r.simon) {
      sfx.giggle()
      setDoing(pic)
      await room.kiliSay(KILI.simonOops)
      return void next()
    }
    if (pic !== r.it.pic) {
      sfx.boing()
      busy.current = false
      return
    }
    sfx.chime()
    setDoing(pic)
    room.hop()
    await wait(700)
    void next()
  }

  if (swap)
    return (
      <div className="et-stage">
        <div className="et-doing et-doing--kili">{step.items.find((x) => step.swap!.toLowerCase().includes(x.call.split(',')[0].toLowerCase()))?.pic ?? '🦘'}</div>
        <SayIt
          line={step.swap!}
          pic="👑"
          onDone={async () => {
            room.hop()
            await room.kiliSay(KILI.simonDid)
            onDone()
          }}
        />
      </div>
    )

  return (
    <div className="et-stage">
      {doing && <div className="et-doing">{doing}</div>}
      <div className="et-grid">
        {step.items.map((it) => (
          <PicButton key={it.pic} pic={it.pic} size="l" onTap={() => void tap(it.pic)} />
        ))}
        <PicButton pic="✋" label="Stand still" size="l" onTap={() => void tap('still')} />
      </div>
    </div>
  )
}

// ---------------- choose: Mirror faces, Magic Bag, I Spy, Odd One Out, Guess Who ----------------

function PlaceScene({ place }: { place: Place }) {
  return (
    <div className={`et-place et-place--${place}`}>
      <span className="et-place__box">📦</span>
      <span className="et-place__king">♚</span>
    </div>
  )
}

function Choose({ step, onDone }: { step: Extract<Step, { kind: 'choose' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [phase, setPhase] = useState<'dance' | 'ask' | 'say'>('ask')
  const [wrong, setWrong] = useState<string | null>(null)
  const [right, setRight] = useState<string | null>(null)
  const busy = useRef(true)
  const r = step.rounds[i]

  const start = async (n: number) => {
    setI(n)
    setRight(null)
    busy.current = true
    if (step.look === 'freeze') {
      setPhase('dance')
      for (let k = 0; k < 8; k++) {
        sfx.note([0, 2, 4, 2, 5, 4, 2, 0][k])
        await wait(300)
      }
      if (!alive.current) return
      await room.kiliSay(KILI.freeze)
    }
    setPhase('ask')
    await room.kiliSay(step.rounds[n].ask)
    busy.current = false
  }
  useIntro(step.intro, () => void start(0))

  const tap = async (c: Choice) => {
    if (busy.current || !r) return
    if (!c.right) {
      sfx.boing()
      setWrong(c.pic)
      window.setTimeout(() => setWrong(null), 500)
      busy.current = true
      await room.kiliSay(p.tryAnother)
      busy.current = false
      return
    }
    busy.current = true
    sfx.chime()
    setRight(c.pic)
    await wait(500)
    if (alive.current) setPhase('say')
  }

  if (!r) return <div className="et-stage" />
  const reveal = right !== null
  return (
    <div className={`et-stage et-choose et-choose--${step.look ?? 'plain'}`}>
      {phase === 'dance' && <div className="et-doing et-dance">💃</div>}
      {phase !== 'dance' && (
        <div className="et-prompt">
          {r.place && <PlaceScene place={r.place} />}
          {r.show && step.look === 'bag' && (
            <div className="et-bag">
              <span className={`et-bag__thing ${reveal ? 'et-bag__thing--out' : ''}`}>{r.show}</span>
              <span className="et-bag__bag">👜</span>
            </div>
          )}
          {r.show && step.look !== 'bag' && <div className="et-show">{r.show}</div>}
          {step.look === 'spy' && <div className="et-show et-show--spy">🔍</div>}
        </div>
      )}
      {phase === 'ask' && (
        <div className={`et-grid ${r.choices.length > 3 ? 'et-grid--4' : ''}`}>
          {r.choices.map((c) => (
            <PicButton
              key={c.pic}
              pic={c.pic}
              label={c.say && c.say.split(' ').length === 1 ? c.say : undefined}
              onTap={() => void tap(c)}
              state={wrong === c.pic ? 'wrong' : right === c.pic ? 'right' : right ? 'dim' : undefined}
            />
          ))}
        </div>
      )}
      {phase === 'say' && (
        <SayIt
          key={i}
          line={r.answer}
          pic={right ?? undefined}
          onDone={() => (i + 1 < step.rounds.length ? void start(i + 1) : onDone())}
        />
      )}
    </div>
  )
}

// ---------------- Yes / No Run ----------------

function YesNo({ step, onDone }: { step: Extract<Step, { kind: 'yesno' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [ran, setRan] = useState<'yes' | 'no' | null>(null)
  const [saying, setSaying] = useState(false)
  const busy = useRef(true)
  const r = step.rounds[i]

  const start = async (n: number) => {
    setI(n)
    setRan(null)
    setSaying(false)
    busy.current = true
    await room.kiliSay([step.rounds[n].say, KILI.yesOrNo])
    busy.current = false
  }
  useIntro(step.intro, () => void start(0))

  const run = async (side: 'yes' | 'no') => {
    if (busy.current || !r) return
    busy.current = true
    setRan(side)
    if ((side === 'yes') !== r.yes) {
      sfx.boing()
      await room.kiliSay(KILI.thinkAgain)
      if (!alive.current) return
      setRan(null)
      busy.current = false
      return
    }
    sfx.chime()
    await wait(700)
    if (alive.current) setSaying(true)
  }

  if (!r) return <div className="et-stage" />
  return (
    <div className="et-stage et-yesno">
      {!saying ? (
        <>
          <div className="et-yesno__q">
            <span className="et-show">{r.pic}</span>
            <p>{r.say}</p>
          </div>
          <div className="et-yesno__walls">
            <button className={`et-wall et-wall--yes ${ran === 'yes' ? 'et-wall--ran' : ''}`} onClick={() => void run('yes')}>
              ✅<span>Yes</span>
            </button>
            <button className={`et-wall et-wall--no ${ran === 'no' ? 'et-wall--ran' : ''}`} onClick={() => void run('no')}>
              ❌<span>No</span>
            </button>
          </div>
        </>
      ) : (
        <SayIt key={i} line={r.answer} pic={r.pic} onDone={() => (i + 1 < step.rounds.length ? void start(i + 1) : onDone())} />
      )}
    </div>
  )
}

// ---------------- Talk: role-play dialogues (Hot Potato, shop, phone, interview, story…) ----------------

const DECOR: Record<string, string> = { ball: '⚽', phone: '📞', shop: '🏪', car: '🚗', mic: '🎤', story: '📖', poster: '🖼️' }

export function Talk({ step, onDone, turns: given }: { step?: Extract<Step, { kind: 'talk' }>; turns?: Turn[] } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const turns = given ?? step!.turns
  const look = step?.look
  const [i, setI] = useState(-1)
  const [passing, setPassing] = useState(false)
  const [picked, setPicked] = useState<Choice | null>(null)
  const [poster, setPoster] = useState<string[]>([])
  const [scenePic, setScenePic] = useState<string | null>(null)

  const run = async (n: number) => {
    if (!alive.current) return
    if (n >= turns.length) return onDone()
    setPicked(null)
    setI(n)
    const t = turns[n]
    if ('kili' in t) {
      if (t.pic) setScenePic(t.pic)
      if (look === 'ball' && t.kili.endsWith('?')) {
        setPassing(true)
        for (let k = 0; k < 7; k++) {
          sfx.note([4, 2, 4, 2, 5, 4, 2][k])
          await wait(260)
        }
        if (!alive.current) return
        setPassing(false)
        sfx.pop()
      }
      await room.kiliSay(t.kili, { mood: t.mood, as: t.as })
      return void run(n + 1)
    }
  }
  useEffect(() => {
    void (async () => {
      if (look === 'phone') {
        sfx.bell(2)
        await wait(600)
      }
      if (step) await room.kiliSay(step.intro)
      void run(0)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const t = turns[i]
  return (
    <div className={`et-stage et-talk et-talk--${look ?? 'plain'}`}>
      {look && <div className="et-decor">{DECOR[look]}</div>}
      {passing && <div className="et-ball">⚽</div>}
      {look === 'poster' && poster.length > 0 && (
        <div className="et-poster">
          <span>👧</span>
          {poster.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      )}
      {t && 'kili' in t && scenePic && <div className="et-show et-show--scene">{scenePic}</div>}
      {t && 'me' in t && (
        <SayIt
          key={i}
          line={t.me}
          pic={t.pic}
          onDone={() => {
            if (look === 'poster' && t.pic) setPoster((x) => [...x, t.pic!])
            void run(i + 1)
          }}
        />
      )}
      {t && 'pick' in t && !picked && (
        <div className="et-picks">
          {t.pick.map((c) => (
            <button
              key={c.say}
              className="et-pickcard"
              onClick={() => {
                sfx.pop()
                setPicked(c)
              }}
            >
              <span className="et-pickcard__pic">{c.pic}</span>
              <span className="et-pickcard__text">{c.say}</span>
            </button>
          ))}
        </div>
      )}
      {t && 'pick' in t && picked && (
        <SayIt
          key={`p${i}`}
          line={picked.say}
          pic={picked.pic}
          onDone={() => {
            if (look === 'poster') setPoster((x) => [...x, picked.pic])
            void run(i + 1)
          }}
        />
      )}
    </div>
  )
}

// ---------------- Order: cooking steps, my day, story retelling ----------------

function Order({ step, onDone }: { step: Extract<Step, { kind: 'order' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const cards = useMemo(() => shuffle(step.steps), [step])
  const [placed, setPlaced] = useState(0)
  const [saying, setSaying] = useState(false)
  const [wrong, setWrong] = useState<string | null>(null)
  const busy = useRef(true)
  useIntro(step.intro, () => (busy.current = false))

  const tap = async (s: { pic: string; say: string }) => {
    if (busy.current || saying) return
    if (s.pic !== step.steps[placed].pic) {
      sfx.boing()
      setWrong(s.pic)
      window.setTimeout(() => setWrong(null), 500)
      busy.current = true
      await room.kiliSay(placed === 0 ? KILI.whatFirst : KILI.whatNext)
      busy.current = false
      return
    }
    sfx.chime()
    setPlaced((n) => n + 1)
    setSaying(true)
  }

  const current = step.steps[placed - 1]
  return (
    <div className="et-stage et-order">
      <div className="et-slots">
        {step.steps.map((s, n) => (
          <div key={s.pic} className={`et-slot ${n < placed ? 'et-slot--full' : ''}`}>
            <span className="et-slot__label">{step.labels?.[n] ?? n + 1}</span>
            <span className="et-slot__pic">{n < placed ? s.pic : ''}</span>
          </div>
        ))}
      </div>
      {saying && current ? (
        <SayIt
          key={placed}
          line={current.say}
          pic={current.pic}
          onDone={() => {
            setSaying(false)
            if (placed >= step.steps.length) onDone()
            else if (alive.current) void room.kiliSay(KILI.whatNext)
          }}
        />
      ) : (
        <div className="et-grid et-grid--4">
          {cards.map((s) => {
            const used = step.steps.findIndex((x) => x.pic === s.pic) < placed
            return used ? (
              <span key={s.pic} className="et-pic et-pic--m et-pic--gone" />
            ) : (
              <PicButton key={s.pic} pic={s.pic} onTap={() => void tap(s)} state={wrong === s.pic ? 'wrong' : undefined} />
            )
          })}
        </div>
      )}
    </div>
  )
}

// ---------------- Story Cubes ----------------

function Roll({ step, onDone }: { step: Extract<Step, { kind: 'roll' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [face, setFace] = useState<number | null>(null)
  const [rolling, setRolling] = useState(false)
  const [saying, setSaying] = useState(false)
  const [count, setCount] = useState(0)
  const left = useRef(shuffle(step.faces.map((_, n) => n)))
  const ready = useRef(false)
  useIntro(step.intro, () => (ready.current = true))

  const roll = async () => {
    if (!ready.current || rolling || saying) return
    setRolling(true)
    for (let k = 0; k < 9; k++) {
      setFace(Math.floor(Math.random() * step.faces.length))
      sfx.click()
      await wait(90 + k * 15)
    }
    if (!alive.current) return
    const n = left.current.pop() ?? pick(step.faces.map((_, j) => j))
    setFace(n)
    setRolling(false)
    sfx.chime()
    setSaying(true)
  }

  return (
    <div className="et-stage et-roll">
      <button className={`et-cube ${rolling ? 'et-cube--rolling' : ''} ${!saying && !rolling ? 'et-pulse' : ''}`} onClick={() => void roll()}>
        {face === null ? '🎲' : step.faces[face].pic}
      </button>
      {saying && face !== null && (
        <SayIt
          key={count}
          line={step.faces[face].say}
          pic={step.faces[face].pic}
          onDone={async () => {
            setSaying(false)
            const c = count + 1
            setCount(c)
            if (c >= 4) return onDone()
            await room.kiliSay(KILI.rollIt)
          }}
        />
      )}
    </div>
  )
}
