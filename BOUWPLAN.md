# Fernrow – bouwplan

Dit is het technische plan voor de eerste versie van Fernrow. Werk het af in de volgorde van de mijlpalen (M0 tot en met M12). Lees eerst `CLAUDE.md` voor de werkafspraken.

## 1. Wat we bouwen

Een rustige blokpuzzelgame die eerst als website draait en daarna als app (Android en iPhone, via Capacitor).

- Raster van 8 bij 8 vakjes.
- Onderin staan steeds 3 blokjes. Draaien kan niet.
- Je sleept een blokje op het raster. Een volle rij of kolom verdwijnt.
- Past geen enkel blokje meer, dan is het potje voorbij.
- Eigen twists: zaadjes, bloeiknoppen, één keer per potje "verplanten", een tuin die groeit, een dagpuzzel met streak.

## 2. Techniek

| Onderdeel | Keuze |
| --- | --- |
| Taal | TypeScript (strict) |
| Bouwtool | Vite |
| Tekenen | HTML Canvas 2D voor het raster en de blokjes, gewone HTML/CSS voor menu's |
| Framework | Geen. Gewone TypeScript-modules |
| Tests | Vitest |
| Opmaak | ESLint (typescript-eslint) en Prettier |
| Opslag | `localStorage`, via één module `src/storage.ts` |
| Geluid | Web Audio API, geluidjes zelf opgewekt met code (geen geluidsbestanden) |
| App | Capacitor (vanaf M11) |

Toegestane npm-pakketten: `vite`, `typescript`, `vitest`, `eslint`, `typescript-eslint`, `@eslint/js`, `prettier`, `eslint-config-prettier`, `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios`.

### Mappenstructuur

```
fernrow/
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  eslint.config.js
  .prettierrc
  public/
    manifest.webmanifest
    icon.svg
  src/
    main.ts            start van de app, schermen wisselen
    storage.ts         lezen/schrijven van localStorage met versienummer
    audio.ts           geluidjes
    i18n.ts            teksten in Nederlands en Engels
    theme.ts           kleuren voor licht en donker
    core/              pure spellogica, geen DOM
      board.ts
      pieces.ts
      rng.ts
      game.ts
      scoring.ts
      daily.ts
      streak.ts
      garden.ts
      dates.ts
    ui/
      render.ts        raster, blokjes en animaties tekenen
      input.ts         slepen en neerzetten
      screens.ts       menu, einde potje, instellingen
      gardenView.ts    de tuin tekenen
      share.ts         score delen
  tests/
    *.test.ts
```

## 3. Spelregels in detail

### Blokvormen (`core/pieces.ts`)

Elke vorm is een lijst van vakjes `[rij, kolom]`. Omdat draaien niet kan, is elke stand een eigen vorm. Het gewicht bepaalt hoe vaak een vorm voorkomt.

| Vorm | Standen | Gewicht per stand |
| --- | --- | --- |
| Enkel vakje | 1 | 2 |
| Twee op een rij | 2 (liggend, staand) | 3 |
| Drie op een rij | 2 | 3 |
| Vier op een rij | 2 | 2 |
| Vijf op een rij | 2 | 1 |
| Vierkant 2x2 | 1 | 3 |
| Vierkant 3x3 | 1 | 1 |
| Klein hoekje (3 vakjes) | 4 | 2 |
| L-vorm (4 vakjes) | 8 (L en J, elk 4 standen) | 1 |
| T-vorm | 4 | 1 |
| S/Z-vorm | 4 | 1 |
| Grote hoek (5 vakjes, 3 lang) | 4 | 1 |

Elke vorm krijgt een kleurnummer (0 tot 5) dat bij het uitdelen willekeurig wordt gekozen.

### Raster (`core/board.ts`)

- Een raster is een array van 64 getallen: `0` is leeg, `1` tot `6` is een kleur.
- Functies: `createBoard()`, `canPlace(board, piece, row, col)`, `place(board, piece, row, col, color)`, `findFullLines(board)` (geeft rijen en kolommen terug), `clearLines(board, lines)`, `fitsAnywhere(board, piece)`.
- Functies geven een nieuw raster terug en passen het oude niet aan.

### Willekeur (`core/rng.ts`)

- Gebruik een eigen seedbare random-generator (bijvoorbeeld mulberry32) en een simpele string-hash voor het maken van een seed uit tekst.
- Met dezelfde seed komt precies dezelfde reeks blokjes. Dat is nodig voor de dagpuzzel.

### Potje (`core/game.ts`)

- Een potje heeft: raster, 3 blokjes in de bak, score, combo-teller, zaadjes, bloeiknoppen, of verplanten al gebruikt is, aantal geplaatste blokjes, en of het voorbij is.
- Zijn alle 3 blokjes geplaatst, dan komen er 3 nieuwe.
- Na elke zet: controleer of minstens één overgebleven blokje nog ergens past. Zo niet, en verplanten is nog niet gebruikt, dan mag de speler nog verplanten. Anders is het potje voorbij.

### Punten en combo's (`core/scoring.ts`)

- Blokje neerzetten: 1 punt per vakje van het blokje.
- Lijnen weg: `10 × aantal gewiste vakjes × aantal lijnen tegelijk`. Voorbeeld: 1 rij is 10 × 8 × 1 = 80 punten. Een rij en een kolom tegelijk is 10 × 15 × 2 = 300 punten.
- Combo: elke zet die minstens één lijn wist, verhoogt de combo met 1. De lijnpunten worden vermenigvuldigd met `1 + 0,5 × (combo − 1)`, maximaal × 4.
- De combo valt terug naar 0 na 3 zetten op rij zonder gewiste lijn.

### Zaadjes en bloeiknoppen

- Elke gewiste lijn geeft 1 zaadje.
- Bloeiknop: als er 3 nieuwe blokjes worden uitgedeeld, is er 20% kans dat er een knop op een willekeurig leeg vakje verschijnt. Maximaal 2 knoppen tegelijk op het raster.
- Een knop blijft liggen als je er een blokje op legt. Wordt dat vakje gewist, dan bloeit de knop open: +2 zaadjes en een bloei-animatie.
- Aan het einde van het potje: extra zaadjes = score gedeeld door 500, naar beneden afgerond.

### Verplanten

- Eén keer per potje mag de speler één blokje uit de bak omruilen voor een nieuw willekeurig blokje (uit dezelfde random-generator).

## 4. Dagpuzzel en streak

### Dagpuzzel (`core/daily.ts`)

- Seed = hash van `fernrow-YYYY-MM-DD` (lokale datum van de speler).
- Iedereen krijgt dus op dezelfde dag dezelfde blokjes en dezelfde bloeiknoppen.
- De dagpuzzel stopt bij game over of na 45 geplaatste blokjes.
- Alleen de eerste uitslag van de dag telt. Daarna mag je opnieuw spelen voor de lol.

### Datums (`core/dates.ts`)

- Werk altijd met lokale datumstrings `YYYY-MM-DD`. Gebruik geen UTC-datums, anders klopt de dag niet rond middernacht.
- Functies: `toLocalDateString(date)`, `daysBetween(a, b)`, `isoWeekKey(dateString)`.
- Test ook de overgang naar zomertijd en wintertijd, en het einde van de maand en het jaar.

### Streak (`core/streak.ts`)

Opgeslagen: `current`, `best`, `lastDate`, `cans` (gieters), `lastCanWeek`.

Bij het afronden van de dagpuzzel op dag D:

- `lastDate` is D: niets veranderen.
- `lastDate` is D min 1 dag: `current + 1`.
- `lastDate` is D min 2 dagen en `cans > 0`: één gieter gebruiken en `current + 1`.
- Anders: `current = 1`.
- `best = max(best, current)`.

Gieters: elke nieuwe ISO-week krijgt de speler 1 gieter, met een maximum van 2.

Op het startscherm: is de streak al verloren (meer dan 1 gemiste dag zonder gieter), toon dan 0.

Mijlpalen bij 7, 30, 100 en 365 dagen geven een speciale plant (zie tuin).

## 5. Tuin (`core/garden.ts` en `ui/gardenView.ts`)

- De tuin heeft 12 plekjes (3 breed, 4 hoog).
- Gewone planten: varen, tulp, zonnebloem, lavendel, klein boompje.
- Een plekje groeit in stappen: leeg → zaadje (5 zaadjes) → kiempje (10 zaadjes) → in bloei (20 zaadjes).
- De speler kiest welke plant op een leeg plekje komt.
- Speciale planten door de streak: 7 dagen gouden varen, 30 dagen kersenboompje, 100 dagen maanbloem, 365 dagen oude eik. Die komen meteen in bloei op een vrij plekje, of in een aparte rij "bijzondere planten".
- Alle planten worden met code getekend (Canvas of SVG): simpele, ronde vormen in de kleuren van het thema. Geen afbeeldingen van internet.

## 6. Uiterlijk

### Kleuren (`theme.ts`)

Licht thema "Zachte tuin" (standaard):

| Rol | Kleur |
| --- | --- |
| Achtergrond | `#FBF7EF` |
| Leeg vakje | `#F1EEE6` |
| Rasterlijn | `#DDE8D5` |
| Tekst | `#3B4A3F` |
| Blokjes | `#8FB996` salie, `#F4B183` perzik, `#B8A9D9` lavendel, `#F2CC5B` zon, `#8EC5E8` hemel, `#EBA3B5` roos |

Donker thema "Avondtuin":

| Rol | Kleur |
| --- | --- |
| Achtergrond | `#1B2433` |
| Leeg vakje | `#243047` |
| Rasterlijn | `#2F3D57` |
| Tekst | `#E8EEF5` |
| Blokjes | `#7FE0C0` mint, `#F59AC0` roze, `#F5C451` goud, `#5ED3E0` turquoise, `#B9A4F5` lila, `#F49A7E` koraal |

Kleurenblind-stand: elke blokkleur krijgt ook een eigen patroontje (stip, streep, kruisje, enzovoort).

### Stijl

- Blokjes zijn vierkantjes met afgeronde hoeken (ongeveer 20% van de vakbreedte), een lichte bovenrand en een iets donkere onderrand. Geen harde schaduwen.
- Lettertype: `ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif`. Geen lettertypes van internet laden.
- Staand scherm. Het raster is zo breed als het scherm min 32 pixels, maximaal 480 pixels.
- Bovenin: score, beste score, zaadjes, en een menuknop. Onderin: de bak met 3 blokjes, kleiner getekend.
- Teken scherp op elk scherm: houd rekening met `devicePixelRatio`.

### Animaties

- Gewiste lijn: vakjes krimpen en vervagen in ongeveer 250 ms, met een paar kleine groene blaadjes die omhoog zweven.
- Bloeiknop opent: een bloemetje dat even opengaat.
- Combo: korte tekst "Combo x2" boven het raster.
- Gebruik `requestAnimationFrame`. Respecteer `prefers-reduced-motion`.

### Slepen

- Gebruik Pointer Events (werkt met muis en vinger).
- Tijdens het slepen wordt het blokje op ware grootte getekend. Bij een vinger (`pointerType === "touch"`) zweeft het blokje ongeveer 1,5 vakje boven de vinger, zodat je het kunt zien.
- Laat een zachte schaduw zien op de plek waar het blokje zou landen, alleen als het daar past.
- Laat je los op een plek waar het niet past, dan schuift het blokje terug naar de bak.

## 7. Teksten en talen (`i18n.ts`)

- Alle teksten staan in één woordenlijst, in het Nederlands en het Engels.
- De taal volgt eerst de taal van de browser; de speler kan het wisselen in de instellingen.

## 8. Mijlpalen

Na elke mijlpaal: `npm run lint`, `npm test` en `npm run build` moeten slagen, `VOORTGANG.md` bijwerken, één commit.

### M0 – Project opzetten
- `package.json` met scripts: `dev`, `build`, `preview`, `test`, `lint`, `format`.
- Vite met TypeScript, Vitest, ESLint, Prettier.
- Mappenstructuur zoals hierboven, met lege modules waar nodig.
- `index.html` met de titel "Fernrow" en een simpel startscherm.
- `.gitignore` met o.a. `node_modules`, `dist`, `nachtlog.txt`.
- Een korte `README.md`: wat Fernrow is en hoe je het start (`npm install`, `npm run dev`).
- Maak `VOORTGANG.md` aan met alle mijlpalen als lijstje.
- Klaar als: `npm run dev` een pagina met "Fernrow" laat zien en alle drie de checks slagen.

### M1 – Raster en blokvormen
- `core/board.ts` en `core/pieces.ts` volgens hoofdstuk 3.
- Tests: plaatsen, niet passen aan de rand, overlap, volle rij, volle kolom, rij en kolom tegelijk, `fitsAnywhere`.

### M2 – Willekeur en het potje
- `core/rng.ts` en `core/game.ts`: bak van 3, nieuwe blokjes uitdelen, game over.
- Tests: zelfde seed geeft zelfde blokjes; game over wordt goed herkend.

### M3 – Punten, combo's, zaadjes en bloeiknoppen
- `core/scoring.ts` en uitbreiding van `game.ts`.
- Tests voor elk voorbeeld uit hoofdstuk 3, ook de combo-grens en het maximum.

### M4 – Tekenen
- `ui/render.ts` en `theme.ts`: raster, blokjes, bak, scorebalk, licht thema.
- Schaalt mee met het scherm en is scherp op telefoons.

### M5 – Slepen en spelen
- `ui/input.ts`: slepen, schaduw op de landingsplek, neerzetten, terugschuiven.
- Lijn-animatie, combo-tekst, scherm "Potje voorbij" met score en knop "Nog een keer".
- Vanaf nu is Vrij spelen helemaal speelbaar in de browser.

### M6 – Verplanten en opslaan
- Knop "Verplanten" (één keer per potje).
- `storage.ts`: beste score, zaadjes, instellingen. Gebruik één sleutel `fernrow:v1` en ga netjes om met kapotte of oude data.

### M7 – Dagpuzzel en streak
- `core/dates.ts`, `core/daily.ts`, `core/streak.ts`, met veel tests (zie hoofdstuk 4).
- Startscherm met drie knoppen: Vrij spelen, Dagpuzzel, Mijn tuin. Toon de streak en het aantal gieters.
- Na de dagpuzzel: uitslagscherm met knop "Delen".
- `ui/share.ts`: deeltekst zoals hieronder, via `navigator.share` en anders kopiëren naar het klembord.

```
Fernrow dagpuzzel 11-12-2026
🌱 1.240 punten · 9 rijen
🔥 Streak: 5 dagen
```

### M8 – Tuin
- `core/garden.ts` met tests (kosten, groeistappen, speciale planten).
- `ui/gardenView.ts`: de tuin tekenen, plekje aantikken om te planten of te laten groeien.

### M9 – Geluid, instellingen en toegankelijkheid
- `audio.ts`: zachte "plop" bij neerzetten, belletjes bij een lijn, hoger belletje bij een combo. Alles opgewekt met de Web Audio API.
- Instellingenscherm: geluid aan/uit, licht/donker/automatisch, kleurenblind-stand, taal.
- Knoppen minstens 44 bij 44 pixels. Goede `aria-label`s op de menuknoppen.

### M10 – Website als app (PWA)
- `public/manifest.webmanifest` met naam Fernrow, kleuren van het thema en `icon.svg` (een eenvoudig blaadje op een vakje, zelf getekend in SVG).
- Een eenvoudige eigen service worker zodat het spel offline werkt na het eerste bezoek.

### M11 – Capacitor voor Android en iPhone
- Capacitor toevoegen met app-naam `Fernrow` en app-id `com.fernrow.app` (de eigenaar kan dit later aanpassen voor ze publiceert).
- `npx cap add android`. Voeg iOS alleen toe als dit een Mac is; zet anders in `VOORTGANG.md` dat iOS later op een Mac moet.
- Script `npm run app:sync` dat eerst bouwt en dan `npx cap sync` draait.
- Lukt het bouwen van de Android-app niet omdat Android Studio of de SDK ontbreekt, noteer dat dan in `VOORTGANG.md`. Dat is geen fout.

### M12 – Afronden
- Speel in gedachten een heel potje door en loop alle schermen na op fouten.
- Controleer dat er nergens namen, plaatjes of teksten van andere games in staan.
- Werk de `README.md` bij met: hoe je speelt, hoe je bouwt, hoe je de Android-app maakt.
- Zet bovenaan `VOORTGANG.md`: `STATUS: ALLES KLAAR`.
