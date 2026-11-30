# Resting Grinch Face

A Christmas mini game for phones, made as a gift: a grumpy anti-Christmas character (a caricature of the author)
sabotages five levels, the player defends Christmas, and the last screen is the author's wish.
One static `index.html` plus `assets/` (SVG, fonts): no build step, no runtime dependencies, nothing loaded from other sites.

Design doc: `docs/superpowers/specs/2026-11-30-resting-grinch-face-design.md` (overrides `docs/design/HANDOFF.md`, the
author's original handoff, which is in Czech).
Visual source of truth: `docs/design/screens/*.html` and `docs/design/screenshots/`.

## Commands
```bash
npm install
npx playwright install chromium   # once
npm test                          # every tests/*.test.mjs in game order (about a minute)
node tests/<level>.test.mjs       # one file
npm run serve                     # http://127.0.0.1:8080 (PORT=... to change)
```
Screenshots go to `tests/output/` (gitignored); look at them after any UI change.
Push to `main` runs `.github/workflows/pages.yml`: tests, then `index.html` + `assets/` to GitHub Pages.

## Rules decided with the author (keep them unless asked)
- **English everywhere**: the game, README, docs, code comments and commit messages (the author chats in Czech, the
  repository stays English). The player types her own name on the intro; it is not taken from the URL.
- **The grump has no name**: bubbles have no label, texts never name him. "Grinch" appears only in the title.
- **Annoying but always finishable**: every level has a hidden fuse, see the table in README.md. Never add a way to get stuck.
- **All texts and all numbers live in `CONFIG`** at the top of the script. Code reads them only from there.
- Progress in `localStorage['rgf:save'] = { v: 1, name, step, muted }`, step 0–6. A reload resumes at the start of the
  saved level; a broken or foreign save starts at the intro; without localStorage the game still runs.
- Sound off by default; only tones synthesised with Web Audio (`TONES`), no audio files, no music.
- No emoji. Colours, fonts and radii only from the tokens in `:root` (mirroring `docs/design/design-tokens.css`).
- **The finish is Tobble's** (the author's quality bar): felt dots on the ground, cream things with a bottom edge and a
  soft shadow (`--lift`), motion that answers an action (`replay(el, 'shake' | 'bump' | 'speak')`, `setChip`), slow snow.
  Ambient motion is only the snow and the breathing bulbs; everything else must be caused by the player or the grump.
- **Phone frame:** wider than 640 px and taller than 560 px, the game is drawn inside a handset (`.phone` > `.screen` >
  `#app`); `#app` then scrolls inside the frame. Size anything that depends on the screen height with `var(--screen-h)`,
  never `100dvh`, and scroll with `toTop()`.

## How index.html is organised
Script sections: 1 CONFIG, 2 helpers (`h`, `s`, `pick`, `shuffle`), 3 saving, 4 shell (snow, progress chain, `say`,
timers, sound), 5 screens (`go`, intro, `level`, interlude, end), 6 levels (`GIFT`, `QUESTION`, `LIGHTS`, `FORM`, `FINALE`),
7 start-up.
- `go(step)` clears the screen, its timers and the level's cleanup, saves, and draws `#app[data-screen=<id>]`.
- A level is `{ mood, mount(root, api) → cleanup? }`. `api` = `say`, `quip(list, mood)`, `mood`, `after`, `every`,
  `sound`, `done`. Use `api.after`/`api.every` for timers so leaving the screen clears them. `done()` shows the
  level-complete card and saves the next step; it fires once.
- Drawings are inline SVG built from the coordinates in `assets/illustrations/scene-*.svg`; interactive parts are real
  `<button>`s laid over them (`hit()` converts viewBox boxes to percentages).
- All text goes in via `textContent` (`h(..., { text })`); no `innerHTML`.
- `prefers-reduced-motion`: animations last 1 ms and transitions 0 s, so things move without travelling; snow and the
  glowing bulbs stand still; no confetti is created.
- The snow and the confetti use their own `fixedRandom()` generator, never `Math.random`, so they cannot change what the
  seeded tests see.

## Tests: what to know
- Node scripts using the `playwright` library (no test runner); `tests/helpers/game.mjs` has `runTests`, `open`
  (phone context; `step`/`name` seed the save once, `seed` fixes `Math.random`, `clock: true` gives a **paused** fake clock
  that only moves with `page.clock.runFor`), and one `play<Level>` helper per level used by the level tests and the full flow.
- Tests read texts and numbers from `CONFIG` via `config(page)`, so changing a quip or a number keeps them green.
- Every test checks there are no page errors and no requests outside the local server (`g.clean()`).
- `tests/look.test.mjs` covers the phone frame (`open(..., { desktop: true })`), the snow, the gift tag and the confetti.
- A screen ignores taps for `CONFIG.tapGuardMs` after it appears; `page.click` waits for that by itself, raw
  `page.mouse`/`touchscreen` calls do not.
