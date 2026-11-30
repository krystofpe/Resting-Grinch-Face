# Resting Grinch Face: podklady pro implementaci

Tohle je zadání pro Claude Code. Balíček obsahuje statický návrh sedmi obrazovek vánoční mobilní mini hry, postavu ve všech náladách a popis chování jednotlivých levelů. Hru je potřeba podle něj naprogramovat.

Návrh na plátně: https://claude.ai/artifact/1Sy1rY4ztgQrixaHBDKoVN

## Jak začít

Do Claude Code stačí napsat například:

> Přečti HANDOFF.md a implementuj hru podle něj. Obrazovky ve `screens/` a `screenshots/` jsou závazná vizuální předloha, SVG z `assets/` použij přímo. Kde zadání říká „předpoklad“, zeptej se mě, než to natvrdo zadrátuješ.

## Koncept

- Hra je vtipný dárek pro kamarádku, která miluje Vánoce. Autor je nesnáší a ve hře vystupuje jako **the Grump**, antivánoční padouch, který jí sabotuje každý level. Ona Vánoce brání. Na konci Grump neochotně uzná porážku a následuje upřímné přání.
- Jazyk hry je **angličtina**. Texty v tomto dokumentu uvedené anglicky jsou finální znění z návrhu.
- Mobile-first, na výšku, ovládání palcem. Nasazení na GitHub Pages, tedy statický web bez backendu.
- Inspirací je autorova hra Tobble (github.com/krystofpe/Tobble).
- Grump je původní postava, karikatura autora. Nesmí připomínat Grinche ani jinou existující postavu. Slovo „Grinch“ se objevuje jen v názvu hry.

## Obsah balíčku

| Cesta | Co to je |
| --- | --- |
| `HANDOFF.md` | Tento dokument. |
| `design-tokens.css` | Barvy, písma, rádiusy a rozměry jako CSS proměnné. |
| `screens/*.html` | Sedm obrazovek jako samostatné statické HTML (390×844, inline styly). Slouží jako předloha rozvržení a zdroj přesných hodnot. Nejsou interaktivní. |
| `screenshots/*.png` | Tytéž obrazovky vykreslené se správnými písmy (2×) a přehled pěti nálad Grumpa. |
| `assets/grump/grump-*.svg` | Grump v pěti náladách, každá jako samostatné SVG 200×200. |
| `assets/illustrations/*.svg` | Ikony captcha, parohy, odznak „Vánoce zrušeny“, scény (krabice, stromek se světýlky, stromek s ozdobami, pytel) a ukazatel postupu pro kroky 1 až 7. |

Scény v `assets/illustrations/scene-*.svg` jsou statická předloha. Prvky, se kterými se hraje (krabice, žárovky, ozdoby), je potřeba vykreslit jako samostatné elementy; pozice a tvary si vezmi ze souřadnic v těch SVG.

## Vizuální styl

Útulný, kreslený a hravý: měkké tvary, oblé písmo, teplé barvy, ploché výplně bez přechodů a bez emoji. Všechny hodnoty jsou v `design-tokens.css`.

- **Písma:** Fredoka (nadpisy, tlačítka, čísla, štítky) a Nunito (texty), obojí z Google Fonts.
- **Barvy:** tmavě zelené pozadí `#163A30`, krémové karty a bubliny `#FFF6E5`, brusinková `#BF392B` pro hlavní akci, zlatá `#F4B942` pro světla, postup a čas. Grumpova mikina je šedomodrá `#7586AD`, schválně jediný studený tón.
- **Závěrečná obrazovka** se jako jediná přepne do světlé varianty (pozadí `#FFF1D6`): Vánoce vyhrály, světla svítí.
- **Tvary:** karty rádius 28, bubliny 22, tlačítka 20, pole 14, pilulky 999. Hlavní tlačítko má spodní hranu `0 6px 0 #8E2419`.
- **Pozadí:** drobné tečky sněhu v nízké průhlednosti (na konci barevné konfety).

## Společné prvky na každé obrazovce

- **Ukazatel postupu:** řetěz sedmi žárovek nahoře a pilulka `n/7`. Hotové kroky svítí zlatě, aktuální má navíc kroužek, budoucí jsou tmavé. Hotové stavy jsou v `assets/illustrations/progress-N-of-7.svg`.
- **Bublina s hláškou Grumpa:** kulatý avatar 76 px s aktuální náladou, vedle krémová bublina se štítkem `THE GRUMP`. Na úvodu a na konci je Grump velký a bublina je pod ním s ocáskem nahoru, bez avataru.
- **Hlavní tlačítko:** brusinkové, přes celou šířku, výška 56 až 64 px.
- **Stavový štítek** (např. `Lit 8 / 10`) a **nápověda** jedním řádkem dole.

## Grump: pět nálad

| Nálada | Soubor | Kdy ji použít |
| --- | --- | --- |
| angry | `grump-angry.svg` | Úvod a finále, výchozí výraz. |
| smug | `grump-smug.svg` | Dárek a světýlka, kdykoli mu vyjde nějaká schválnost. |
| talking | `grump-talking.svg` | Bubliny, ve kterých něco říká nebo vysvětluje. |
| defeated | `grump-defeated.svg` | Krátce po každém levelu, který hráčka zvládne. V návrhu obrazovek se neobjevuje, je jen v přehledu nálad. |
| santa | `grump-santa.svg` | Závěr: neochotný úsměv se santovskou čepicí. |

## Obrazovky

U každé obrazovky je zvlášť uvedeno, co plyne z původního zadání a co je můj předpoklad, který je potřeba s autorem potvrdit nebo doladit (počty, časy, podmínky výhry).

### 1. Intro (`01-intro`)

- **Nálada:** angry.
- **Texty:** titul `Resting Grinch Face`; bublina `Dear [pole pro jméno],` a `Christmas is cancelled this year. I checked. Please do not press Start.`; zástupný text pole `your name`; tlačítko `Start`; popisek `Five sabotaged levels stand between you and Christmas.`
- **Ze zadání:** oslovení jménem, Grump oznamuje, že Vánoce letos nebudou, tlačítko Start. Jméno si volí hráčka sama.
- **Předpoklad:** Start pustí dál až po vyplnění jména. Jméno se uloží a použije na závěrečné obrazovce.

### 2. Gift (`02-gift`)

- **Nálada:** smug.
- **Texty:** bublina `A present for you. I wrapped it myself. Thoroughly.`; štítky `Boxes opened: 2` a `Knots left: 3`; captcha `Select all the reindeer`, `Gift security check. Elves get nothing.`, tlačítko `Verify`.
- **Ze zadání:** krabice v krabici, zauzlená stuha, captcha „vyber všechny soby“.
- **Předpoklad:** klepnutí otevře krabici a uvnitř je další, menší. Poslední krabici drží zauzlená stuha, uzly se povolují opakovaným klepáním nebo tažením. Teprve pak vyjede captcha. V mřížce 3×3 jsou čtyři sobi a pět návnad (stromek, rukavice, dárek, hvězda, Grump s parohy). Grump s parohy se jako sob nepočítá. `Verify` pustí dál jen při správném výběru.

### 3. Question (`03-question`)

- **Nálada:** talking, při úniku tlačítka smug.
- **Texty:** bublina `One question. Answer honestly. I have all day.`; karta `Question 1 of 1` a `Have you been good this year?`; tlačítka `No` a `Yes`; štítek `Missed taps: 7`; nápověda `Tip from the Grump: the No button stays put.`
- **Ze zadání:** otázka „Byla jsi letos hodná?“ s tlačítkem Ano, které utíká.
- **Předpoklad:** `Yes` uskočí na náhodné místo v dolní části obrazovky, kdykoli se k němu přiblíží prst. Čárkovaný obrys ukazuje jeho původní místo. Po několika pokusech (např. 8) se unaví a dá se chytit. `No` nic neudělá, Grump jen pronese hlášku.

### 4. Lights (`04-lights`)

- **Nálada:** smug.
- **Texty:** bublina `One bulb is out. I would help, but my hands are busy.`; štítek `Lit 8 / 10`; nápověda `Tap a dark bulb to screw it back in.`
- **Ze zadání:** řetěz žárovek na stromku, jedna nesvítí, Grump vyšroubovává další.
- **Předpoklad:** žárovek je 10. Klepnutí na zhasnutou ji zašroubuje a rozsvítí. Grumpova ruka každé 2 až 3 s vyšroubuje další. Výhra, když svítí všech 10 najednou.

### 5. Wish form (`05-wish-form`)

- **Nálada:** talking.
- **Texty:** bublina `No form, no presents. Santa loves paperwork.`; nadpis `Wish to Santa`, odznak `Form 24-B`; pole `Your wish` (zástupný text `One wish only`, pomocný text `12 characters max. Be brief.`); pole `Date of birth` (hodnota ve tvaru `14 February 1931`, krajní popisky `1 Jan 1900` a `Today`); pole `Password` s pravidly `At least 8 characters` a `Must contain a reindeer`; tlačítko `Send wish`.
- **Ze zadání:** přání Ježíškovi s absurdními poli, datum narození posuvníkem, heslo musí obsahovat soba.
- **Předpoklad:** datum je jediný posuvník přes všechny dny od 1. 1. 1900 po dnešek, takže se trefuje špatně. Limit 12 znaků u přání. Heslo projde, jen když obsahuje slovo `reindeer`. `Send wish` pustí dál až po splnění všech pravidel, chyby Grump komentuje v bublině.

### 6. Finale (`06-finale`)

- **Nálada:** angry.
- **Texty:** bublina `Ornaments are a privilege, not a right. These are mine now.`; `Time left` a čas ve tvaru `0:21`; štítek `On the tree 7 / 10`; nápověda `Drag ornaments out of his sack and back onto the tree.`
- **Ze zadání:** Grump krade ozdoby ze stromku, hráčka je vrací, ukazatel zbývajícího času.
- **Předpoklad:** ozdob je 10, čas 30 s. Grump v intervalech sundává ozdoby a hází je do pytle (letí po čárkovaném oblouku). Hráčka je tahá z pytle zpět na prázdná místa (čárkované kroužky). Výhra, když po vypršení času visí na stromku dost ozdob; přesnou hranici je potřeba určit.

### 7. The end (`07-the-end`)

- **Nálada:** santa.
- **Texty:** bublina `Fine. You win. Christmas can stay. Tell no one I smiled.`; karta `Merry Christmas, [NAME]`, kde `[NAME]` je jméno zadané na úvodu.
- **Přání v kartě (návrh, autor ho může přepsat):** `You beat every trap I set, so Christmas is clearly safe in your hands. I hope yours is warm, loud and full of the people you love. Thank you for putting up with me.` Podpis `Your favourite Grump`.
- **Ze zadání:** poražený Grump s čepicí a prostor pro osobní přání autora.
- **Poznámka k implementaci:** text přání a podpis drž na jednom snadno upravitelném místě.

## Rozvržení a ovládání

- Návrh je kreslený pro 390×844. Implementace má být plynulá: šířka 100 %, rozumné maximum kolem 430 px, výška celé okno, na větších obrazovkách vystředit.
- Horní odsazení 52 px v návrhu zastupuje bezpečnou zónu telefonu. Stavový řádek se nekreslí.
- Dotykové cíle mají aspoň 56 px. Hlavní ovládání je ve spodních dvou třetinách obrazovky, aby šlo hrát palcem jedné ruky.
- Ovládací prvky jsou skutečné `<button>` a `<input>` s popisky. Animace respektují `prefers-reduced-motion`.

## Co návrh neřeší

Návrh obsahuje jen sedm statických obrazovek. Při implementaci je potřeba doplnit a s autorem odsouhlasit:

- přechody mezi levely a stav „level splněn“ (nabízí se nálada defeated a krátká hláška),
- další hlášky Grumpa (chyby ve formuláři, špatná captcha, klepnutí na `No`, reakce na výhru), psané ve stejném tónu,
- animace (útěk tlačítka, šroubování žárovky, let ozdoby do pytle) a případné zvuky,
- co se stane při prohře ve finále (nejspíš opakování levelu),
- zda si hra pamatuje jméno a postup po obnovení stránky.
