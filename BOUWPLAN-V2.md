# Fernrow – bouwplan versie 2

## Waarom versie 2

Versie 1 werkt, maar voelt kaal: donkere vlakken, saaie tuin, geen doelen, geen beloningen, geen reden om morgen terug te komen. Versie 2 moet ervoor zorgen dat iemand het spel ziet en meteen wil proberen, en daarna elke dag terugkomt.

Wat goede blokpuzzelgames sterk maakt, en wat wij daarvan op onze eigen manier doen:

| Wat spelers vasthoudt                             | Onze eigen versie in Fernrow                                                                 |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Elke zet voelt goed: veel beweging, geluid en lof | Blaadjes en bloemblaadjes die wegspringen, "Blooming!" teksten, combo-meter, oplopende tonen |
| Levels met een duidelijk doel en 1 tot 3 sterren  | **Garden Journey**: 60 levels in 3 tuinen, met doelen zoals "verzamel 12 bloemen"            |
| Obstakels die elke level anders maken             | Eigen tegels: stenen, ijs, onkruid dat groeit, bijen, gouden zaadjes, bloemen                |
| Hulpmiddelen als je vastzit                       | Tuingereedschap: schep, hark, zonnestraal, verplanten                                        |
| Beloningen om naar uit te kijken                  | Kisten, XP en spelerslevels, prestaties                                                      |
| Een reden om vandaag te spelen                    | Dagpuzzel, 3 dagmissies, 7-dagen kalender, streak, tuin die je dagelijks kunt oogsten        |
| Een eigen plek om trots op te zijn                | Een echte tuin-scène die je inricht en die bezoekers trekt                                   |

We kopiëren niets van andere games: geen namen, plaatjes, levels of exacte regels. Alleen het genre is hetzelfde.

## Uitgangspunten

- Engels is de standaardtaal, Nederlands is te kiezen. Alle teksten in `src/i18n.ts`.
- Alles tekenen we met code (Canvas 2D en SVG). Geen afbeeldingen van internet.
- Pure logica in `src/core/` met tests; tekenen en invoer in `src/ui/`.
- Het spel moet op een telefoon soepel draaien (60 beelden per seconde, geen haperingen).
- Respecteer `prefers-reduced-motion`: dan minder schudden en minder deeltjes.

## Namen in het spel (Engels / Nederlands)

| Engels                  | Nederlands                 |
| ----------------------- | -------------------------- |
| Garden Journey          | Tuinreis                   |
| Classic                 | Klassiek                   |
| Zen                     | Zen                        |
| Daily Puzzle            | Dagpuzzel                  |
| Daily Missions          | Dagmissies                 |
| My Garden               | Mijn tuin                  |
| Seeds                   | Zaadjes                    |
| Watering can            | Gieter                     |
| Replant                 | Verplanten                 |
| Shovel / Rake / Sunbeam | Schep / Hark / Zonnestraal |
| Chest                   | Kist                       |

---

## Mijlpalen

Na elke mijlpaal: `npm run lint`, `npm test`, `npm run build` slagen → `VOORTGANG-V2.md` bijwerken → commit → `git push`. Werk ze in deze volgorde af.

### V0 – Engels als standaard en voorbereiding

- Lees de bestaande code en maak `VOORTGANG-V2.md` met alle mijlpalen hieronder.
- `i18n.ts`: standaardtaal wordt `en`. Nederlands blijft kiesbaar. Heeft de speler nooit zelf een taal gekozen, zet dan Engels.
- Zet alle teksten in het spel om naar de Engelse namen uit de tabel hierboven, met Nederlandse vertalingen.
- Opslag: nieuwe sleutel `fernrow:v2` met een migratie vanuit `fernrow:v1` (beste score, zaadjes, streak, gieters en tuin blijven behouden). Schrijf tests voor de migratie.

### V1 – Nieuwe look

Het spel moet er warm, levendig en verzorgd uitzien, niet als donkere vlakken.

- **Achtergrond**: zachte verloop-kleur (dag: lichtblauw naar crème; avond: diep blauw naar paars), met onderaan getekende heuvels en een paar langzaam zwevende bloemblaadjes.
- **Raster**: staat in een houten plantenbak (warme bruine rand met nerf-lijntjes, iets afgeronde hoeken). Lege vakjes zijn aarde-kleurig met een heel lichte binnenschaduw.
- **Blokjes**: glanzend, met een lichte bovenkant, een iets donkere onderkant, een kleine witte glans-vlek linksboven en een zacht randje. Felle maar vriendelijke kleuren (groen, roze, geel, blauw, paars, oranje), in beide thema's goed zichtbaar.
- **Bovenbalk**: iconen (getekend met SVG) voor score, beste score en zaadjes, in afgeronde "pillen".
- **Knoppen**: met diepte (een donkerdere onderrand) die indrukt bij aantikken.
- **Lettertype**: rond en vet voor koppen. Mag één lettertype zijn dat we lokaal meeleveren (bijvoorbeeld een open-source font zoals Nunito in `public/fonts`), zodat het offline werkt.
- Licht thema wordt standaard; donker blijft kiesbaar.

### V2 – Voelt fijn bij elke zet

- **Neerzetten**: blokje "ploft" (kort indrukken en terugveren), zacht plop-geluid.
- **Lijn weg**: een veeg-animatie langs de lijn, vakjes springen weg als blaadjes en bloemblaadjes (deeltjes), en een zwevende "+80".
- **Lof-woorden** bij grote zetten, met animatie: 2 lijnen "Nice!", 3 lijnen "Great!", 4+ lijnen "Blooming!", hele bord leeg "Perfect Garden!".
- **Combo-meter**: een balk naast het raster die oploopt met de combo; elke combo-stap een hogere toon.
- **Perfect clear**: is het hele bord leeg, dan +500 punten en confetti.
- **Klein schudden** van het scherm bij 3 of meer lijnen tegelijk (niet bij reduced motion).
- **Trillen**: `navigator.vibrate` bij grote zetten als dat bestaat (in de app later Capacitor Haptics).
- **Nieuwe blokjes** springen met een "pop" in de bak.
- **Slimme verdeler** (`core/dealer.ts`): als het bord voller wordt, geef iets vaker blokjes die passen en die een lijn kunnen afmaken. Er moet altijd minstens één blokje uit een nieuwe set passen als dat mogelijk is. Zo voelt het spel eerlijk. Schrijf tests.
- **Einde potje**: laat zien hoe dichtbij je bij je beste score was ("So close! Only 40 points to your best") met een balkje, en een grote knop "Play again".

### V3 – Speciale tegels (logica)

Breid het raster uit: elk vakje heeft een kleur én eventueel een tegel. Schrijf voor elke tegel tests.

| Tegel                       | Wat het doet                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Flower (bloem)              | Zit in een blokje of op het bord. Wordt de lijn gewist, dan verzamel je de bloem                           |
| Stone (steen)               | Staat vast op het bord. Eerste keer in een gewiste lijn: barst. Tweede keer: weg                           |
| Ice (ijs)                   | Een vol vakje met ijs eromheen. Eerste wis smelt het ijs, het vakje blijft staan; tweede wis haalt het weg |
| Weed (onkruid)              | Staat op het bord. Na elke 4 zetten zonder gewiste lijn groeit er onkruid naar een leeg buurvakje          |
| Bee (bij)                   | Zit in een blokje. Wordt hij gewist, dan wist hij ook de 8 vakjes om zich heen                             |
| Golden seed (gouden zaadje) | Zit in een blokje. Wissen geeft +5 zaadjes                                                                 |
| Bloom bud (knop)            | Bestaat al uit versie 1                                                                                    |

Elke tegel krijgt een eigen getekend icoontje en een eigen animatie bij verdwijnen.

### V4 – Levels: de motor

- Map `src/levels/` met level-bestanden (TypeScript of JSON) en een type `LevelDefinition`: startbord (welke vakjes vol, welke tegels), aantal zetten, doelen, kans op speciale tegels in blokjes, seed.
- Doeltypes: verzamel N bloemen, breek alle stenen, haal al het onkruid weg, smelt al het ijs, haal X punten in N zetten, wis N lijnen.
- Een level is gewonnen als alle doelen gehaald zijn; verloren als de zetten op zijn of er niets meer past.
- **Sterren**: 1 ster = gewonnen; 2 sterren = minstens 25% van de zetten over; 3 sterren = minstens 50% over.
- Bij verliezen: "Try again", of één keer 5 extra zetten in ruil voor een power-up.
- Tests: winnen, verliezen, sterren berekenen, elk doeltype.

### V5 – Levels: 60 levels in 3 tuinen

- **Spring Meadow** (1–20), **Sunflower Field** (21–40), **Moonlit Pond** (41–60). Elke tuin eigen kleuren en achtergrond.
- Moeilijkheid loopt langzaam op. Level 1–3 zijn heel makkelijk.
- Nieuwe tegel wordt rustig geïntroduceerd met een korte uitlegkaart de eerste keer: bloemen (level 2), stenen (6), ijs (12), onkruid (22), bijen (30), gouden zaadjes (36). Daarna combinaties.
- Elke 10e level is een "Big Bloom"-level: moeilijker, grotere beloning.
- Schrijf een test die elk level laadt en controleert dat de doelen kunnen (bijvoorbeeld niet meer stenen vragen dan er zijn).
- Schrijf een simpele bot (greedy) en een test dat de bot level 1–10 in minstens 80% van 20 seeds wint, zodat de eerste levels niet te moeilijk zijn.

### V6 – Tuinreis-kaart

- Een kaart die je omhoog scrolt: een kronkelend pad door de tuinen, met ronde level-knoppen.
- Gespeelde levels tonen hun sterren; het huidige level klopt zachtjes (pulse); toekomstige levels zijn grijs.
- Een nieuwe tuin gaat open met genoeg sterren (tuin 2: 40 sterren, tuin 3: 85 sterren).
- **Startkaart** van een level: doelen met icoontjes, aantal zetten, power-ups om mee te nemen, knop "Play".
- **Winscherm**: sterren komen één voor één binnen met geluid, beloningen tellen op, knop "Next level".
- **Verliesscherm**: wat er nog miste, "Try again".

### V7 – Power-ups (tuingereedschap)

| Power-up              | Wat het doet                                     |
| --------------------- | ------------------------------------------------ |
| Shovel (schep)        | Haal één vakje of tegel weg                      |
| Rake (hark)           | Wis een gekozen rij of kolom                     |
| Sunbeam (zonnestraal) | Verander één blokje in de bak in een enkel vakje |
| Replant (verplanten)  | Vervang alle 3 blokjes in de bak                 |

- Balk met de power-ups onder de bak, met het aantal erop. Aantikken = richt-stand met duidelijke markering, nog een keer tikken = annuleren.
- Nieuwe spelers beginnen met 2 van elk. Je krijgt ze uit kisten, missies en de kalender.
- Werkt in alle modi behalve de Dagpuzzel (die moet eerlijk blijven).
- Tests voor elke power-up.

### V8 – Beloningen: kisten, XP en spelerslevel

- **Kisten**: houten kist na elke 3 gewonnen levels, zilveren kist bij elk "Big Bloom"-level, gouden kist per 30 verdiende sterren (met voortgangsbalk op het startscherm).
- Kist openen: schudden, openklappen, beloningen springen eruit (zaadjes, power-ups, tuin-decoraties). Inhoud bepaald met tabellen in `core/rewards.ts` (met tests).
- **XP**: voor elke gewonnen level, elk potje Classic en elke missie. **Spelerslevel** met titels: Seedling, Sprout, Gardener, Head Gardener, Master Gardener. Een level omhoog geeft een beloning en een feestelijke melding.

### V9 – Elke dag een reden om te spelen

- **Dagpuzzel** blijft (eerlijk, zelfde voor iedereen, geen power-ups), met de deelknop.
- **Dagmissies**: elke dag 3 missies, gekozen met de datum als seed uit een lijst, bijvoorbeeld "Clear 15 lines", "Make a x3 combo", "Collect 10 flowers", "Win 2 levels", "Use a power-up", "Score 1,500 in Classic". Elke missie geeft een beloning; alle 3 klaar geeft een dagkist.
- **7-dagen kalender**: elke dag inloggen geeft een oplopende beloning, dag 7 een gouden kist. Mis je een dag, dan begint hij opnieuw (een gieter redt hem, net als de streak).
- **Streak** blijft, met een plantje dat groeit naast het getal.
- Alles met lokale datums en goede tests (middernacht, zomertijd, maand- en jaargrens).

### V10 – Tuin 2.0: een echte tuin

De tuin is nu een scène, geen raster van lege vakken.

- Een getekende tuin met gras, een pad, een hek en lucht. Vier zones die één voor één opengaan met zaadjes of sterren: Front Lawn, Flower Beds, Pond, Greenhouse.
- In elke zone staan plekjes waar je planten en decoraties neerzet: planten (fern, tulip, sunflower, lavender, rose, small tree) en decoraties (bench, lantern, birdhouse, fountain, stepping stones, een stenen egeltje).
- **Groeien in echte tijd**: een plant groeit in stappen (na 1 uur, 8 uur, 24 uur). Een volgroeide plant kun je één keer per dag **oogsten** voor zaadjes. Zo is er elke dag iets te halen.
- **Tuin-schoonheid**: elke plant en decoratie geeft punten. Bij bepaalde schoonheid komen **bezoekers** (vlinders, een egel, vogeltjes, een kikker bij de vijver) die geanimeerd rondlopen of vliegen.
- Schoonheid geeft ook kleine bonussen: bijvoorbeeld +1 power-up bij de start van elk level of +10% zaadjes.
- Bijzondere streak-planten uit versie 1 krijgen een vaste ereplek.
- Alles getekend met code, met kleine animaties (wiegende planten, glinsterend water).
- Tests voor de logica: kosten, groeitijden, oogsten, schoonheid, bonussen.

### V11 – Classic en Zen

- **Classic**: de huidige eindeloze modus, nu met combo-meter, af en toe gouden zaadjes en bloemen in blokjes, en kleine beloningen bij elke 1.000 punten.
- **Zen**: geen game over (past er niets, dan wordt het bord zacht half leeggeveegd), geen score-stress, rustige muziek. Voor kinderen en ontspannen spelen.

### V12 – Startscherm en eerste keer spelen

- **Startscherm**: bovenaan spelerslevel, zaadjes en streak. In het midden een grote knop "Level 12 ▶" (het volgende level). Daaronder kaarten voor Classic, Zen, Daily Puzzle (met vinkje als gedaan) en Daily Missions (met voortgang). Onderaan een kleine preview van je tuin en de gouden-kist-balk.
- Badge-bolletjes als er iets te halen is (kist, missie klaar, plant te oogsten).
- **Eerste keer**: het spel start meteen in level 1 met een animerend handje dat laat zien hoe je sleept. Na level 1 een kist als welkom. Geen lange uitleg.
- Het spel moet binnen 2 seconden speelbaar zijn.

### V13 – Prestaties en statistieken

- 30 prestaties (badges) met eigen getekende icoontjes, bijvoorbeeld "First Bloom", "Combo x5", "100 lines", "Perfect Garden", "7-day streak", "All stars in Spring Meadow", "First visitor".
- Statistiekenpagina: potjes gespeeld, lijnen gewist, beste combo, langste streak, levels en sterren.

### V14 – Afronden

- Geluid: eigen zachte achtergrondmuziek opgewekt met de Web Audio API (rustige akkoorden), standaard aan maar zacht, apart uit te zetten. Instellingen voor muziek, geluid en trillen.
- Prestaties: controleer dat het soepel draait op een kleine telefoon (Chrome DevTools, mobiel formaat, CPU vertraagd). Geen nieuwe objecten maken in de tekenlus waar dat niet nodig is.
- Controleer dat alle teksten in Engels én Nederlands bestaan (schrijf een test die dat checkt).
- Loop alle schermen na op fouten en lelijke randgevallen.
- `npx cap sync` zodat de Android-app ook bijgewerkt is.
- README bijwerken met de nieuwe features.
- Zet bovenaan `VOORTGANG-V2.md`: `STATUS: ALLES KLAAR`.
