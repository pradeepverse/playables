#!/usr/bin/env node
/**
 * Generates narrator clips for every line in every phrases file, using
 * ElevenLabs, and writes src/voice/manifest.json so `say()` plays them.
 *
 *   npm run voices              generate missing clips (asks nothing, skips existing)
 *   npm run voices -- --dry     show what would be generated and the credit cost
 *   npm run voices -- --lang ta only one language
 *   npm run voices -- --prune   also delete clips no phrase uses any more
 *
 * Needs ELEVENLABS_API_KEY in .env.local (git-ignored). Narrator voices come
 * from src/voice/voice.config.json. Clip names hash the text + voice settings,
 * so editing a line or changing the voice makes a new clip, and nothing
 * already made is ever paid for twice.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(ROOT, 'src')
const OUT = join(ROOT, 'public', 'voice')
const CONFIG = join(SRC, 'voice', 'voice.config.json')
const MANIFEST = join(SRC, 'voice', 'manifest.json')
// Word timings for phrases marked "timed": true (karaoke reading, tap-a-word): clip path -> [[word, start, end], …]
const TIMINGS = join(SRC, 'voice', 'timings.json')
const LANGS = ['en', 'ta']

const args = process.argv.slice(2)
const dry = args.includes('--dry')
const prune = args.includes('--prune')
const onlyLang = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null

// ---------- inputs ----------

function readEnvKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim()
  for (const f of ['.env.local', '.env']) {
    const p = join(ROOT, f)
    if (!existsSync(p)) continue
    const m = /^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m.exec(readFileSync(p, 'utf8'))
    if (m) return m[1].trim()
  }
  return ''
}

function findPhraseFiles(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) findPhraseFiles(p, out)
    else if (e.name === 'phrases.json' || e.name.endsWith('.phrases.json')) out.push(p)
  }
  return out
}

const config = JSON.parse(readFileSync(CONFIG, 'utf8'))
const files = findPhraseFiles(SRC)

/** lang -> Set of texts */
const wanted = Object.fromEntries(LANGS.map((l) => [l, new Set()]))
/** "lang|text" of phrases that also need word timings */
const timed = new Set()
const problems = []
for (const f of files) {
  let data
  try {
    data = JSON.parse(readFileSync(f, 'utf8'))
  } catch (e) {
    problems.push(`${relative(ROOT, f)}: not valid JSON (${e.message})`)
    continue
  }
  for (const [key, phrase] of Object.entries(data)) {
    if (key.startsWith('$')) continue
    if (!phrase || typeof phrase !== 'object' || typeof phrase.en !== 'string') {
      problems.push(`${relative(ROOT, f)} → "${key}": needs at least { "en": "…" }`)
      continue
    }
    for (const l of LANGS) if (typeof phrase[l] === 'string' && phrase[l].trim()) wanted[l].add(phrase[l].trim())
    if (phrase.timed) for (const l of LANGS) if (typeof phrase[l] === 'string' && phrase[l].trim()) timed.add(`${l}|${phrase[l].trim()}`)
    // "ta": "" means "English on purpose" (e.g. the English word a game teaches).
    if (phrase.ta === undefined) problems.push(`${relative(ROOT, f)} → "${key}": no Tamil yet (Tamil mode will use English)`)
  }
}

// ---------- plan ----------

const clipId = (l, text) => {
  const c = config[l]
  const h = createHash('sha1')
    .update(JSON.stringify([c.voiceId, c.modelId, c.settings, config.outputFormat, text]))
    .digest('hex')
    .slice(0, 16)
  return `voice/${l}/${h}.mp3`
}

const manifest = {}
const todo = []
const langsToRun = LANGS.filter((l) => !onlyLang || l === onlyLang)
for (const l of LANGS) {
  const c = config[l]
  if (!c?.voiceId) {
    if (wanted[l].size) problems.unshift(`No narrator voice for "${l}" in src/voice/voice.config.json yet, so its ${wanted[l].size} lines will use the device voice.`)
    continue
  }
  for (const text of wanted[l]) {
    const rel = clipId(l, text)
    if (existsSync(join(ROOT, 'public', rel))) manifest[`${l}|${text}`] = rel
    else if (langsToRun.includes(l)) todo.push({ l, text, rel })
  }
}

const chars = todo.reduce((n, t) => n + t.text.length, 0)
console.log(`Phrase files: ${files.length} · lines: ${LANGS.map((l) => `${l} ${wanted[l].size}`).join(', ')}`)
console.log(`Already recorded: ${Object.keys(manifest).length} · to generate: ${todo.length} (${chars} characters ≈ ${chars} credits on multilingual v2, about half on flash/turbo)`)
for (const p of problems) console.log(`  ! ${p}`)

// ---------- generate ----------

// Several keys may be given, comma-separated: when one runs out of credits we move to the next.
const keys = readEnvKey()
  .split(',')
  .map((k) => k.trim())
  .filter(Boolean)
let keyIdx = 0
let key = keys[0] ?? ''
if (todo.length && !dry) {
  if (!key) {
    console.error('\nMissing ELEVENLABS_API_KEY. Add a line like this to .env.local (it is git-ignored):\n  ELEVENLABS_API_KEY=sk_...   (or several, comma-separated)')
    process.exit(1)
  }
  let total = 0
  for (const [i, k] of keys.entries()) {
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': k } })
      if (res.ok) {
        const s = await res.json()
        const left = s.character_limit - s.character_count
        total += left
        console.log(`ElevenLabs key ${i + 1}: ${left} of ${s.character_limit} credits left this month`)
      }
    } catch {
      /* only informational */
    }
  }
  if (total && total < chars) console.log('  ! Not enough credits for everything. Generating until they run out; rerun next month for the rest.')
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const timings = existsSync(TIMINGS) ? JSON.parse(readFileSync(TIMINGS, 'utf8')) : {}

/** Groups ElevenLabs' per-character alignment into words: [[word, startSec, endSec], …]. */
function wordsFrom(al) {
  const out = []
  let cur = null
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (cur) out.push(cur)
      cur = null
      return
    }
    if (!cur) cur = ['', al.character_start_times_seconds[i], 0]
    cur[0] += ch
    cur[2] = al.character_end_times_seconds[i]
  })
  if (cur) out.push(cur)
  return out.map(([w, a, b]) => [w, Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000])
}

async function generate({ l, text, rel }) {
  const c = config[l]
  const withTimes = timed.has(`${l}|${text}`)
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${c.voiceId}${withTimes ? '/with-timestamps' : ''}?output_format=${config.outputFormat}`
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: withTimes ? 'application/json' : 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: c.modelId, voice_settings: c.settings, language_code: c.languageCode }),
    })
    if (res.ok) {
      const out = join(ROOT, 'public', rel)
      mkdirSync(join(OUT, l), { recursive: true })
      if (withTimes) {
        const j = await res.json()
        writeFileSync(out, Buffer.from(j.audio_base64, 'base64'))
        timings[rel] = wordsFrom(j.alignment ?? j.normalized_alignment)
      } else writeFileSync(out, Buffer.from(await res.arrayBuffer()))
      return
    }
    const body = await res.text()
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      console.log(`    ${res.status}, retrying in ${attempt * 5}s…`)
      await sleep(attempt * 5000)
      continue
    }
    const err = new Error(`${res.status} ${body.slice(0, 300)}`)
    err.status = res.status
    err.body = body
    throw err
  }
}

let made = 0
if (!dry) {
  for (const t of todo) {
    process.stdout.write(`  ${t.l} · ${t.text}\n`)
    try {
      await generate(t)
      manifest[`${t.l}|${t.text}`] = t.rel
      made++
    } catch (e) {
      console.error(`    ✗ ${e.message}`)
      if (e.status === 401 || /quota|credit/i.test(e.body ?? '')) {
        // Try each remaining key in turn until one works.
        let ok = false
        while (!ok && keyIdx + 1 < keys.length) {
          key = keys[++keyIdx]
          console.log(`    → switching to key ${keyIdx + 1} and retrying`)
          try {
            await generate(t)
            manifest[`${t.l}|${t.text}`] = t.rel
            made++
            ok = true
          } catch (e2) {
            console.error(`    ✗ ${e2.message}`)
          }
        }
        if (ok) continue
        console.error('Stopping: key rejected or out of credits. Clips made so far are kept.')
        break
      }
    }
  }
}

// ---------- write manifest & prune ----------

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)))
if (!dry) writeFileSync(MANIFEST, JSON.stringify(sorted, null, 2) + '\n')
if (!dry && timed.size) {
  const keep = Object.fromEntries(Object.entries(timings).filter(([rel]) => Object.values(sorted).includes(rel)).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(TIMINGS, JSON.stringify(keep) + '\n')
  const missing = [...timed].filter((k) => sorted[k] && !keep[sorted[k]])
  if (missing.length) console.log(`  ! ${missing.length} timed line(s) were recorded before timings existed; delete their clips and rerun to get word timings.`)
}

const used = new Set(Object.values(manifest))
const orphans = []
for (const l of LANGS) {
  const dir = join(OUT, l)
  if (!existsSync(dir)) continue
  for (const f of readdirSync(dir)) if (!used.has(`voice/${l}/${f}`)) orphans.push(join(dir, f))
}
if (orphans.length) {
  if (prune && !dry) {
    orphans.forEach((f) => rmSync(f))
    console.log(`Pruned ${orphans.length} unused clip(s).`)
  } else console.log(`${orphans.length} clip(s) are no longer used by any phrase (run with --prune to delete).`)
}

console.log(dry ? 'Dry run: nothing generated.' : `Done: generated ${made}, manifest has ${Object.keys(sorted).length} clips.`)
