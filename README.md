# Resting Grinch Face

Vánoční mini hra do mobilu jako dárek. Antivánoční morous sabotuje pět levelů, hráčka brání Vánoce a na konci dostane přání.
Hra je anglicky, hraje se na výšku palcem a je otravná, ale vždycky dohratelná: každý level má skrytou pojistku.

| Krok | Co se děje | Pojistka |
| --- | --- | --- |
| Intro | Hráčka napíše své jméno („Dear ___,“) a stiskne Start. | Prázdné jméno: první Start jen hláška, druhý pustí dál. |
| 1. Gift | Krabice v krabici, stuha s uzly, které morous znovu zatahuje, captcha „Select all the reindeer“. | Uzly nejvýš 2× znovu, captcha povolí po 3 chybách. |
| 2. Question | „Have you been good this year?“ Tlačítko Yes utíká. | Po 8 únicích nebo 30 s se Yes unaví. |
| 3. Lights | Každá opravená žárovka zhasne jinou. | Po 8 opravách nebo 40 s morous přestane. |
| 4. Wish form | Přání max 12 znaků, datum narození jedním posuvníkem, heslo se sobem. | Po 4 neúspěšných odesláních formulář přijme. |
| 5. Finale | 30 s: morous krade ozdoby do pytle, hráčka je vrací na stromek. Výhra = aspoň 5 z 10. | Po 2 prohrách se třetí prohra počítá jako výhra. |
| The end | Morous s čepicí a karta „Merry Christmas, [jméno]“ s přáním. | |

Postup se ukládá do prohlížeče (localStorage), po zavření hra pokračuje od začátku rozehraného levelu. Zvuky jsou ve výchozím stavu vypnuté (tlačítko vpravo nahoře).
Na počítači se hra kreslí uvnitř rámečku telefonu, na telefonu zabírá celou obrazovku.

## Úprava textů a obtížnosti

Všechny texty (hlášky, přání, podpis, popisky) a čísla (počty pokusů, časy) jsou v objektu `CONFIG` na začátku skriptu v `index.html`.
Přání a podpis jsou v `CONFIG.wish`. Po úpravě spusť `npm test`: testy čtou hodnoty z `CONFIG`, takže změna čísla je nerozbije.

## Lokálně

```bash
npm install
npx playwright install chromium   # jednou
npm run serve                     # http://127.0.0.1:8080, PORT=... pro jiný port
npm test                          # všechny testy (asi 1 minuta), screenshoty v tests/output/
```

`npm run serve` poslouchá jen na 127.0.0.1, na telefonu se tedy nejsnáz hraje z GitHub Pages.

## Publikace

Push do `main` spustí `.github/workflows/pages.yml`: nejdřív testy, pak se `index.html` a `assets/` publikují na GitHub Pages.
Jednorázově v repu: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
Adresa pak bude `https://krystofpe.github.io/Resting-Grinch-Face/`.

## Soubory

```
index.html                  celá hra: CSS a jeden skript, CONFIG nahoře
assets/grump/               morous v pěti náladách (SVG z návrhu)
assets/illustrations/       ikony captcha, parohy, odznak, scény (SVG z návrhu)
assets/fonts/               Fredoka a Nunito (SIL Open Font License)
docs/design/                vizuální návrh (handoff)
docs/superpowers/           design hry a implementační plán
tests/                      Playwright testy, tests/helpers/ (server a pomocné funkce)
```
