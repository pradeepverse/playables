import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../lib/sound'
import { pick, shuffle } from '../../lib/random'
import { KILI, PRAISE, PRAISE_SHORT, plainLine, simonHelp, simonLine, type Place, type Step, type Turn } from './days'
import { PicButton, useAlive, useListen, useRoom, wait, type Heard } from './room'
import { WORDS, echo, isQuestion, kiliAnswers, optsFor, recast, replyTo, said, type Opt, NO, YES } from './talk'

type Done = { onDone: () => void }

const nWords = (t?: string) => (t ? t.trim().split(/\s+/).length : 0)
/** She said a real sentence: Kili says her own words back. Otherwise Kili gives the full sentence. */
const backOrRecast = (h: Heard, line: string) => (h.text && nWords(h.text) >= 3 && !isQuestion(h.text) ? echo(h.text) : `Yes! ${recast(line)}`)
/** Didn't catch it twice in a row: stop asking, let her tap (the mic still works). */
const MISSES = 2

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

/** Kili introduces a step, then `go`. */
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

// ---------------- actions: Head-shoulders, Mirror Me, Animal walk (a moving game: tap) ----------------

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
    await room.kiliSay(recast(want.me))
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

// ---------------- Simon Says, then she is Simon and gives Kili orders out loud ----------------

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
      setSwap(true)
      void L.ask(KILI.simonSwap, opts)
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

  // Her turn as Simon: she gives the orders, Kili listens and obeys (only after "Simon says").
  const opts = useMemo(() => optsFor(step.items.map((it) => ({ pic: it.pic, say: it.call }))), [step])
  const orders = useRef(0)
  const misses = useRef(0)
  const L = useListen(async (h) => {
    if (h.quiet) return 'wait'
    const it = step.items.find((x) => x.pic === h.opt?.pic)
    const simon = !!h.tapped || said(h.text, ['simon', 'simon says', 'saimon', 'cyman'])
    if (h.text && !it) {
      await room.kiliSay(simonHelp(step.items))
      return ++misses.current >= MISSES ? 'wait' : 'again'
    }
    misses.current = 0
    const doIt = it ?? pick(step.items)
    if (!simon && h.text) {
      sfx.giggle()
      await room.kiliSay(KILI.simonNoSimon)
    } else {
      sfx.chime()
      setDoing(doIt.pic)
      room.hop()
      await room.kiliSay(doIt.me)
      if (!alive.current) return 'next'
      setDoing(null)
    }
    orders.current++
    if (orders.current >= 3) {
      room.hop()
      await room.kiliSay(KILI.simonDid)
      onDone()
      return 'next'
    }
    void L.ask(KILI.simonMore, opts)
    return 'next'
  })

  if (swap)
    return (
      <div className="et-stage">
        <div className="et-doing et-doing--kili">{doing ?? '👑'}</div>
        <div className="et-grid">
          {opts.map((o) => (
            <PicButton key={o.pic} pic={o.pic} onTap={() => L.tap(o)} hint={L.hint} />
          ))}
        </div>
        {L.mic}
      </div>
    )

  return (
    <div className="et-stage">
      {doing && <div className="et-doing">{doing}</div>}
      <div className="et-grid">
        {step.items.map((it) => (
          <PicButton key={it.pic} pic={it.pic} size="l" onTap={() => void tap(it.pic)} />
        ))}
        <PicButton pic="✋" size="l" onTap={() => void tap('still')} />
      </div>
    </div>
  )
}

// ---------------- choose: faces, Magic Bag, I Spy, Odd One Out, Guess Who… say it or tap it ----------------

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
  const [phase, setPhase] = useState<'dance' | 'ask'>('ask')
  const [wrong, setWrong] = useState<string | null>(null)
  const [right, setRight] = useState<string | null>(null)
  const iRef = useRef(-1)
  const r = step.rounds[i]
  const optsOf = (n: number) => optsFor(step.rounds[n].choices.map((c) => ({ pic: c.pic, say: c.say })))

  const start = async (n: number) => {
    setI(n)
    iRef.current = n
    setRight(null)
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
    void L.ask(step.rounds[n].ask, optsOf(n))
  }
  useIntro(step.intro, () => void start(0))

  const misses = useRef(0)
  const L = useListen(async (h) => {
    const round = step.rounds[iRef.current]
    if (h.quiet) return 'wait'
    const c = round.choices.find((x) => x.pic === h.opt?.pic)
    if (!c || !c.right) misses.current++
    if (!c) {
      if (h.text) {
        await room.kiliSay(misses.current >= MISSES ? KILI.tellOrTap : KILI.whichOne)
        return misses.current >= MISSES ? 'wait' : 'again'
      }
      await room.kiliSay(KILI.tapIt)
      return 'wait'
    }
    if (!c.right) {
      sfx.boing()
      setWrong(c.pic)
      window.setTimeout(() => setWrong(null), 600)
      await room.kiliSay(KILI.thinkAgain)
      return misses.current >= MISSES + 1 ? 'wait' : 'again'
    }
    misses.current = 0
    sfx.chime()
    setRight(c.pic)
    room.hop()
    await room.kiliSay(backOrRecast(h, round.answer))
    if (!alive.current) return 'next'
    await wait(300)
    if (iRef.current + 1 < step.rounds.length) void start(iRef.current + 1)
    else onDone()
    return 'next'
  })

  if (!r) return <div className="et-stage" />
  const reveal = right !== null
  const opts = optsOf(i)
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
        <>
          <div className={`et-grid ${r.choices.length > 3 ? 'et-grid--4' : ''}`}>
            {opts.map((o) => (
              <PicButton
                key={o.pic}
                pic={o.pic}
                onTap={() => !right && L.tap(o)}
                hint={L.hint}
                state={wrong === o.pic ? 'wrong' : right === o.pic ? 'right' : right ? 'dim' : undefined}
              />
            ))}
          </div>
          {L.mic}
        </>
      )}
    </div>
  )
}

// ---------------- Yes / No Run: say yes or no (or run to a wall) ----------------

const YES_OPT: Opt = { pic: '✅', keys: YES }
const NO_OPT: Opt = { pic: '❌', keys: NO, neg: true }

function YesNo({ step, onDone }: { step: Extract<Step, { kind: 'yesno' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [i, setI] = useState(-1)
  const [ran, setRan] = useState<'yes' | 'no' | null>(null)
  const iRef = useRef(-1)
  const r = step.rounds[i]

  const start = (n: number) => {
    setI(n)
    iRef.current = n
    setRan(null)
    void L.ask([step.rounds[n].say, KILI.yesOrNo], [NO_OPT, YES_OPT])
  }
  useIntro(step.intro, () => start(0))

  const misses = useRef(0)
  const L = useListen(async (h) => {
    const round = step.rounds[iRef.current]
    if (h.quiet) return 'wait'
    if (!h.opt) {
      if (h.text) {
        misses.current++
        await room.kiliSay(misses.current >= MISSES ? KILI.tellOrTap : KILI.yesOrNo)
        return misses.current >= MISSES ? 'wait' : 'again'
      }
      await room.kiliSay(KILI.tapIt)
      return 'wait'
    }
    const side = h.opt.neg ? 'no' : 'yes'
    setRan(side)
    if ((side === 'yes') !== round.yes) {
      sfx.boing()
      await room.kiliSay(KILI.thinkAgain)
      if (alive.current) setRan(null)
      return ++misses.current >= MISSES + 1 ? 'wait' : 'again'
    }
    misses.current = 0
    sfx.chime()
    room.hop()
    const own = h.text && nWords(h.text) >= 3 && !isQuestion(h.text)
    await room.kiliSay(own ? echo(h.text!) : round.answer)
    if (!alive.current) return 'next'
    if (iRef.current + 1 < step.rounds.length) start(iRef.current + 1)
    else onDone()
    return 'next'
  })

  if (!r) return <div className="et-stage" />
  return (
    <div className="et-stage et-yesno">
      <div className="et-yesno__q">
        <span className="et-show">{r.pic}</span>
      </div>
      <div className="et-yesno__walls">
        <button className={`et-wall et-wall--yes ${ran === 'yes' ? 'et-wall--ran' : ''} ${L.hint && !ran ? 'et-pulse' : ''}`} onClick={() => L.tap(YES_OPT)}>
          ✅
        </button>
        <button className={`et-wall et-wall--no ${ran === 'no' ? 'et-wall--ran' : ''} ${L.hint && !ran ? 'et-pulse' : ''}`} onClick={() => L.tap(NO_OPT)}>
          ❌
        </button>
      </div>
      {L.mic}
    </div>
  )
}

// ---------------- Talk: a real chat. Kili asks, she answers in her own words, Kili answers HER. ----------------

const DECOR: Record<string, string> = { ball: '⚽', phone: '📞', shop: '🏪', car: '🚗', mic: '🎤', story: '📖', poster: '🖼️' }
const FIRST_PERSON = /\b(I|I'm|my|me|we|our)\b/

export function Talk({ step, onDone, turns: given }: { step?: Extract<Step, { kind: 'talk' }>; turns?: Turn[] } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const turns = given ?? step!.turns
  const look = step?.look
  const [i, setI] = useState(-1)
  const [passing, setPassing] = useState(false)
  const [lit, setLit] = useState<string | null>(null)
  const [poster, setPoster] = useState<string[]>([])
  const [scenePic, setScenePic] = useState<string | null>(null)
  const iRef = useRef(-1)
  const role = useRef<{ as?: string }>({})
  const ctx = useRef({ asked: false, scripted: false, model: '' })

  const optsOf = (t: Turn): Opt[] => {
    if ('pick' in t) return optsFor(t.pick)
    if ('me' in t)
      return [{ pic: t.pic ?? '👍', keys: WORDS[t.pic ?? ''] ?? [], recast: FIRST_PERSON.test(t.me) && !isQuestion(t.me) ? recast(t.me) : undefined }]
    return []
  }

  const run = async (n: number) => {
    if (!alive.current) return
    if (n >= turns.length) return onDone()
    setLit(null)
    setI(n)
    iRef.current = n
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
      role.current = { as: t.as }
      await room.kiliSay(t.kili, { mood: t.mood, as: t.as })
      return void run(n + 1)
    }
    // Her turn.
    const prev = turns[n - 1]
    const next = turns[n + 1]
    ctx.current = {
      asked: !!prev && 'kili' in prev && /\?\s*$/.test(prev.kili),
      // Kili's next line is her scripted answer (a statement), not another question or a prompt.
      scripted: !!next && 'kili' in next && !/\?\s*$/.test(next.kili) && !/\bask\b|question/i.test(next.kili),
      model: 'me' in t ? t.me : '',
    }
    const cue = t.cue ?? (prev && 'kili' in prev ? undefined : KILI.yourTurn)
    void L.ask(cue, optsOf(t), role.current)
  }

  const L = useListen(async (h) => {
    const t = turns[iRef.current]
    const c = ctx.current
    if (h.opt) {
      setLit(h.opt.pic)
      if (h.text) sfx.chime()
    }
    let line: string | null
    if (h.quiet) line = c.scripted ? null : KILI.okayLater
    else if (h.tapped && isQuestion(c.model)) line = c.scripted ? null : kiliAnswers(c.model)
    else if (h.tapped && !h.tapped.recast) line = c.scripted ? null : pick(PRAISE_SHORT)
    else line = replyTo({ text: h.text, tapped: h.tapped, matched: h.opt }, c)
    // Heard her voice but couldn't make out the words: a warm reply, never a guess.
    if (!line && !h.text && !h.tapped && !h.quiet && !c.scripted) line = pick(PRAISE)
    if (line) {
      room.hop()
      await room.kiliSay(line, role.current)
    }
    if (!alive.current) return 'next'
    if (look === 'poster') {
      const pic = h.opt?.pic ?? ('pic' in t ? t.pic : undefined)
      if (pic) setPoster((x) => (x.includes(pic) ? x : [...x, pic]))
    }
    void run(iRef.current + 1)
    return 'next'
  })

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
  const mine = t && !('kili' in t)
  const opts = mine ? optsOf(t) : []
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
      {mine && (
        <>
          <div className="et-grid">
            {opts.map((o) => (
              <PicButton
                key={o.pic}
                pic={o.pic}
                onTap={() => !lit && L.tap(o)}
                hint={L.hint}
                state={lit === o.pic ? 'right' : lit ? 'dim' : undefined}
              />
            ))}
          </div>
          {L.mic}
        </>
      )}
    </div>
  )
}

// ---------------- Order: cooking steps, my day, the story. Tell Kili what comes next. ----------------

function Order({ step, onDone }: { step: Extract<Step, { kind: 'order' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const cards = useMemo(() => shuffle(step.steps), [step])
  const opts = useMemo(() => optsFor(step.steps), [step])
  const [placed, setPlaced] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const placedRef = useRef(0)
  useIntro(step.intro, () => void L.ask(/first\?/i.test(step.intro) ? undefined : KILI.whatFirst, opts))

  const misses = useRef(0)
  const L = useListen(async (h) => {
    const n = placedRef.current
    if (h.quiet) return 'wait'
    const at = step.steps.findIndex((s) => s.pic === h.opt?.pic)
    if (at !== n) misses.current++
    if (at < 0) {
      if (h.text) {
        await room.kiliSay(misses.current >= MISSES ? KILI.tellOrTap : KILI.whichOne)
        return misses.current >= MISSES ? 'wait' : 'again'
      }
      await room.kiliSay(KILI.tapIt)
      return 'wait'
    }
    if (at < n) return misses.current >= MISSES ? 'wait' : 'again'
    if (at > n) {
      sfx.boing()
      setWrong(h.opt!.pic)
      window.setTimeout(() => setWrong(null), 600)
      await room.kiliSay(n === 0 ? KILI.whatFirst : KILI.comesLater)
      return misses.current >= MISSES + 1 ? 'wait' : 'again'
    }
    misses.current = 0
    sfx.chime()
    placedRef.current = n + 1
    setPlaced(n + 1)
    room.hop()
    const own = h.text && nWords(h.text) >= 3 && !isQuestion(h.text)
    await room.kiliSay(own ? echo(h.text!) : recast(step.steps[n].say))
    if (!alive.current) return 'next'
    if (n + 1 >= step.steps.length) {
      onDone()
      return 'next'
    }
    void L.ask(KILI.whatNext, opts.filter((_, k) => k > n))
    return 'next'
  })

  return (
    <div className="et-stage et-order">
      <div className="et-slots">
        {step.steps.map((s, n) => (
          <div key={s.pic} className={`et-slot ${n < placed ? 'et-slot--full' : ''}`}>
            <span className="et-slot__label">{n + 1}</span>
            <span className="et-slot__pic">{n < placed ? s.pic : ''}</span>
          </div>
        ))}
      </div>
      <div className="et-grid et-grid--4">
        {cards.map((s) => {
          const used = step.steps.findIndex((x) => x.pic === s.pic) < placed
          const o = opts.find((x) => x.pic === s.pic)!
          return used ? (
            <span key={s.pic} className="et-pic et-pic--m et-pic--gone" />
          ) : (
            <PicButton key={s.pic} pic={s.pic} onTap={() => L.tap(o)} hint={L.hint} state={wrong === s.pic ? 'wrong' : undefined} />
          )
        })}
      </div>
      {L.mic}
    </div>
  )
}

// ---------------- Story Cubes: roll, then tell Kili about it ----------------

function Roll({ step, onDone }: { step: Extract<Step, { kind: 'roll' }> } & Done) {
  const room = useRoom()
  const alive = useAlive()
  const [face, setFace] = useState<number | null>(null)
  const [rolling, setRolling] = useState(false)
  const [talking, setTalking] = useState(false)
  const count = useRef(0)
  const faceRef = useRef(0)
  const left = useRef(shuffle(step.faces.map((_, n) => n)))
  const ready = useRef(false)
  useIntro(step.intro, () => (ready.current = true))

  const roll = async () => {
    if (!ready.current || rolling || talking) return
    setRolling(true)
    for (let k = 0; k < 9; k++) {
      setFace(Math.floor(Math.random() * step.faces.length))
      sfx.click()
      await wait(90 + k * 15)
    }
    if (!alive.current) return
    const n = left.current.pop() ?? pick(step.faces.map((_, j) => j))
    setFace(n)
    faceRef.current = n
    setRolling(false)
    sfx.chime()
    setTalking(true)
    void L.ask(KILI.whatDidYouDo, optsFor([step.faces[n]]))
  }

  const L = useListen(async (h) => {
    const f = step.faces[faceRef.current]
    let line: string
    if (h.quiet || h.tapped) line = recast(f.say)
    else if (!h.text) line = pick(PRAISE)
    else if (isQuestion(h.text)) line = kiliAnswers(h.text)
    else line = h.opt && nWords(h.text) <= 2 ? `${h.text.trim()}! ${recast(f.say)}` : echo(h.text)
    room.hop()
    await room.kiliSay(line)
    if (!alive.current) return 'next'
    setTalking(false)
    count.current++
    if (count.current >= 4) onDone()
    else void room.kiliSay(KILI.rollIt)
    return 'next'
  })

  const f = face !== null ? step.faces[face] : null
  return (
    <div className="et-stage et-roll">
      <button
        className={`et-cube ${rolling ? 'et-cube--rolling' : ''} ${!talking && !rolling ? 'et-pulse' : ''}`}
        onClick={() => (talking && f ? L.tap(optsFor([f])[0]) : void roll())}
      >
        {f ? f.pic : '🎲'}
      </button>
      {talking && L.mic}
    </div>
  )
}
