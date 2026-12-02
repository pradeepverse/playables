# Playables

Learn-by-playing games for young kids (currently ages 2 and 5, growing over time).
Static React + Vite + TypeScript PWA, deployed to Cloudflare Pages. No backend.

## Adding a game (each game is built in its own conversation)

1. Create `src/games/<game-id>/` with a default-exported component, e.g. `MyGame.tsx`,
   plus `MyGame.css` if needed. Keep everything game-specific inside that folder.
2. Register it in `src/games/registry.ts` (the only place games are listed),
   lazy-loaded: `component: lazy(() => import('./my-game/MyGame'))`.
3. The game renders inside `GameShell`: a full-screen stage, with a hold-to-exit
   home button top-left and a hold-to-start-over 🔄 button just under it. Leave that
   top-left strip clear (~80px wide, ~140px tall). Start over remounts the game and
   clears its saved progress, so save progress under the game id (`save(id, …)` or `save(\`${id}:…\`, …)`).
4. `npm run build` must pass (it type-checks) before committing.
5. The `id` is the URL (`/play/<id>`). Never rename it once shipped.

## Shared helpers (use these, don't re-invent per game)

- `lib/speech.ts`: `say(phrase)` speaks in the parent's chosen language (see **Voice** below);
  `phrases` (shared praise, numbers 0–20, colours), `numberPhrase(n)`, `textOf(phrase)`, `stopSpeaking()`.
  `speak(text)` still works for one-offs but gets no Tamil and no recorded clip unless the text is in a phrases file.
  Read-along: `sayAlong(phrase, onWord)` (karaoke word callback) and `sayWordOf(phrase, i, word)` (one word's slice),
  using word timings from lines marked `"timed": true` (see **Voice**).
- `lib/listen.ts`: `listenForSound()` / `listenForWords()` for "say it!" games, `saidAny(text, answers)`.
- `lib/settings.ts`: `getLang()` / `useLang()` (`'en' | 'ta'`), set by a parent in the ⚙️ settings.
- `lib/sound.ts`: `sfx.pop / chime / boing / fanfare / whoosh / note(step)`, plus toddler-friendly
  `squeak / duck / giggle / chomp / munch / splash / bubble(size) / slideUp / slideDown / sparkle / yawn / snore /
  burp / trumpet / rumble / brush / click / musicBox(freq) / tada`. All synthesized, no files; paused while the app is hidden.
- `lib/useLater.ts`: timeouts auto-cleared on unmount. Use instead of raw `setTimeout`.
- `lib/random.ts`: `randInt`, `pick`, `shuffle`.
- `lib/storage.ts`: `load/save` for per-game progress (keys are namespaced; never throws); `clearGame(id)` (used by start over).
- `lib/three-kit.ts`: for three.js games: outlined `toon` materials, `part`, `paint`, `blobShadow`, `Tweens`, `Jelly` springs, `Particles`, `worldOf`.
- `components/Confetti.tsx`: celebration burst.
- `components/HoldButton.tsx`: press-and-hold parent lock (home button, grown-up settings).
- `components/Critter.tsx`: original round cartoon animal in inline SVG (kitten, bunny, puppy, duck, bear, frog, pig),
  moods `happy / sad / surprised / celebrating`, optional `colors` to make new friends. Breathes and blinks by itself.
- `components/Ellie.tsx`: Ellie, the detailed baby-elephant mascot (inline SVG + CSS rig): `mouth`, `eyes`,
  scene moods via `className` (`ellie--wave / dance / spray / sad / sleepy…`), optional mud and scrub zones; eyes follow the finger.
- `components/chennai/Character.tsx`: Nila's world, original Chennai characters as SVG rigs: `nila`, `paati`, `thatha`,
  `amma`, `squirrel`, `crow`, `cow`, `puppy`, `parrot`, with `mouth`, `eyes`, `arms` (`down/wave/up/hold/give/hug`), `mood`, `hop`.
- `components/MicButton.tsx`: big "talk to me" mic whose rings pulse with the child's voice; bump `startKey` to
  start listening right after a question. Always pair it with a tap alternative.
- If a helper would help two or more games, add it to `lib/` or `components/`. Don't copy it.

## Design principles for every game

- **Pre-readers first:** every instruction is spoken (`speak`) and shown as pictures.
  Text on screen is a bonus, never required.
- **No failure states, no timers, no scores that go down.** A wrong answer gets a
  gentle `boing` and a hint or a "let's do it together" demo, never a buzzer or a lost life.
- **Big touch targets** (≥ 72px for ages 2–3, ≥ 56px for 4+). Anything a toddler taps should react.
- **Short loops:** a reward roughly every 5–8 interactions; difficulty adapts upward slowly.
- **Works offline** (PWA precaches all chunks). Assets go in `public/` or are imported, no hotlinking.
- Emoji / CSS / inline SVG for art and synthesized sound by default. Original art and
  characters only: never recreate existing branded games, characters or shows.
- Both orientations, phone through tablet; respect `env(safe-area-inset-*)`.

## Voice (English + Tamil)

Every game speaks through one narrator per language, so the whole app sounds like the same friendly guide.

- **Write every spoken line in the game's `phrases.json`**, English and Tamil side by side:
  `{ "title": { "en": "Balloon Pop", "ta": "பலூன் உடைப்போம்" }, "findRed": { "en": "…", "ta": "…" } }`.
  Import it and call `say(p.findRed)`. Join pieces with arrays: `say([p.youFound, numberPhrase(3), p.apples])`.
  Reuse `phrases` from `lib/speech.ts` (praise, numbers, colours) instead of re-writing them.
  An English word the game *teaches* gets `"ta": ""`: it stays English in Tamil mode, and `npm run voices` won't flag it.
  Set the registry entry's `names: p.title` so the home card speaks and shows the title in the chosen language.
- **Clips:** `npm run voices` (`-- --dry` first to see the credit cost) sends any new lines to ElevenLabs
  and saves mp3s in `public/voice/` plus `src/voice/manifest.json`. Commit both. Lines without a clip
  fall back to the device voice, so a game works before its clips exist. The key is `ELEVENLABS_API_KEY`
  in `.env.local` (git-ignored; several keys may be comma-separated, used in turn as each runs out); never put
  any key in source or a `VITE_` variable. In a cloud session run it with `NODE_USE_ENV_PROXY=1`.
  Add `"timed": true` to a line to also save its word timings (`src/voice/timings.json`, commit it too).
- **Narrators** live in `src/voice/voice.config.json` (picked with `tools/voice-lab.html`). Don't change
  them per game: it re-records every clip and costs credits. Free tier ≈ 10k characters/month, so keep lines short.
- **Listening:** default to `listenForSound()`: any sound is success, offline, nothing sent anywhere.
  `listenForWords()` also returns `text` when a parent has added an ElevenLabs key in ⚙️ settings. Use
  `saidAny()` on it only for a bonus reaction, never to decide right or wrong. Every listen step must also
  have a tap alternative, and `heard: false` (quiet / no mic) just shows the tap option, never a failure.

## Deploy

Cloudflare Pages Git integration on `main`: build `npm run build`, output `dist`,
root directory blank (repo root). Node version comes from `.node-version`.
SPA routing works because there's no top-level `404.html`, so Pages falls back to `index.html`.
