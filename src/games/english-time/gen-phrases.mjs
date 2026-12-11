#!/usr/bin/env node
/**
 * Copies every fixed line Kili says (days.ts + talk.ts, including her recasts of
 * picture answers) into lessons.phrases.json so `npm run voices` records them
 * (say('…') finds a clip by its text). Her echoes of the child's own words are
 * made up live, so those use the device voice.
 * Run after editing days.ts or talk.ts:  node src/games/english-time/gen-phrases.mjs
 */
import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const here = (f) => fileURLToPath(new URL(f, import.meta.url))
const out = await build({
  stdin: { contents: "export * from './days'; export * as talk from './talk'", resolveDir: here('.'), loader: 'ts' },
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'neutral',
})
const mod = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
const { talk } = mod

const lines = []
const add = (s) => {
  if (!s) return
  s = s.trim()
  if (s && /[a-z]/i.test(s) && !lines.includes(s)) lines.push(s)
}
const vals = (o) => Object.values(o).forEach((v) => (typeof v === 'string' ? add(v) : undefined))
const FIRST = /\b(I|I'm|my|me|we|our)\b/
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// Everyday lines first: if credits run out, these are the ones that matter most.
// (Kili's conversation lines come first: they're heard on every turn.)
;['listening', 'tellOrTap', 'whichOne', 'okayLater', 'tapIt', 'yourTurn', 'thinkAgain', 'yesOrNo'].forEach((k) => add(mod.KILI[k]))
mod.PRAISE_SHORT.forEach(add)
;[...talk.REACT_NO, ...talk.REACT_SAD, talk.LONG, talk.GOOD_QUESTION].forEach(add)
talk.CANNED.forEach((c) => add(c.kili))
talk.FACTS.forEach((f) => add(f.kili))
vals(mod.KILI)
mod.PRAISE.forEach(add)
mod.SONG_KILI.forEach((s) => add(s.line))
vals(mod.GREET)
for (const h of [8, 13, 19]) mod.GREET_TURNS(h).forEach((t) => add(t.kili))
add('Good question!')
mod.WEEKS.forEach((w) => (add(w.title), add(w.goal)))
mod.DAYS.forEach((d) => add(d.title))

for (const d of mod.DAYS) {
  d.words.forEach((w) => (add(`Yes! ${cap(w.word)}!`), add(`${cap(w.word)}!`), add(`This is… ${w.word}!`), add(`Ooh! We call this… ${w.word}!`)))
  for (const s of [d.warm, ...d.main]) {
    add(s.intro)
    if (s.kind === 'actions') {
      if (s.simon) {
        s.items.forEach((i) => (add(mod.simonLine(i.call)), add(mod.plainLine(i.call)), add(i.me)))
        add(mod.simonHelp(s.items))
      } else s.items.forEach((i) => (add(i.call), add(talk.recast(i.me))))
    }
    if (s.kind === 'choose') s.rounds.forEach((r) => (add(r.ask), add(`Yes! ${talk.recast(r.answer)}`)))
    if (s.kind === 'yesno') s.rounds.forEach((r) => (add(r.say), add(r.answer)))
    if (s.kind === 'order' || s.kind === 'roll') (s.steps ?? s.faces).forEach((x) => add(talk.recast(x.say)))
    if (s.kind === 'talk')
      for (const t of s.turns) {
        add(t.kili)
        add(t.cue)
        if (t.me && FIRST.test(t.me) && !talk.isQuestion(t.me)) add(talk.recast(t.me))
        if (t.me && talk.isQuestion(t.me)) add(talk.kiliAnswers(t.me))
        t.pick?.forEach((c) => add(talk.recast(c.say)))
      }
  }
  d.show.forEach((x) => add(x.ask))
}
for (const h of [8]) mod.GREET_TURNS(h).forEach((t) => t.me && FIRST.test(t.me) && add(talk.recast(t.me)))

const json = { $comment: 'Generated from days.ts and talk.ts by gen-phrases.mjs. English on purpose (it is English time), so no Tamil.' }
for (const l of lines) json[`l_${createHash('sha1').update(l).digest('hex').slice(0, 8)}`] = { en: l, ta: '' }
writeFileSync(here('lessons.phrases.json'), JSON.stringify(json, null, 1) + '\n')
console.log(`${lines.length} lines, ${lines.reduce((n, l) => n + l.length, 0)} characters`)
