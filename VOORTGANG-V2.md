# Fernrow – voortgang versie 2

## Mijlpalen

- [x] V0 – Engels als standaard en voorbereiding
- [ ] V1 – Nieuwe look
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

## Keuzes

- **Oude save blijft staan (V0):** `fernrow:v1` wordt alleen gelezen, nooit gewist of overschreven. Bestaat `fernrow:v2` al, dan wordt v1 genegeerd.
- **Thema na migratie (V0):** spelers uit versie 1 houden hun thema; wie in v1 nooit koos (toen standaard "automatisch") houdt "automatisch". Nieuwe spelers krijgen "licht".
- **Prettier en de planbestanden (V0):** `BOUWPLAN-V2.md`, `START-HIER-V2.md` en `PROMPT.txt` staan in `.prettierignore`, zodat de opmaak van jouw bestanden niet verandert. `START-HIER-V2.md` staat net als de v1-versie in `.gitignore`.
- **Nieuwe velden in de save (V0):** ook in versie 2 wordt elk veld los gelezen met een standaardwaarde. Latere mijlpalen voegen velden toe zonder nieuwe sleutel; alleen de overstap van v1 naar v2 is een echte migratie.

## Open problemen

Geen.
