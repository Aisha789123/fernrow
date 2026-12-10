# Fernrow – voortgang versie 2

## Mijlpalen

- [x] V0 – Engels als standaard en voorbereiding
- [x] V1 – Nieuwe look
- [ ] V2 – Voelt fijn bij elke zet
- [ ] V3 – Speciale tegels (logica)
- [ ] V4 – Levels: de motor
- [ ] V5 – Levels: 60 levels in 3 tuinen
- [ ] V6 – Tuinreis-kaart
- [ ] V7 – Power-ups (tuingereedschap)
- [ ] V8 – Beloningen: kisten, XP en spelerslevel
- [ ] V9 – Elke dag een reden om te spelen
- [ ] V10 – Tuin 2.0: een echte tuin
- [ ] V11 – Classic en Zen
- [ ] V12 – Startscherm en eerste keer spelen
- [ ] V13 – Prestaties en statistieken
- [ ] V14 – Afronden

## Logboek

### V0 – Engels als standaard en voorbereiding

Het spel staat nu standaard in het Engels; Nederlands is te kiezen, en wie nooit zelf een taal koos krijgt Engels (de browsertaal wordt niet meer gevolgd). De namen uit het nieuwe plan zijn doorgevoerd (onder andere Classic/Klassiek, Daily Puzzle, My Garden), en nieuwe spelers beginnen met het lichte thema. De opslag gebruikt nu `fernrow:v2`; een bestaande `fernrow:v1` wordt één keer gemigreerd (beste score, zaadjes, streak, gieters, dagresultaat, tuin en instellingen blijven) en daarna als back-up met rust gelaten, met tests voor de migratie. Volgende stap: V1, de nieuwe look.

### V1 – Nieuwe look

Het spel heeft een nieuwe, warme look: een zachte lucht-verloop (overdag lichtblauw naar crème, 's avonds diepblauw naar paars) met getekende heuvels en langzaam vallende bloemblaadjes. Het raster staat in een houten plantenbak met nerf, de lege vakjes zijn aarde met een lichte binnenschaduw, en de blokjes glanzen (lichte bovenkant, donkere onderrand, glansvlekje, zacht randje). De bovenbalk heeft zelfgetekende SVG-iconen in ronde pillen, knoppen hebben diepte en zakken in bij aantikken, en het lettertype Nunito wordt lokaal meegeleverd. Volgende stap: V2, zodat elke zet fijn voelt.

## Keuzes

- **Oude save blijft staan (V0):** `fernrow:v1` wordt alleen gelezen, nooit gewist of overschreven. Bestaat `fernrow:v2` al, dan wordt v1 genegeerd.
- **Thema na migratie (V0):** spelers uit versie 1 houden hun thema; wie in v1 nooit koos (toen standaard "automatisch") houdt "automatisch". Nieuwe spelers krijgen "licht".
- **Prettier en de planbestanden (V0):** `BOUWPLAN-V2.md`, `START-HIER-V2.md` en `PROMPT.txt` staan in `.prettierignore`, zodat de opmaak van jouw bestanden niet verandert. `START-HIER-V2.md` staat net als de v1-versie in `.gitignore`.
- **Nieuwe velden in de save (V0):** ook in versie 2 wordt elk veld los gelezen met een standaardwaarde. Latere mijlpalen voegen velden toe zonder nieuwe sleutel; alleen de overstap van v1 naar v2 is een echte migratie.

- **Lettertype Nunito (V1):** het Latijnse deel van Nunito (variabel gewicht, 39 kB) staat in `public/fonts/` met de licentie `OFL.txt` (SIL Open Font License). Er komt geen nieuw npm-pakket bij.
- **Sprites in plaats van tekenen per frame (V1):** de houten bak, de aarde en elk blokje worden één keer getekend en daarna als plaatje gekopieerd (`ui/sprites.ts`). Glans en verlopen kosten dan per frame niets, en dat is nodig voor 60 beelden per seconde op een telefoon.
- **Geen CSS-schaduw op het canvas (V1):** een `drop-shadow`-filter op een canvas dat elk frame verandert is duur op telefoons, dus de bak heeft alleen een donkere rand.
- **Zelfde blokkleuren in beide thema's (V1):** de zes nieuwe kleuren zijn goed zichtbaar op zowel de aarde overdag als 's avonds.

## Open problemen

Geen.
