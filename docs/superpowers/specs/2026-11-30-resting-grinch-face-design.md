# Resting Grinch Face: design

Datum: 2026-11-30. Vizuální předloha: `docs/design/` (HANDOFF.md, screens, screenshots, assets, design-tokens.css).
Kde se tento dokument a HANDOFF.md liší, platí tento dokument.

## Proč a pro koho

Vtipný vánoční dárek pro kamarádku, která miluje Vánoce. Autor je nesnáší a ve hře vystupuje jako antivánoční
morous (karikatura autora), který jí sabotuje každý level. Ona Vánoce brání. Na konci morous uzná porážku a následuje
autorovo upřímné přání. Hraje se jednou nebo dvakrát na telefonu z odkazu, který jí autor pošle.

## Cíle

- Pět sabotovaných levelů: Gift, Question, Lights, Wish form, Finale. Před nimi úvod, za nimi závěr s přáním.
- **Otravné, ale vždy dohratelné.** Každý level má skrytou pojistku (po N pokusech nebo X sekundách morous unaveně
  povolí), takže se nikdo nezasekne.
- Všechny texty (hlášky, přání, názvy, popisky) a obtížnost (počty, časy) v jednom objektu `CONFIG` nahoře ve skriptu.
  Hlášky jsou ukázkové, autor si je přepíše.
- Postup přežije zavření prohlížeče.

## Ne-cíle

- Žádný backend, účty, žebříček, sdílení výsledků.
- Žádná známá hudba, žádné cizí postavy. Slovo „Grinch“ jen v názvu hry.
- Desktop není cílová platforma (musí fungovat, ale ladí se na telefon na výšku).

## Anti-cíle (selhání, i kdyby to technicky fungovalo)

- Hráčka se v nějakém levelu zasekne nebo neví, co dělat.
- Hra něco načítá z cizích webů nebo potřebuje build.
- Texty jsou rozeseté po kódu, takže je autor nedokáže přepsat.

## Omezení

- Jeden statický `index.html` (CSS + jeden skript) + `assets/` (SVG, fonty). Bez buildu a bez závislostí za běhu.
- GitHub Pages přes GitHub Actions: push do `main` spustí testy a pak publikuje `index.html` + `assets/`
  (workflow jako v Tobble). Jednorázově v repu: Settings → Pages → Source: GitHub Actions.
- `npm test` = Playwright testy, `npm run serve` = lokální hraní. Node ≥ 20, `playwright` jako jediná devDependency.
- Jazyk hry **angličtina**. Mobile-first, na výšku, dotyk, palcem jedné ruky.
- Fonty Fredoka a Nunito hostované v `assets/fonts/` (zkopírované z Tobble, OFL), ne z Google Fonts.

## Přístupy

1. **Jeden `index.html` s vanilla JS, obrazovky jako sekce, stav v jednom objektu** (zvoleno). Stejné jako Tobble,
   splňuje „žádný build, žádné závislosti“, autor se v tom vyzná.
2. Malý framework (Preact/Alpine) přibalený do `assets/`: pohodlnější šablony, ale přidává závislost a nic zásadního
   nepřináší pro sedm obrazovek.
3. Canvas/herní engine: zbytečné pro hru z tlačítek a SVG, horší přístupnost (skutečné `<button>`) a testovatelnost.

Jediný rozumný je 1; technika byla zadaná.

## Co rozhodl autor

- Hra v angličtině, texty z návrhu jsou výchozí znění.
- Jméno si hráčka zvolí sama v poli na úvodu („Dear [your name],“), použije se na závěrečné kartě.
- Morous se nemusí nijak jmenovat: bubliny **nemají štítek „THE GRUMP“** a texty ho nenazývají jménem.
- Pořadí levelů, mechaniky z původního zadání (viz níže), pojistky, `CONFIG`, localStorage, zvuky volitelné
  a výchozí vypnuté, žádná známá hudba.

## Obrazovky a chování

Číslování 1–7 odpovídá ukazateli postupu (řetěz 7 žárovek + pilulka `n/7`).
Morous má pět nálad (`assets/grump/grump-*.svg`): angry, smug, talking, defeated, santa.

### Společné

- Ukazatel postupu nahoře, vedle pilulky malé tlačítko zvuku (ikona, výchozí vypnuto).
- Bublina: kulatý avatar 76 px s aktuální náladou + krémová bublina, bez štítku. Hláška se mění při událostech
  (chyba, únik, krádež…). Když se 8 s nic nestalo, morous řekne náhodnou „nudnou“ hlášku daného levelu
  (`CONFIG.idleMs`).
- **Mezihra po levelu** (moje volba): avatar přepne na defeated, bublina řekne hlášku „prohry“ levelu, další žárovka
  v ukazateli se rozsvítí a objeví se tlačítko `Next`. Až pak další level.
- Rozvržení: šířka 100 %, max 430 px, výška `100dvh`, vystředěno. Žádný vodorovný posuv od 320 do 480 px.
  Dotykové cíle ≥ 56 px tam, kde to obrazovka dovolí. Skutečné `<button>`/`<input>` s popisky.
  `prefers-reduced-motion` vypne přelety a skoky (prvky se jen přesunou bez animace).

### 1. Intro (nálada angry)

- Titul, velký morous s odznakem „Christmas cancelled“, bublina pod ním s polem pro jméno:
  `Dear [your name],` / `Christmas is cancelled this year. I checked. Please do not press Start.`, tlačítko `Start`,
  popisek `Five sabotaged levels stand between you and Christmas.`
- Jméno se z URL nebere (rozhodl autor); pole je na začátku prázdné, po obnovení stránky se vyplní uloženým jménem.
- Prázdné jméno: první `Start` jen hláška a fokus do pole; druhý `Start` pustí dál a na konci se použije
  `CONFIG.fallbackName` („friend“). Jméno max 24 znaků, ořezané.

### 2. Gift (nálada smug)

- **Krabice:** 3 krabice v sobě (`CONFIG.gift.boxes`). Klepnutí otevře krabici, víko odletí, uvnitř je menší.
  Štítek `Boxes opened: n`.
- **Stuha:** nejmenší krabici drží stuha se 3 uzly (`knots`), každý se povolí po 4 klepnutích (`tapsPerKnot`).
  Po povolení uzlu ho morous s pravděpodobností `retieChance` znovu zatáhne, nejvýš `maxReties`× za level
  (= pojistka, uzlů nepřibývá donekonečna). Štítek `Knots left: n`.
- **Captcha:** vyjede karta `Select all the reindeer` / `Gift security check. Elves get nothing.`, mřížka 3×3:
  4 sobi + stromek, rukavice, dárek, hvězda a morous s parohy (`grump-smug` + `overlay-antlers`), ten není sob.
  Dlaždice jsou přepínače (zaškrtnutí jako v návrhu). `Verify` projde jen přesně se 4 soby; jinak hláška a zamíchání.
  **Pojistka:** po `captchaGiveUpAfter` = 3 špatných ověřeních morous povolí.

### 3. Question (nálada talking, při úniku smug)

- Karta `Question 1 of 1` / `Have you been good this year?`, tlačítka `No` a `Yes`, čárkovaný obrys původního místa
  `Yes`, štítek `Missed taps: n`, nápověda `Tip: the No button stays put.`
- `Yes` uskočí na náhodné místo v herní ploše, když se ho prst dotkne (`pointerdown`) nebo se k němu myš přiblíží.
  `No` nic neudělá, jen vyvolá další hlášku ze seznamu.
- **Pojistka:** po `escapesBeforeTired` = 8 únicích nebo po `tiredAfterMs` = 30 s se `Yes` unaví (zůstane stát,
  hláška) a jde zmáčknout.

### 4. Lights (nálada smug)

- Stromek ze `scene-lights-tree.svg`, 10 žárovek jako tlačítka na souřadnicích ze SVG. Na začátku
  `startDark` = 2 nesvítí. Štítek `Lit n / 10`, nápověda `Tap a dark bulb to screw it back in.`
- Klepnutí na zhasnutou ji zašroubuje a rozsvítí. **Každá oprava v tu chvíli zhasne jinou svítící** (morousova ruka
  ji vyšroubuje, krátká animace), takže počet svítících se opravou nezvedne. Je to záměrně „krtek“ jako útěk `Yes`:
  dokud morous nepovolí, vyhrát nejde, a to je ten vtip.
- **Pojistka = konec levelu:** po `fixesBeforeTired` = 8 opravách nebo po `tiredAfterMs` = 40 s se morous unaví,
  přestane sabotovat a řekne to. Hráčka pak opraví zbylé žárovky; výhra, když svítí všech 10.
- Moje volba (reviewer upozornil, že s jednou zhasnutou žárovkou a zpožděnou sabotáží by level vyhrálo první
  klepnutí). Řídím se původním zadáním „opravená žárovka → zhasne jiná“.

### 5. Wish form (nálada talking)

- Karta `Wish to Santa`, odznak `Form 24-B`.
- `Your wish`: povinné, 1–12 znaků (`wishMax`), pomocný text `12 characters max. Be brief.`, přesah = chyba.
- `Date of birth`: jeden posuvník přes všechny dny od 1. 1. 1900 po dnešek, výchozí 14 February 1931, popisky
  `1 Jan 1900` a `Today`. Pravidlo: hodnotou se musí pohnout (výchozí datum neprojde).
- `Password`: pole s tlačítkem Show. Pravidla se ukazují jako živý seznam se zaškrtnutím:
  `At least 8 characters`, `Must contain a reindeer` (slovo „reindeer“, bez ohledu na velikost písmen) a až po
  splnění těchto dvou se objeví třetí `Reindeer need numbers. Add a digit.` Pravidla jsou v `CONFIG` jako
  seznam {text, test}.
- `Send wish`: projde, jen když platí vše; chyby komentuje morous v bublině a pole zčervenají.
- **Pojistka:** po `giveUpAfterSubmits` = 4 neúspěšných odesláních morous formulář přijme.

### 6. Finale (nálada angry)

- `Time left` s ukazatelem a časem `0:30` → `0:00`, štítek `On the tree n / 10`, stromek
  (`scene-finale-tree.svg`) s 10 místy pro ozdoby, vpravo morous s pytlem (`scene-finale-sack.svg`).
  Nápověda `Drag ornaments out of his sack and back onto the tree.`
- Začíná se se všemi 10 ozdobami na stromku. Morous každých `stealEveryMs` (1600 ms, po polovině času 1200 ms)
  sundá náhodnou ozdobu, ta přeletí po oblouku do pytle.
- Hráčka ozdobu z pytle přetáhne na stromek, pustí se na nejbližší prázdné místo. Klepnutí na ozdobu v pytli ji
  vrátí taky (záloha pro přístupnost a pro rychlé hraní).
- Výhra: po `durationMs` = 30 s visí na stromku aspoň `winAtLeast` = 5 ozdob.
- Prohra: hláška a tlačítko `Try again`; další pokus je morous o `slowdownPerLoss` = 40 % pomalejší.
  **Pojistka:** po `giveUpAfterLosses` = 2 prohrách se morous další prohrou nechá porazit (level se počítá jako
  vyhraný).

### 7. The end (nálada santa, světlá varianta)

- Pozadí `--end-ground`, barevné konfety, velký morous s čepicí, tmavá bublina
  `Fine. You win. Christmas can stay. Tell no one I smiled.`
- Karta `Merry Christmas, [name]` + text přání + podpis z `CONFIG.wish`
  (výchozí podpis bez jména morouse: `Yours, the one who tried to cancel Christmas`).
- Malé tlačítko `Play again` smaže postup a vrátí na úvod.

## Vzhled (doplněno 2026-11-30 na přání autora: „hezčí, jako Tobble, a s rámečkem mobilu“)

- **Rámeček telefonu:** na obrazovce širší než 640 px a vyšší než 560 px je hra nakreslená uvnitř telefonu
  (tmavý rám, kulaté rohy, ostrůvek kamery, boční tlačítko), pod ním poznámka `CONFIG.deskNote`. Displej je 390 px
  široký a nejvýš 844 px vysoký; delší obrazovky se posouvají uvnitř rámečku, stránka ne. Na telefonu rámeček není.
- **Materiál jako v Tobble:** jemné tečky plsti na pozadí; krémové věci (bublina, karty, formulář, dlaždice) mají
  spodní hranu a měkký stín, takže „leží na stole“; závěrečná karta má prošitý okraj.
- **Sníh:** 22 vloček pomalu padá za obsahem; na závěru padají jako barevné konfety. S omezeným pohybem stojí.
- **Pohyb jen jako odpověď na akci:** morous poskočí a bublina se nadme, když promluví; špatná captcha a chybný
  formulář se zatřesou; číslo ve štítku cvakne; po útěku `Yes` zůstane obláček; po dokončení levelu vylétnou konfety
  a nová žárovka v řetězu pípne. Rozsvícené žárovky jemně dýchají.
- **Dárek:** balicí papír s puntíky a pruhy, mašle, stín a visačka `For <jméno>` (delší jména než
  `CONFIG.gift.tagMaxName` → `For you`). Pod stromky leží dva dárky.

## Postup a uložení

- `localStorage['rgf:save'] = { v: 1, name, step, muted }`, `step` 0–6. Ukládá se při startu levelu a při jeho
  dokončení. Po znovuotevření hra pokračuje **od začátku rozehraného levelu** (rozehraný stav uvnitř levelu se
  neukládá); hotová hra zůstane na závěru. Poškozený nebo cizí záznam se ignoruje. Když localStorage nejde, hra
  běží bez ukládání.

## Zvuky

- Přepínač vedle ukazatele postupu, výchozí vypnuto, volba se ukládá. Efekty jsou krátké tóny syntetizované přes
  Web Audio (klepnutí, úspěch, chyba, krádež, výhra): vlastní, žádné soubory, žádná hudba.

## CONFIG

Jeden objekt nahoře ve skriptu: `title`, `fallbackName`, `idleMs`, `wish { greeting, text, signature }`,
a pro každou obrazovku `quips` (úvodní hláška, hlášky k událostem jako seznamy, nudné hlášky, hláška porážky)
a čísla obtížnosti uvedená výše. Funkce v kódu na čísla a texty nesahají jinudy než přes `CONFIG`.

## Testy

Stejně jako Tobble: Node skripty s knihovnou `playwright` (Chromium), `tests/run-all.mjs`, statický server
`tests/helpers/serve.mjs`, screenshoty do `tests/output/` (gitignored). Viewport telefonu 390×844 s dotykem.

- Každý level jde dohrát poctivým hraním (správná captcha, chycení `Yes` po unavení, opravy žárovek po unavení,
  platný formulář, udržení ozdob). U Question a Lights je poctivá cesta zároveň pojistka (záměr).
- Každá pojistka funguje: captcha po 3 chybách, `Yes` po 8 únicích i po 30 s, světýlka po 8 opravách i po 40 s,
  formulář po 4 odesláních, finále po 2 prohrách. Čas se v testech posouvá přes Playwright `page.clock`,
  náhoda se v testech fixuje (`Math.random` nahrazený init skriptem), aby testy byly opakovatelné.
- Jméno: zadané jméno se objeví na závěrečné kartě; prázdné jméno → `fallbackName`.
- Celá hra od úvodu po konec, screenshot každé obrazovky a mezihry; obnovení stránky pokračuje na správném levelu.
- Telefon 320 px bez vodorovného posuvu; žádné chyby v konzoli; žádný požadavek mimo vlastní server.
- Skok na level v testu: test zapíše `rgf:save` do localStorage a načte stránku (žádný zvláštní testovací režim).

## Soubory

```
index.html                      hra: CSS, pak jeden skript (CONFIG nahoře)
assets/grump/*.svg              5 nálad (z návrhu)
assets/illustrations/*.svg      ikony captcha, parohy, odznak, scény (z návrhu)
assets/fonts/                   Fredoka + Nunito woff2 (latin, latin-ext) + OFL.txt (z Tobble)
docs/design/                    návrh (handoff) jako předloha
docs/superpowers/specs/         tento dokument
tests/                          run-all, testy levelů a průchodu, helpers/serve.mjs
.github/workflows/pages.yml     test → publikace
package.json, README.md, CLAUDE.md, .gitignore
```

## Nechávám na stavitelovi

- Přesné animace (víko krabice, skok `Yes`, šroubování, let ozdoby), pokud respektují reduced-motion.
- Další ukázkové hlášky ve stejném tónu (suchý, bručivý, nikdy zlý).
- Rozmístění dlaždic captcha, pozice úniků `Yes` (vždy celé v herní ploše, ne pod prstem).
- Struktura skriptu a pomocné funkce.
