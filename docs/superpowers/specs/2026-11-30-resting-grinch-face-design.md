# Resting Grinch Face: design

Date: 2026-11-30. Visual reference: `docs/design/` (HANDOFF.md, screens, screenshots, assets, design-tokens.css).
Where this document and HANDOFF.md differ, this document wins.

## Why and for whom

A funny Christmas gift for a friend who loves Christmas. The author can't stand it and appears in the game as an
anti-Christmas grump (a caricature of himself) who sabotages every level. She defends Christmas. At the end the grump
admits defeat and the author's sincere wish follows. It is played once or twice on a phone, from a link the author sends.

## Goals

- Five sabotaged levels: Gift, Question, Lights, Wish form, Finale. An intro before them, the end with the wish after.
- **Annoying but always finishable.** Every level has a hidden fuse (after N tries or X seconds the grump wearily gives
  in), so nobody gets stuck.
- Every text (the grump's lines, the wish, names, labels) and the difficulty (counts, times) in one `CONFIG` object at
  the top of the script. The lines are samples; the author will rewrite them.
- Progress survives closing the browser.

## Non-goals

- No backend, accounts, leaderboard or sharing of results.
- No well-known music, no characters from elsewhere. The word "Grinch" appears only in the game's title.
- Desktop is not the target platform (it must work, but the game is tuned for a phone in portrait).

## Anti-goals (failures even if it technically works)

- The player gets stuck in a level or does not know what to do.
- The game loads something from other sites or needs a build step.
- Texts are scattered through the code, so the author cannot rewrite them.

## Constraints

- One static `index.html` (CSS + one script) + `assets/` (SVG, fonts). No build and no runtime dependencies.
- GitHub Pages through GitHub Actions: a push to `main` runs the tests and then publishes `index.html` + `assets/`
  (the same workflow as Tobble). One-time setup in the repository: Settings → Pages → Source: GitHub Actions.
- `npm test` = the Playwright tests, `npm run serve` = playing locally. Node ≥ 20, `playwright` as the only devDependency.
- The game is in **English**. Mobile-first, portrait, touch, one thumb.
- The fonts Fredoka and Nunito are hosted in `assets/fonts/` (copied from Tobble, OFL), not loaded from Google Fonts.

## Approaches

1. **One `index.html` with vanilla JS, screens as sections, state in one object** (chosen). The same as Tobble, meets
   "no build, no dependencies", and the author knows his way around it.
2. A small framework (Preact/Alpine) bundled into `assets/`: nicer templates, but it adds a dependency and brings
   nothing essential for seven screens.
3. Canvas or a game engine: unnecessary for a game made of buttons and SVG, worse accessibility (real `<button>`s) and
   harder to test.

Only 1 is sensible; the technique was given.

## What the author decided

- The game is in English; the texts from the design are the default wording.
- The player chooses her own name in the field on the intro ("Dear [your name],"); it is used on the last card.
- The grump needs no name: bubbles have **no "THE GRUMP" label** and the texts never call him by a name.
- The order of the levels, the mechanics from the original brief (below), the fuses, `CONFIG`, localStorage, sound
  optional and off by default, no well-known music.
- The repository is in English too: README, this document, the plan, code comments and commit messages.

## Screens and behaviour

The numbers 1–7 match the progress indicator (a chain of 7 bulbs + an `n/7` pill).
The grump has five moods (`assets/grump/grump-*.svg`): angry, smug, talking, defeated, santa.

### Shared

- The progress indicator at the top, and next to the pill a small sound button (an icon, off by default).
- The bubble: a round 76 px avatar in the current mood + a cream bubble, no label. The line changes on events
  (a mistake, an escape, a theft…). When nothing has happened for 8 s, the grump says a random "bored" line of that
  level (`CONFIG.idleMs`).
- **A card after each level** (my call): the avatar switches to defeated, the bubble says the level's "defeat" line,
  the next bulb in the indicator lights up and a `Next` button appears. Only then the next level.
- Layout: 100 % wide, 430 px at most, as tall as the screen, centred. No sideways scroll from 320 to 480 px.
  Touch targets ≥ 56 px where the screen allows. Real `<button>`/`<input>` with labels.
  `prefers-reduced-motion` turns off flights and jumps (things move without animation).
- **Tap guard:** for `CONFIG.tapGuardMs` (450 ms) after a screen or a card appears, taps are ignored, so a double tap
  on `Next`, `Verify` or `Send wish` cannot land on the next screen.

### 1. Intro (mood: angry)

- The title, a big grump with the "Christmas cancelled" badge, and under him a bubble with the name field:
  `Dear [your name],` / `Christmas is cancelled this year. I checked. Please do not press Start.`, the `Start` button,
  and the caption `Five sabotaged levels stand between you and Christmas.`
- The name is not taken from the URL (the author's decision); the field starts empty and, after a reload, is filled
  with the saved name.
- An empty name: the first `Start` only earns a remark and puts the focus in the field; the second `Start` lets her
  through and the last card uses `CONFIG.fallbackName` ("friend"). The name is 24 characters at most, trimmed.

### 2. Gift (mood: smug)

- **Boxes:** 3 nested boxes (`CONFIG.gift.boxes`). A tap opens a box, the lid flies off, and inside is a smaller one.
  The chip says `Boxes opened: n`.
- **Ribbon:** the smallest box is held by a ribbon with 3 knots (`knots`); each comes loose after 4 taps
  (`tapsPerKnot`). After a knot comes loose, the grump reties it with probability `retieChance`, at most `maxReties`
  times per level (= the fuse; the knots cannot grow forever). The chip says `Knots left: n`.
- **Captcha:** a card slides up, `Select all the reindeer` / `Gift security check. Elves get nothing.`, with a 3×3 grid:
  4 reindeer + a tree, a mitten, a gift, a star and the grump wearing antlers (`grump-smug` + `overlay-antlers`), who
  is not a reindeer. The tiles are toggles (a check mark as in the design). `Verify` passes only with exactly the
  4 reindeer; otherwise a remark and a reshuffle.
  **Fuse:** after `captchaGiveUpAfter` = 3 wrong verifications the grump lets it go.

### 3. Question (mood: talking, smug on an escape)

- A card `Question 1 of 1` / `Have you been good this year?`, the buttons `No` and `Yes`, a dashed outline where `Yes`
  started, the chip `Missed taps: n`, the hint `Tip: the No button stays put.`
- `Yes` jumps to a random spot in the play area when a finger touches it or a mouse comes near. It always lands where
  it can be seen and never on `No`. `No` does nothing but draw another line from the list.
- **Fuse:** after `escapesBeforeTired` = 8 escapes or after `tiredAfterMs` = 30 s, `Yes` gets tired (it stays put, with
  a line) and can be pressed.

### 4. Lights (mood: smug)

- The tree from `scene-lights-tree.svg`, 10 bulbs as buttons at the coordinates from the SVG. At the start
  `startDark` = 2 are out. The chip says `Lit n / 10`, the hint `Tap a dark bulb to screw it back in.`
- A tap on a dark bulb screws it in and lights it. **Every fix puts another lit bulb out at that moment** (the grump's
  hand unscrews it, a short animation), so a fix does not raise the number lit. It is whack-a-mole on purpose, like the
  runaway `Yes`: until the grump gives in she cannot win, and that is the joke.
- **Fuse = the end of the level:** after `fixesBeforeTired` = 8 fixes or after `tiredAfterMs` = 40 s the grump gets
  tired, stops sabotaging and says so. She then fixes the remaining bulbs; all 10 lit wins.
- My call (the reviewer pointed out that with one dark bulb and delayed sabotage the first tap would win the level).
  I follow the original brief: "a fixed bulb → another goes out".

### 5. Wish form (mood: talking)

- A card `Wish to Santa` with the badge `Form 24-B`.
- `Your wish`: required, 1–12 characters (`wishMax`), help text `12 characters max. Be brief.`; longer is an error.
- `Date of birth`: one slider over every day from 1 January 1900 to today, starting on 14 February 1931, with the end
  labels `1 Jan 1900` and `Today`. The rule: it has to be moved (the starting date does not pass).
- `Password`: a field with a Show button, drawn as dots but not a real password field, so phones do not offer to
  generate or save a password. The rules show as a live checklist: `At least 8 characters`,
  `Must contain a reindeer` (the word "reindeer", any case), and only once these two pass a third appears:
  `Reindeer need numbers. Add a digit.` The rules live in `CONFIG` as a list of {text, test}.
- `Send wish`: passes only when everything holds; the grump comments on mistakes in the bubble and the fields turn red.
- **Fuse:** after `giveUpAfterSubmits` = 4 failed sends the grump accepts the form.

### 6. Finale (mood: angry)

- `Time left` with a bar and the time `0:30` → `0:00`, the chip `On the tree n / 10`, the tree
  (`scene-finale-tree.svg`) with 10 spots for ornaments, and on the right the grump with his sack
  (`scene-finale-sack.svg`). The hint: `Drag ornaments out of his sack and back onto the tree.`
- It starts with all 10 ornaments on the tree. Every `stealEveryMs` (1600 ms, 1200 ms in the second half) the grump
  takes a random ornament, which flies in an arc into the sack.
- She drags an ornament from the sack onto the tree; it drops onto the nearest empty spot. A tap on an ornament in the
  sack puts it back too (a fallback for accessibility and for fast play).
- The clock and the thefts pause while the game is in the background.
- A win: after `durationMs` = 30 s at least `winAtLeast` = 5 ornaments hang on the tree.
- A loss: a remark and a `Try again` button; in the next round the grump is `slowdownPerLoss` = 40 % slower.
  **Fuse:** after `giveUpAfterLosses` = 2 losses, the grump lets himself be beaten by the next loss (the level counts
  as won).

### 7. The end (mood: santa, the light variant)

- The `--end-ground` background, coloured confetti, a big grump in a Santa hat, a dark bubble:
  `Fine. You win. Christmas can stay. Tell no one I smiled.`
- A card `Merry Christmas, [name]` + the text of the wish + the signature from `CONFIG.wish`
  (the default signature does not name the grump: `Yours, the one who tried to cancel Christmas`).
- A small `Play again` button goes back to the intro; the finished game stays saved until `Start` is pressed again.

## Look (added 2026-11-30 at the author's request: "nicer, like Tobble, and with the phone frame")

- **Phone frame:** on a screen wider than 640 px and taller than 560 px the game is drawn inside a phone (a dark
  bezel, round corners, a camera island, a side button), with the note `CONFIG.deskNote` under it. The display is
  390 px wide and 844 px tall at most; longer screens scroll inside the frame, not the page. On a phone there is no frame.
- **Material as in Tobble:** fine felt dots on the ground; cream things (the bubble, cards, the form, tiles) have a
  bottom edge and a soft shadow, so they "sit on the table"; the last card has a stitched border.
- **Snow:** 22 flakes fall slowly behind the content; on the last screen they fall as coloured confetti. With reduced
  motion they stand still.
- **Motion only as an answer to an action:** the grump bobs and his bubble swells when he speaks; a wrong captcha and
  a bad form shake; the number in a chip ticks; `Yes` leaves a puff behind; when a level is finished confetti flies
  and the new bulb in the chain pings. Lit bulbs breathe gently.
- **Gift:** wrapping paper with dots and stripes, a bow, a shadow and a tag `For <name>` (names longer than
  `CONFIG.gift.tagMaxName` → `For you`). Two presents sit under each tree.

## Progress and saving

- `localStorage['rgf:save'] = { v: 1, name, step, muted }`, `step` 0–6. It is saved when a level starts and when it
  is finished. On reopening, the game carries on **from the start of the level in progress** (the state inside a level
  is not saved); a finished game stays on the end screen. A broken or foreign record is ignored. When localStorage is
  not available, the game runs without saving.

## Sound

- A switch next to the progress indicator, off by default; the choice is saved. The effects are short tones
  synthesised with Web Audio (a tap, success, a mistake, a theft, a win): our own, no files, no music.

## CONFIG

One object at the top of the script: `title`, `fallbackName`, `idleMs`, `tapGuardMs`, `deskNote`,
`wish { greeting, text, signature }`, and for every screen its `quips` (the opening line, lists of lines for events,
bored lines, the defeat line), `labels` and the difficulty numbers listed above. Code reads numbers and texts only
through `CONFIG`.

## Tests

As in Tobble: Node scripts using the `playwright` library (Chromium), `tests/run-all.mjs`, the static server
`tests/helpers/serve.mjs`, screenshots in `tests/output/` (gitignored). A 390×844 phone viewport with touch.

- Every level can be finished by honest play (the right captcha, catching `Yes` once it is tired, fixing bulbs once
  the grump is tired, a valid form, keeping the ornaments). In Question and Lights the honest way is also the fuse
  (on purpose).
- Every fuse works: the captcha after 3 mistakes, `Yes` after 8 escapes and after 30 s, the lights after 8 fixes and
  after 40 s, the form after 4 sends, the finale after 2 losses. Tests move time with Playwright's `page.clock` and
  fix randomness (`Math.random` replaced by an init script) so they repeat exactly.
- The name: a typed name appears on the last card; an empty name → `fallbackName`.
- The whole game from the intro to the end, a screenshot of every screen and of a level card; a reload carries on at
  the right level.
- A 320 px phone without sideways scroll; no errors in the console; no request outside our own server.
- Jumping to a level in a test: the test writes `rgf:save` to localStorage and loads the page (no special test mode).
- The look: the phone frame on a desktop, the snow, the gift tag and the confetti (`tests/look.test.mjs`).

## Files

```
index.html                      the game: CSS, then one script (CONFIG at the top)
assets/grump/*.svg              5 moods (from the design)
assets/illustrations/*.svg      captcha icons, antlers, the badge, scenes (from the design)
assets/fonts/                   Fredoka + Nunito woff2 (latin, latin-ext) + OFL.txt (from Tobble)
docs/design/                    the design handoff as the reference
docs/superpowers/specs/         this document
tests/                          run-all, level tests and the full flow, helpers/serve.mjs
.github/workflows/pages.yml     test → publish
package.json, README.md, CLAUDE.md, .gitignore
```

## Left to the builder

- The exact animations (the box lid, the `Yes` jump, the screwing, the ornament's flight), as long as they respect
  reduced motion.
- More sample lines in the same tone (dry, grumpy, never mean).
- The layout of the captcha tiles and where `Yes` escapes to (always whole inside the play area, not under the finger).
- The structure of the script and its helper functions.
