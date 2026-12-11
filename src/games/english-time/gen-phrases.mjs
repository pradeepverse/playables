#!/usr/bin/env node
/**
 * Copies every English line in days.ts into lessons.phrases.json so that
 * `npm run voices` records them (say('…') finds a clip by its text).
 * Run after editing days.ts:  node src/games/english-time/gen-phrases.mjs
 */
import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const here = (f) => fileURLToPath(new URL(f, import.meta.url))
const out = await build({ entryPoints: [here('days.ts')], bundle: true, format: 'esm', write: false, platform: 'neutral' })
const mod = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const SKIP = new Set(['kind', 'look', 'place', 'pic', 'show', 'as', 'mood', 'act', 'icon', 'title'])
const lines = []
const add = (s) => {
  s = s.trim()
  if (s && /[a-z]/i.test(s) && !lines.includes(s)) lines.push(s)
}
const walk = (v, key) => {
  if (typeof v === 'string') return SKIP.has(key) ? undefined : add(v)
  if (Array.isArray(v)) return v.forEach((x) => walk(x, key))
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k)
}

// Everyday lines first: if credits run out, these are the ones that matter most.
walk(mod.SONG_KILI)
walk(mod.SONG_ME)
walk(mod.GREET)
for (const h of [8, 13, 19]) walk(mod.GREET_TURNS(h))
walk(mod.PRAISE)
walk(mod.PRAISE_SHORT)
walk(mod.KILI)
mod.WEEKS.forEach((w) => (add(w.title), add(w.goal)))
mod.DAYS.forEach((d) => add(d.title))
for (const d of mod.DAYS) {
  walk(d)
  for (const s of [d.warm, ...d.main])
    if (s.kind === 'actions' && s.simon) s.items.forEach((i) => (add(mod.simonLine(i.call)), add(mod.plainLine(i.call))))
}

const json = { $comment: 'Generated from days.ts by gen-phrases.mjs. English on purpose (it is English time), so no Tamil.' }
for (const l of lines) json[`l_${createHash('sha1').update(l).digest('hex').slice(0, 8)}`] = { en: l, ta: '' }
writeFileSync(here('lessons.phrases.json'), JSON.stringify(json, null, 1) + '\n')
console.log(`${lines.length} lines, ${lines.reduce((n, l) => n + l.length, 0)} characters`)
