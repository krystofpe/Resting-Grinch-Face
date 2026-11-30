# Resting Grinch Face Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vánoční mobilní mini hra (úvod, 5 sabotovaných levelů, závěr s přáním) jako jeden statický `index.html` + `assets/`, otestovaná Playwrightem a publikovaná na GitHub Pages.

**Architecture:** Jeden `index.html`: CSS (tokeny z `docs/design/design-tokens.css`), pak jeden skript s `CONFIG` nahoře. Obrazovky se vykreslují do `#app` funkcí `go(step)`; každý level je objekt `LEVELS[id].mount(root, api) → cleanup`. Stav `{ name, step, muted }` v localStorage. Testy jsou Node skripty s knihovnou `playwright` jako v Tobble.

**Tech Stack:** HTML/CSS/vanilla JS (ES2022), SVG, Web Audio; Node ≥ 20, `playwright` 1.63.0 (Chromium); GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-11-30-resting-grinch-face-design.md` (vizuál: `docs/design/`, předloha Tobble: `../Tobble`).

## Global Constraints

- Bez buildu, bez závislostí za běhu, žádný požadavek mimo vlastní origin (fonty v `assets/fonts/`).
- Texty hry anglicky; všechny texty a čísla obtížnosti jen v `CONFIG` nahoře ve skriptu.
- Bubliny bez štítku „THE GRUMP“, morous se nikde nejmenuje; „Grinch“ jen v titulu. Žádné emoji.
- Barvy, písma, rádiusy jen z `design-tokens.css` (zkopírované do `:root`).
- Šířka 100 %, max 430 px, výška `100dvh`, vystředěno; bez vodorovného posuvu 320–480 px; dotykové cíle ≥ 56 px, kde to jde; skutečné `<button>`/`<input>` s popisky; `prefers-reduced-motion` = bez přeletů.
- `localStorage['rgf:save'] = { v: 1, name, step, muted }`, `step` 0–6; bez localStorage hra běží bez ukládání.
- Zvuky výchozí vypnuté, jen syntetizované přes Web Audio.
- Všechny texty se vkládají přes `textContent`; `innerHTML` jen pro pevné SVG z tohoto souboru.
- `npm test` spustí všechny testy, `npm run serve` = http://127.0.0.1:8080; screenshoty do `tests/output/` (gitignored).

## Review Focus

1. Dvojité klepnutí na `Next`/`Start`/`Verify` přeskočí level nebo spustí akci dvakrát → má se stát jednou (test v Task 1 a 7).
2. Poškozený nebo cizí `rgf:save` (nevalidní JSON, `step` 99, `v` 2) a vyhazující localStorage → hra začne úvodem a běží (test v Task 1).
3. Nízký telefon 375×667: hlavní ovládání každé obrazovky je dosažitelné (bez posuvu nebo svislým posuvem) a nic nepřetéká do strany (test v Task 7).
4. Odchod z karty ve finále (`visibilitychange` → hidden) nechá morouse vykrást stromek → časovač i krádeže se pozastaví (test v Task 6).
5. Dlouhé jméno (24 znaků bez mezer) rozbije závěrečnou kartu → zalomí se, bez vodorovného přetečení (test v Task 7).

---

### Task 1: Kostra, úvod, uložení, server, CI

**Files:**
- Create: `index.html`, `assets/grump/*.svg`, `assets/illustrations/*.svg` (z `docs/design/assets/`), `assets/fonts/*` (z `../Tobble/assets/fonts/`), `package.json`, `.gitignore`, `tests/helpers/serve.mjs`, `tests/helpers/game.mjs`, `tests/run-all.mjs`, `tests/intro.test.mjs`, `.github/workflows/pages.yml`

**Interfaces:**
- Produces (index.html): `CONFIG`; `STEPS = ['intro','gift','question','lights','form','finale','end']`; `state = { name, step, muted }`; `load()`, `save()`; `go(step: number)`; `say(text: string, mood: 'angry'|'smug'|'talking'|'defeated'|'santa')`; `pick(list: string[]) → string` (náhodná hláška, neopakuje poslední); `api = { say, done(), sound(name) }` předávané levelům; `LEVELS[id] = { mood, mount(root: HTMLElement, api) → cleanup() }`; DOM: `#app[data-screen=<id>]`, `.bubble p` text hlášky, `.avatar[data-mood]`, `.progress[data-step]`.
- Produces (tests/helpers/game.mjs): `open(browser, { step = 0, name = '', seed = 1, clock = false, reducedMotion = 'reduce', viewport = {width:390,height:844} }) → { page, errors, requests }` (zapíše `rgf:save` a nahradí `Math.random` mulberry32(seed) přes `addInitScript`; `clock: true` zavolá `page.clock.install()` před `goto`); `bubble(page) → string`; `shot(name) → path`; `noHScroll(page) → boolean`; `finishInterlude(page)` (klikne `Next`).
- Produces (serve.mjs): `serve({ port = 0 }) → { url, close }` jako v Tobble, bez Supabase částí; typy `.svg .woff2 .txt`.

- [ ] **Step 1: Zkopíruj assets, napiš package.json (`serve`, `test`, devDependency `playwright@1.63.0`), .gitignore (`node_modules/`, `tests/output/`, `.DS_Store`), serve.mjs, run-all.mjs, pages.yml (kopie Tobble workflow), `npm install`**
- [ ] **Step 2: Napiš `tests/intro.test.mjs`** — asserty:
  - úvod: `data-screen="intro"`, titul obsahuje `Resting` a `Grinch Face`, bublina obsahuje `Christmas is cancelled this year`, žádný text `THE GRUMP` v `#app`.
  - jméno: vyplnit `Petra`, `Start` → `data-screen="gift"`, `rgf:save` má `{ v:1, name:'Petra', step:1 }`.
  - prázdné jméno: první `Start` zůstane na úvodu a bublina = `CONFIG.intro.noName`, input má fokus; druhý `Start` → `gift`, uložené `name: ''`.
  - dvojklik na `Start` → `step` je 1, ne 2.
  - reload na `step: 3` → `data-screen="lights"`; `rgf:save` = `'{oops'` / `{v:1,step:99}` / `{v:2,step:3}` → úvod bez chyb v konzoli; localStorage vyhazuje (init skript přepíše `Storage.prototype.getItem/setItem` na throw) → úvod, `Start` funguje.
  - 320×640: `noHScroll` true; žádný request mimo `127.0.0.1`; žádná chyba v konzoli; screenshot `01-intro.png`.
- [ ] **Step 3: `npm test` → FAIL (index.html chybí)**
- [ ] **Step 4: Implementuj `index.html`: tokeny, @font-face (4 woff2 z Tobble, `preload`), sněhové tečky, ukazatel postupu (7 žárovek inline SVG podle `screens/01-intro.html`), bublinu s avatarem, úvod (velký morous angry + odznak, bublina s ocáskem nahoru a polem `Dear [input],`), `load/save/go/say`, prázdné levely 2–6 jako zástupné obrazovky s tlačítkem, `end` zatím prázdný**
- [ ] **Step 5: `npm test` → PASS; podívej se na `tests/output/01-intro.png` proti `docs/design/screenshots/01-intro.png`**
- [ ] **Step 6: Commit** `Game shell: intro, progress, save, tests, Pages workflow`

### Task 2: Gift (krabice, uzly, captcha)

**Files:** Modify `index.html` (CONFIG.gift, LEVELS.gift); Create `tests/gift.test.mjs`

**Interfaces:**
- Consumes: `open`, `bubble`, `shot`, `finishInterlude`, `LEVELS`, `api`.
- Produces DOM: `.gift[data-phase="boxes"|"knots"|"captcha"]`, `button.box` (aktuální krabice), `button.knot`, chips `.chip-boxes`, `.chip-knots`, captcha `button.tile[data-kind]` (`reindeer|tree|mitten|gift|star|grump`) s `aria-pressed`, `button.verify`; po dokončení mezihra `.interlude` s `button.next`.
- CONFIG.gift: `{ boxes: 3, knots: 3, tapsPerKnot: 4, retieChance: 0.35, maxReties: 2, reindeer: 4, captchaGiveUpAfter: 3, quips: {...} }`.

- [ ] **Step 1: Napiš testy:**
  - `honest`: 3× klik `.box` → `phase=knots`, chip `Knots left: 3`; klikej `.knot` dokud `phase` není `captcha` (nejvýš `knots*tapsPerKnot*(1+maxReties)` + rezerva klepnutí, jinak fail = pojistka uzlů); vyber všechny `[data-kind=reindeer]` (4) → `Verify` → `.interlude`, avatar `data-mood="defeated"`; screenshot `02-gift.png` (ve fázi captcha s 2 vybranými) a `02-gift-done.png`.
  - `captcha wrong reshuffles`: vyber 3 sobi + `grump` → Verify → stále captcha, bublina změněná, pořadí `data-kind` jiné, nic nevybráno.
  - `captcha fuse`: 3× Verify bez výběru → `.interlude`.
- [ ] **Step 2: `node tests/gift.test.mjs` → FAIL**
- [ ] **Step 3: Implementuj level podle `screens/02-gift.html` (krabice dle `scene-gift-boxes.svg`, captcha karta zespodu, dlaždice s ikonami `icon-*.svg`, morous s parohy = `grump-smug.svg` + `overlay-antlers.svg`)**
- [ ] **Step 4: Test → PASS, porovnej screenshot s návrhem**
- [ ] **Step 5: Commit** `Gift level: nested boxes, knots and the reindeer captcha`

### Task 3: Question (utíkající Yes)

**Files:** Modify `index.html`; Create `tests/question.test.mjs`

**Interfaces:**
- Produces DOM: `.question`, `button.yes[data-tired="0|1"]`, `button.no`, `.chip-missed` (`Missed taps: n`), `.arena` (herní plocha).
- CONFIG.question: `{ escapesBeforeTired: 8, tiredAfterMs: 30000, quips: { intro, no: [...], escape: [...], tired, idle: [...], defeated } }`.

- [ ] **Step 1: Napiš testy:**
  - `escape`: `page.tap('.yes')` (kontext `hasTouch`) → stále `question`, `Missed taps: 1`, bounding box `.yes` se změnil a leží celý uvnitř `.arena`.
  - `no`: klik `.no` 2× → bublina se změní a pokaždé je ze seznamu `CONFIG.question.quips.no`; obrazovka pořád `question`.
  - `fuse by count`: 8× tap `.yes` → `data-tired="1"`, bublina = `quips.tired`; další tap → `.interlude`; screenshot `03-question.png` (po 3 únicích).
  - `fuse by time` (`clock: true`): `page.clock.runFor(30000)` → `data-tired="1"`; tap → `.interlude`.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implementuj podle `screens/03-question.html`: únik na `pointerdown` (preventDefault, aby se nespustil click) a na `pointermove` myši do 60 px; nové místo náhodně v `.arena`, ne pod posledním bodem dotyku; čárkovaný obrys původního místa**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Question level: the Yes button that runs away until it is tired`

### Task 4: Lights (oprava zhasne jinou)

**Files:** Modify `index.html`; Create `tests/lights.test.mjs`

**Interfaces:**
- Produces DOM: `.lights[data-tired="0|1"]`, `button.bulb[data-lit="0|1"]` ×10 (pozice z `scene-lights-tree.svg`), `.chip-lit` (`Lit n / 10`).
- CONFIG.lights: `{ bulbs: 10, startDark: 2, fixesBeforeTired: 8, tiredAfterMs: 40000, quips: {...} }`.

- [ ] **Step 1: Napiš testy:**
  - `sabotage`: start `Lit 8 / 10`; klik na zhasnutou → ta má `data-lit=1`, počet svítících stále 8, jiná zhasla.
  - `fuse by count`: opakuj klik na první zhasnutou; po 8. opravě `data-tired=1` a bublina = `quips.tired`; dooprav zbytek → `Lit 10 / 10` → `.interlude`; screenshot `04-lights.png`.
  - `fuse by time` (`clock: true`): `runFor(40000)` → `data-tired=1`; oprav 2 → `.interlude`.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implementuj podle `screens/04-lights.html`; sabotáž se provede synchronně při opravě (stav), animace ruky je jen vizuál**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Lights level: every fixed bulb puts another one out`

### Task 5: Wish form

**Files:** Modify `index.html`; Create `tests/form.test.mjs`

**Interfaces:**
- Produces DOM: `form.wish-form` s `#wish`, `#dob` (range, hodnota = počet dní od 1900-01-01), `.dob-value` (např. `14 February 1931`), `#password`, `button.show-password`, `ul.rules li[data-ok="0|1"]`, `button.send` (type=submit).
- CONFIG.form: `{ wishMax: 12, dobStart: '1900-01-01', dobDefault: '1931-02-14', giveUpAfterSubmits: 4, passwordRules: [{ text, test(pw) }...], revealAfter: 2, quips: { intro, errors: { wish, wishLong, dob, password }, giveUp, idle, defeated } }`; pravidla: `pw.length >= 8`, `/reindeer/i`, `/\d/` (třetí se zobrazí až po splnění prvních dvou).

- [ ] **Step 1: Napiš testy:**
  - `rules live`: heslo `abc` → 2 pravidla, obě `data-ok=0`; `myreindeer` → 3 pravidla, první dvě ok, třetí ne; `myreindeer7` → všechna ok.
  - `honest`: wish `Snow`, posuň `#dob` (`fill` na jiné číslo, `.dob-value` se změní), heslo `myreindeer7` → `Send wish` → `.interlude`; screenshot `05-form.png` (s chybou hesla jako v návrhu).
  - `errors`: prázdný formulář → `Send` → zůstává, bublina = `quips.errors.wish`, `#wish` má `aria-invalid=true`; wish 13 znaků → chyba `wishLong`; neposunutý dob → chyba `dob`.
  - `fuse`: 4× `Send` s prázdným formulářem → `.interlude`, bublina před tím `quips.giveUp`.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implementuj podle `screens/05-wish-form.html`; datum formátuj `D Month YYYY` (anglické měsíce v CONFIG), `max` posuvníku = dnešek**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Wish form: twelve characters, a slider birthday and a reindeer password`

### Task 6: Finale (ozdoby, 30 s)

**Files:** Modify `index.html`; Create `tests/finale.test.mjs`

**Interfaces:**
- Produces DOM: `.finale[data-state="playing"|"lost"|"won"]`, `.slot[data-filled="0|1"]` ×10 (pozice z `scene-finale-tree.svg`), `button.ornament.in-sack`, `.time-left` (`0:30`), `.time-bar`, `.chip-tree` (`On the tree n / 10`), `button.retry`.
- CONFIG.finale: `{ ornaments: 10, durationMs: 30000, stealEveryMs: 1600, stealEveryLateMs: 1200, winAtLeast: 5, slowdownPerLoss: 0.4, giveUpAfterLosses: 2, quips: { intro, steal: [...], returned: [...], lost, giveUp, idle, defeated } }`.
- Časování přes `setTimeout`/`performance.now` (aby šlo `page.clock`).

- [ ] **Step 1: Napiš testy (`clock: true`):**
  - `steal`: `runFor(1700)` → `On the tree 9 / 10`, 1 ozdoba v pytli.
  - `return by tap`: klik na ozdobu v pytli → `10 / 10`.
  - `return by drag`: `runFor(1700)`, `mouse.down` na ozdobu v pytli, `move` na prázdný `.slot`, `up` → slot `data-filled=1`.
  - `win`: smyčka `runFor(500)` + vracení všeho z pytle do 30 s → `data-state=won` → `.interlude`; screenshot `06-finale.png` uprostřed hry.
  - `lose and fuse`: nic nevracej, `runFor(30000)` → `lost`, `.retry`; `retry` → interval krádeže = 1600×1.4 (krádež až po 2240 ms); 2. prohra → `retry` → 3. prohra se počítá jako výhra: `.interlude`, předtím bublina `quips.giveUp`.
  - `pause when hidden`: `visibilitychange` s `document.hidden=true` (přepsáním `document.visibilityState` v testu) → `runFor(5000)` → čas i počet ozdob beze změny.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implementuj podle `screens/06-finale.html`: Pointer Events s `setPointerCapture`, při puštění nejbližší prázdný slot do 80 px, jinak zpět do pytle; klepnutí (posun < 8 px) vrátí na náhodný prázdný slot; let do pytle po oblouku (CSS transform, bez animace při reduced-motion)**
- [ ] **Step 4: Test → PASS**
- [ ] **Step 5: Commit** `Finale: keep the ornaments on the tree for thirty seconds`

### Task 7: Závěr, mezihry, zvuk, celý průchod, dokumentace

**Files:** Modify `index.html` (CONFIG.end, CONFIG.wish, závěrečná obrazovka, zvuk); Create `tests/flow.test.mjs`, `README.md` (přepsat), `CLAUDE.md`

**Interfaces:**
- Produces DOM: `#app[data-screen="end"]` se světlým pozadím, `.wish-card h2` (`Merry Christmas, <name>`), `.wish-text`, `.signature`, `button.again`, `button.sound[aria-pressed]`.
- CONFIG.wish: `{ greeting: 'Merry Christmas, ', text: 'You beat every trap I set, …', signature: 'Yours, the one who tried to cancel Christmas' }`, `CONFIG.fallbackName: 'friend'`.

- [ ] **Step 1: Napiš `tests/flow.test.mjs`:**
  - celý průchod s pohybem (`reducedMotion: 'no-preference'`, dotyk, 390×844) od úvodu se jménem `Petra` přes všech 5 levelů (pomocné funkce `playGift/playQuestion/...` přesunuté do `tests/helpers/game.mjs` a použité i v testech levelů) → `data-screen=end`, nadpis `Merry Christmas, Petra`, avatar `santa`, ukazatel `7/7`; screenshot každé obrazovky a jedné mezihry `00-…` až `07-end.png`.
  - reload na závěru → stále `end`; `Play again` → úvod, `rgf:save` smazaný/`step 0`.
  - prázdné jméno → `Merry Christmas, friend`.
  - 24znakové jméno bez mezer → `noHScroll` na závěru.
  - dvojklik `Next` v mezihře → posun jen o jeden krok.
  - 375×667: na každé obrazovce je hlavní tlačítko po `scrollIntoViewIfNeeded` viditelné a `noHScroll`.
  - zvuk: `button.sound` výchozí `aria-pressed=false`; klik → `true` a uloženo `muted:false`; po reloadu zůstává.
  - žádná chyba v konzoli, žádný request mimo vlastní server během celé hry.
- [ ] **Step 2: Test → FAIL**
- [ ] **Step 3: Implementuj závěr podle `screens/07-the-end.html` (konfety, tmavá bublina s ocáskem nahoru, karta s čárkovaným okrajem), mezihru (defeated + `quips.defeated` + `Next`), zvuky (`sound(name)`: `tap|good|bad|steal|win`, OscillatorNode, nic nehraje, když `muted`), idle hlášky po `CONFIG.idleMs`**
- [ ] **Step 4: `npm test` → vše PASS; projdi všechny screenshoty proti `docs/design/screenshots/`**
- [ ] **Step 5: README (co to je, jak hrát lokálně, jak upravit texty v CONFIG, jednorázové zapnutí Pages) a CLAUDE.md (pravidla hry a design jako v Tobble)**
- [ ] **Step 6: Commit** `The end card, interludes, sound toggle and a full playthrough test`
