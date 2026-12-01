# Playables

Learn-by-playing games for young kids (currently ages 2 and 5, growing over time).
Static React + Vite + TypeScript PWA, deployed to Cloudflare Pages. No backend.

## Adding a game (each game is built in its own conversation)

1. Create `src/games/<game-id>/` with a default-exported component, e.g. `MyGame.tsx`,
   plus `MyGame.css` if needed. Keep everything game-specific inside that folder.
2. Register it in `src/games/registry.ts` (the only place games are listed),
   lazy-loaded: `component: lazy(() => import('./my-game/MyGame'))`.
3. The game renders inside `GameShell`: a full-screen stage, with a hold-to-exit
   home button top-left. Leave that corner (~80px) clear.
4. `npm run build` must pass (it type-checks) before committing.
5. The `id` is the URL (`/play/<id>`). Never rename it once shipped.

## Shared helpers (use these, don't re-invent per game)

- `lib/speech.ts`: `speak(text)` for spoken prompts/feedback; `NUMBER_WORDS`.
- `lib/sound.ts`: `sfx.pop / chime / boing / fanfare / whoosh / note(step)`, synthesized, no files.
- `lib/useLater.ts`: timeouts auto-cleared on unmount. Use instead of raw `setTimeout`.
- `lib/random.ts`: `randInt`, `pick`, `shuffle`.
- `lib/storage.ts`: `load/save` for per-game progress (keys are namespaced; never throws).
- `components/Confetti.tsx`: celebration burst.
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

## Deploy

Cloudflare Pages Git integration on `main`: build `npm run build`, output `dist`,
root directory blank (repo root). Node version comes from `.node-version`.
SPA routing works because there's no top-level `404.html`, so Pages falls back to `index.html`.
