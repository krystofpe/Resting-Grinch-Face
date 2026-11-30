# Resting Grinch Face

A Christmas mini game for phones, made as a gift. An anti-Christmas grump sabotages five levels, the player defends
Christmas, and at the end she gets a wish.
The game is played in portrait with one thumb. It is annoying but always finishable: every level has a hidden fuse.

Play it: https://krystofpe.github.io/Resting-Grinch-Face/

| Step | What happens | Fuse |
| --- | --- | --- |
| Intro | The player types her name ("Dear ___,") and presses Start. | Empty name: the first Start only earns a remark, the second lets her through. |
| 1. Gift | A box in a box, a ribbon with knots the grump keeps retying, a "Select all the reindeer" captcha. | Knots are retied twice at most; the captcha gives up after 3 wrong tries. |
| 2. Question | "Have you been good this year?" The Yes button runs away. | Yes gets tired after 8 escapes or 30 s. |
| 3. Lights | Every bulb she fixes puts another one out. | The grump stops after 8 fixes or 40 s. |
| 4. Wish form | A wish of 12 characters at most, a date of birth on one slider, a password with a reindeer in it. | The form is accepted after 4 failed sends. |
| 5. Finale | 30 s: the grump steals ornaments into his sack, she puts them back on the tree. At least 5 of 10 wins. | After 2 lost rounds, the third counts as a win even if lost. |
| The end | The grump in a Santa hat and a "Merry Christmas, [name]" card with the wish. | |

Progress is saved in the browser (localStorage); after closing, the game carries on from the start of the level she was on.
Sound is off by default (the button at the top right).
On a computer the game is drawn inside a phone frame; on a phone it fills the screen.

## Changing the texts and the difficulty

Every text (the grump's lines, the wish, the signature, labels) and every number (tries, times) is in the `CONFIG` object
at the top of the script in `index.html`. The wish and the signature are in `CONFIG.wish`.
Run `npm test` after a change: the tests read their values from `CONFIG`, so changing a number does not break them.

## Running it locally

```bash
npm install
npx playwright install chromium   # once
npm run serve                     # http://127.0.0.1:8080, PORT=... for another port
npm test                          # all tests (about 2 minutes), screenshots in tests/output/
```

`npm run serve` listens on 127.0.0.1 only, so the easiest way to play on a phone is the GitHub Pages address above.

## Publishing

A push to `main` runs `.github/workflows/pages.yml`: the tests first, then `index.html` and `assets/` are published to
GitHub Pages. One-time setup in the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Files

```
index.html                  the whole game: CSS and one script, CONFIG at the top
assets/grump/               the grump in five moods (SVG from the design)
assets/illustrations/       captcha icons, antlers, the badge, scenes (SVG from the design)
assets/fonts/               Fredoka and Nunito (SIL Open Font License)
docs/design/                the visual design handoff
docs/superpowers/           the game design and the implementation plan
tests/                      Playwright tests, tests/helpers/ (server and helpers)
```
