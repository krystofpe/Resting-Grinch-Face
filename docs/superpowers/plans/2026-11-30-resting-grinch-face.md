# Resting Grinch Face Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> Status: all seven tasks were carried out on 2026-11-30. This file is kept as the record of how the game was built.

**Goal:** A Christmas mini game for phones (an intro, 5 sabotaged levels, an end with a wish) as one static `index.html` + `assets/`, tested with Playwright and published on GitHub Pages.

**Architecture:** One `index.html`: CSS (tokens from `docs/design/design-tokens.css`), then one script with `CONFIG` at the top. Screens are drawn into `#app` by `go(step)`; every level is an object `LEVELS[id].mount(root, api) → cleanup`. The state `{ name, step, muted }` lives in localStorage. Tests are Node scripts using the `playwright` library, as in Tobble.

**Tech Stack:** HTML/CSS/vanilla JS (ES2022), SVG, Web Audio; Node ≥ 20, `playwright` 1.63.0 (Chromium); GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-11-30-resting-grinch-face-design.md` (visuals: `docs/design/`, the model project: `../Tobble`).

## Global Constraints

- No build, no runtime dependencies, no request outside our own origin (fonts in `assets/fonts/`).
- The game's texts are in English; every text and every difficulty number lives only in `CONFIG` at the top of the script.
- Bubbles have no "THE GRUMP" label and the grump is never named; "Grinch" only in the title. No emoji.
- Colours, fonts and radii only from `design-tokens.css` (copied into `:root`).
- 100 % wide, 430 px at most, as tall as the screen, centred; no sideways scroll from 320 to 480 px; touch targets ≥ 56 px where possible; real `<button>`/`<input>` with labels; `prefers-reduced-motion` = no flights.
- `localStorage['rgf:save'] = { v: 1, name, step, muted }`, `step` 0–6; without localStorage the game runs without saving.
- Sound off by default, synthesised with Web Audio only.
- All text goes in through `textContent`; `innerHTML` only for fixed SVG from this file.
- `npm test` runs every test, `npm run serve` = http://127.0.0.1:8080; screenshots in `tests/output/` (gitignored).

## Review Focus

1. A double tap on `Next`/`Start`/`Verify` skips a level or fires the action twice → it must happen once (tests in Tasks 1 and 7).
2. A broken or foreign `rgf:save` (invalid JSON, `step` 99, `v` 2) and a throwing localStorage → the game starts at the intro and runs (test in Task 1).
3. A short phone, 375×667: the main control of every screen can be reached (without scrolling, or by scrolling down) and nothing overflows sideways (test in Task 7).
4. Leaving the tab during the finale (`visibilitychange` → hidden) lets the grump empty the tree → the clock and the thefts pause (test in Task 6).
5. A long name (24 characters, no spaces) breaks the last card → it wraps, with no sideways overflow (test in Task 7).

---

### Task 1: Shell, intro, saving, server, CI

**Files:**
- Create: `index.html`, `assets/grump/*.svg`, `assets/illustrations/*.svg` (from `docs/design/assets/`), `assets/fonts/*` (from `../Tobble/assets/fonts/`), `package.json`, `.gitignore`, `tests/helpers/serve.mjs`, `tests/helpers/game.mjs`, `tests/run-all.mjs`, `tests/intro.test.mjs`, `.github/workflows/pages.yml`

**Interfaces:**
- Produces (index.html): `CONFIG`; `STEPS = ['intro','gift','question','lights','form','finale','end']`; `state = { name, step, muted }`; `load()`, `save()`; `go(step: number)`; `say(text: string, mood: 'angry'|'smug'|'talking'|'defeated'|'santa')`; `pick(list: string[]) → string` (a random line, never the last one again); `api = { say, done(), sound(name) }` handed to levels; `LEVELS[id] = { mood, mount(root: HTMLElement, api) → cleanup() }`; DOM: `#app[data-screen=<id>]`, `.bubble p` the line's text, `.avatar[data-mood]`, `.progress[data-step]`.
- Produces (tests/helpers/game.mjs): `open(browser, url, { step = 0, name = '', seed = 1, clock = false, reducedMotion = 'reduce', viewport = {width:390,height:844} }) → { page, errors, requests }` (writes `rgf:save` and replaces `Math.random` with mulberry32(seed) through `addInitScript`; `clock: true` installs a paused fake clock before `goto`); `bubble(page) → string`; `shot(name) → path`; `noHScroll(page) → boolean`; `finishInterlude(page)` (presses `Next`).
- Produces (serve.mjs): `serve({ port = 0 }) → { url, close }` as in Tobble, without the Supabase parts; types `.svg .woff2 .txt`.

- [ ] **Step 1: Copy the assets; write package.json (`serve`, `test`, devDependency `playwright@1.63.0`), .gitignore (`node_modules/`, `tests/output/`, `.DS_Store`), serve.mjs, run-all.mjs, pages.yml (a copy of Tobble's workflow); `npm install`**
- [ ] **Step 2: Write `tests/intro.test.mjs`** — assertions:
  - the intro: `data-screen="intro"`, the title contains `Resting` and `Grinch Face`, the bubble contains `Christmas is cancelled this year`, no `THE GRUMP` text in `#app`.
  - the name: type `Petra`, `Start` → `data-screen="gift"`, `rgf:save` has `{ v:1, name:'Petra', step:1 }`.
  - an empty name: the first `Start` stays on the intro with the bubble = `CONFIG.intro.noName` and the input focused; the second `Start` → `gift`, saved `name: ''`.
  - a double click on `Start` → `step` is 1, not 2.
  - a reload at `step: 3` → `data-screen="lights"`; `rgf:save` = `'{oops'` / `{v:1,step:99}` / `{v:2,step:3}` → the intro with no console errors; a throwing localStorage (an init script overrides `Storage.prototype.getItem/setItem`) → the intro, and `Start` works.
  - 320×640: `noHScroll` true; no request outside `127.0.0.1`; no console error; screenshot `01-intro.png`.
- [ ] **Step 3: `npm test` → FAIL (index.html is missing)**
- [ ] **Step 4: Implement `index.html`: tokens, @font-face (4 woff2 from Tobble, `preload`), the snow dots, the progress indicator (7 bulbs as inline SVG after `screens/01-intro.html`), the bubble with the avatar, the intro (a big angry grump + the badge, a bubble with its tail up and the field `Dear [input],`), `load/save/go/say`, empty levels 2–6 as placeholder screens with a button, an empty `end` for now**
- [ ] **Step 5: `npm test` → PASS; compare `tests/output/01-intro.png` with `docs/design/screenshots/01-intro.png`**
- [ ] **Step 6: Commit** `Game shell: intro, progress, save, tests, Pages workflow`

### Task 2: Gift (boxes, knots, captcha)

**Files:** Modify `index.html` (CONFIG.gift, LEVELS.gift); Create `tests/gift.test.mjs`

**Interfaces:**
- Consumes: `open`, `bubble`, `shot`, `finishInterlude`, `LEVELS`, `api`.
- Produces DOM: `.gift[data-phase="boxes"|"knots"|"captcha"]`, `button.box` (the current box), `button.knot`, chips `.chip-boxes`, `.chip-knots`, the captcha's `button.tile[data-kind]` (`reindeer|tree|mitten|gift|star|grump`) with `aria-pressed`, `button.verify`; when finished, the level card `.interlude` with `button.next`.
- CONFIG.gift: `{ boxes: 3, knots: 3, tapsPerKnot: 4, retieChance: 0.35, maxReties: 2, reindeer: 4, captchaGiveUpAfter: 3, quips: {...} }`.

- [ ] **Step 1: Write the tests:**
  - `honest`: click `.box` until `phase=knots`, chip `Knots left: 3`; click `.knot` until `phase` is `captcha` (at most `(knots + maxReties) * tapsPerKnot` taps, otherwise fail = the knot fuse); select every `[data-kind=reindeer]` (4) → `Verify` → `.interlude`, avatar `data-mood="defeated"`; screenshots `02-gift.png` (the captcha with 2 selected) and `02-gift-done.png`.
  - `a wrong captcha reshuffles`: select 3 reindeer + `grump` → Verify → still the captcha, the bubble changed, the `data-kind` order changed, nothing selected.
  - `captcha fuse`: Verify 3× with nothing selected → `.interlude`.
- [ ] **Step 2: `node tests/gift.test.mjs` → FAIL**
- [ ] **Step 3: Implement the level after `screens/02-gift.html` (boxes from `scene-gift-boxes.svg`, the captcha card from below, tiles with the `icon-*.svg` icons, the grump in antlers = `grump-smug.svg` + `overlay-antlers.svg`)**
- [ ] **Step 4: Test → PASS; compare the screenshot with the design**
- [ ] **Step 5: Commit** `Gift level: nested boxes, knots and the reindeer captcha`

### Task 3: Question (the runaway Yes)

**Files:** Modify `index.html`; Create `tests/question.test.mjs`

**Interfaces:**
- Produces DOM: `.question`, `button.yes[data-tired="0|1"]`, `button.no`, `.chip-missed` (`Missed taps: n`), `.arena` (the play area).
- CONFIG.question: `{ escapesBeforeTired: 8, tiredAfterMs: 30000, quips: { intro, no: [...], escape: [...], tired, idle: [...], defeated } }`.

- [ ] **Step 1: Write the tests:**
  - `escape`: `page.tap('.yes')` (a `hasTouch` context) → still `question`, `Missed taps: 1`, the bounding box of `.yes` changed and lies entirely inside `.arena`.
  - `no`: click `.no` twice → the bubble changes and is from `CONFIG.question.quips.no` each time; the screen is still `question`.
  - `fuse by count`: tap `.yes` 8× → `data-tired="1"`, the bubble = `quips.tired`; another tap → `.interlude`; screenshot `03-question.png` (after 3 escapes).
  - `fuse by time` (`clock: true`): `page.clock.runFor(30000)` → `data-tired="1"`; a tap → `.interlude`.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implement after `screens/03-question.html`: an escape on `pointerdown` (preventDefault, so no click follows) and on a mouse `pointermove` within 60 px; the new spot is random inside `.arena`, not under the last touch point; a dashed outline of the starting spot**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Question level: the Yes button that runs away until it is tired`

### Task 4: Lights (a fix puts another one out)

**Files:** Modify `index.html`; Create `tests/lights.test.mjs`

**Interfaces:**
- Produces DOM: `.lights[data-tired="0|1"]`, `button.bulb[data-lit="0|1"]` ×10 (positions from `scene-lights-tree.svg`), `.chip-lit` (`Lit n / 10`).
- CONFIG.lights: `{ bulbs: 10, startDark: 2, fixesBeforeTired: 8, tiredAfterMs: 40000, quips: {...} }`.

- [ ] **Step 1: Write the tests:**
  - `sabotage`: starts at `Lit 8 / 10`; a click on a dark bulb → it has `data-lit=1`, still 8 lit, another one went out.
  - `fuse by count`: keep clicking the first dark bulb; after the 8th fix `data-tired=1` and the bubble = `quips.tired`; fix the rest → `Lit 10 / 10` → `.interlude`; screenshot `04-lights.png`.
  - `fuse by time` (`clock: true`): `runFor(40000)` → `data-tired=1`; fix 2 → `.interlude`.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implement after `screens/04-lights.html`; the sabotage happens synchronously with the fix (state), the hand animation is only a visual**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Lights level: every fixed bulb puts another one out`

### Task 5: Wish form

**Files:** Modify `index.html`; Create `tests/form.test.mjs`

**Interfaces:**
- Produces DOM: `form.wish-form` with `#wish`, `#dob` (a range; the value = days since 1900-01-01), `.dob-value` (e.g. `14 February 1931`), `#password`, `button.show-password`, `ul.rules li[data-ok="0|1"]`, `button.send` (type=submit).
- CONFIG.form: `{ wishMax: 12, dobStart: '1900-01-01', dobDefault: '1931-02-14', giveUpAfterSubmits: 4, passwordRules: [{ text, test(pw) }...], revealAfter: 2, quips: { intro, errors: { wish, wishLong, dob, password }, giveUp, idle, defeated } }`; the rules: `pw.length >= 8`, `/reindeer/i`, `/\d/` (the third appears only once the first two pass).

- [ ] **Step 1: Write the tests:**
  - `rules live`: password `abc` → 2 rules, both `data-ok=0`; `myreindeer` → 3 rules, the first two ok, the third not; `myreindeer7` → all ok.
  - `honest`: wish `Snow`, move `#dob` (`fill` another number; `.dob-value` changes), password `myreindeer7` → `Send wish` → `.interlude`; screenshot `05-form.png` (with the password error, as in the design).
  - `errors`: an empty form → `Send` → it stays, the bubble = `quips.errors.wish`, `#wish` has `aria-invalid=true`; a 13-character wish → the `wishLong` error; an unmoved dob → the `dob` error.
  - `fuse`: `Send` 4× with an empty form → `.interlude`, the bubble before it = `quips.giveUp`.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implement after `screens/05-wish-form.html`; format the date as `D Month YYYY` (English months in CONFIG), the slider's `max` = today**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Wish form: twelve characters, a slider birthday and a reindeer password`

### Task 6: Finale (ornaments, 30 s)

**Files:** Modify `index.html`; Create `tests/finale.test.mjs`

**Interfaces:**
- Produces DOM: `.finale[data-state="playing"|"lost"|"won"]`, `.slot[data-filled="0|1"]` ×10 (positions from `scene-finale-tree.svg`), `button.ornament.in-sack`, `.time-left` (`0:30`), `.time-bar`, `.chip-tree` (`On the tree n / 10`), `button.retry`.
- CONFIG.finale: `{ ornaments: 10, durationMs: 30000, stealEveryMs: 1600, stealEveryLateMs: 1200, winAtLeast: 5, slowdownPerLoss: 0.4, giveUpAfterLosses: 2, quips: { intro, steal: [...], returned: [...], lost, giveUp, idle, defeated } }`.
- Timing through `setTimeout`/`performance.now` (so that `page.clock` can drive it).

- [ ] **Step 1: Write the tests (`clock: true`):**
  - `steal`: `runFor(1700)` → `On the tree 9 / 10`, 1 ornament in the sack.
  - `return by tap`: a click on an ornament in the sack → `10 / 10`.
  - `return by drag`: `runFor(1700)`, `mouse.down` on an ornament in the sack, `move` to an empty `.slot`, `up` → the slot has `data-filled=1`.
  - `win`: a loop of `runFor(500)` + putting everything back until 30 s → `data-state=won` → `.interlude`; screenshot `06-finale.png` in mid-game.
  - `lose and fuse`: put nothing back, `runFor(30000)` → `lost`, `.retry`; `retry` → the steal interval = 1600×1.4 (no theft before 2240 ms); the 2nd loss → `retry` → the 3rd loss counts as a win: `.interlude`, with the bubble `quips.giveUp` before it.
  - `pause when hidden`: `visibilitychange` with `document.hidden=true` (overriding `document.visibilityState` in the test) → `runFor(5000)` → the time and the ornament count unchanged.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implement after `screens/06-finale.html`: Pointer Events with `setPointerCapture`; on release, the nearest empty slot within 80 px, otherwise back into the sack; a tap (movement < 8 px) puts it on a random empty slot; the flight into the sack in an arc (CSS, no animation with reduced motion)**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Finale: keep the ornaments on the tree for thirty seconds`

### Task 7: The end, level cards, sound, the full playthrough, documentation

**Files:** Modify `index.html` (CONFIG.end, CONFIG.wish, the end screen, sound); Create `tests/flow.test.mjs`, `README.md` (rewrite), `CLAUDE.md`

**Interfaces:**
- Produces DOM: `#app[data-screen="end"]` on a light background, `.wish-card h2` (`Merry Christmas, <name>`), `.wish-text`, `.signature`, `button.again`, `button.sound[aria-pressed]`.
- CONFIG.wish: `{ greeting: 'Merry Christmas, ', text: 'You beat every trap I set, …', signature: 'Yours, the one who tried to cancel Christmas' }`, `CONFIG.fallbackName: 'friend'`.

- [ ] **Step 1: Write `tests/flow.test.mjs`:**
  - the whole game with motion (`reducedMotion: 'no-preference'`, touch, 390×844) from the intro with the name `Petra` through all 5 levels (the `playGift/playQuestion/...` helpers live in `tests/helpers/game.mjs` and are used by the level tests too) → `data-screen=end`, the heading `Merry Christmas, Petra`, the avatar `santa`, the indicator `7/7`; a screenshot of every screen and of one level card.
  - a reload on the end → still `end`; `Play again` → the intro.
  - an empty name → `Merry Christmas, friend`.
  - a 24-character name without spaces → `noHScroll` on the end screen.
  - a double click on `Next` on a level card → only one step forward.
  - 375×667: on every screen the main button is visible after `scrollIntoViewIfNeeded` and `noHScroll` holds.
  - sound: `button.sound` starts with `aria-pressed=false`; a click → `true` and `muted:false` saved; it stays after a reload.
  - no console error and no request outside our own server during the whole game.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implement the end after `screens/07-the-end.html` (confetti, a dark bubble with its tail up, a card with a dashed border), the level card (defeated + `quips.defeated` + `Next`), sound (`sound(name)`: `tap|good|bad|steal|win`, an OscillatorNode, nothing plays while `muted`), the bored lines after `CONFIG.idleMs`**
- [ ] **Step 4: `npm test` → all PASS; go through every screenshot against `docs/design/screenshots/`**
- [ ] **Step 5: README (what it is, how to play locally, how to change the texts in CONFIG, the one-time Pages switch) and CLAUDE.md (the rules of the game and the design, as in Tobble)**
- [ ] **Step 6: Commit** `The end card, interludes, sound toggle and a full playthrough test`
