# Playables 🎈

Learn-by-playing games for little kids. Installable, offline-capable web app.

```bash
npm install
npm run dev      # http://localhost:5173 (also on your LAN, so you can test on a tablet)
npm run build    # type-check + production build into dist/
npm run preview  # serve the built app
```

## Deploying to Cloudflare Pages (one-time setup)

1. Push this repo to GitHub (`pradeepverse/playables`).
2. Cloudflare dashboard → **Workers & Pages** → **Create** → choose the **Pages** tab
   (the default flow creates a Worker, which is not what you want) → **Connect to Git** → pick `playables`.
3. Build settings:
   - Framework preset: **Vite** (or None)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: *(leave blank)*
4. Save and deploy. Every push to `main` redeploys; other branches get preview URLs.

Live site: https://playbylearn.pages.dev (Cloudflare Pages project `playbylearn`).

On a tablet, open the site and use **Add to Home Screen** to get a full-screen,
offline app with no browser bars for the kids to tap.

## Adding games

See [CLAUDE.md](CLAUDE.md).
