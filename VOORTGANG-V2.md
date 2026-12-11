STATUS: ALLES KLAAR

# Fernrow – voortgang versie 2

## Mijlpalen

- [x] V0 – Engels als standaard en voorbereiding
- [x] V1 – Nieuwe look
- [x] V2 – Voelt fijn bij elke zet
- [x] V3 – Speciale tegels (logica)
- [x] V4 – Levels: de motor
- [x] V5 – Levels: 60 levels in 3 tuinen
- [x] V6 – Tuinreis-kaart
- [x] V7 – Power-ups (tuingereedschap)
- [x] V8 – Beloningen: kisten, XP en spelerslevel
- [x] V9 – Elke dag een reden om te spelen
- [x] V10 – Tuin 2.0: een echte tuin
- [x] V11 – Classic en Zen
- [x] V12 – Startscherm en eerste keer spelen
- [x] V13 – Prestaties en statistieken
- [x] V14 – Afronden

## Logboek

### V0 – Engels als standaard en voorbereiding

Het spel staat nu standaard in het Engels; Nederlands is te kiezen, en wie nooit zelf een taal koos krijgt Engels (de browsertaal wordt niet meer gevolgd). De namen uit het nieuwe plan zijn doorgevoerd (onder andere Classic/Klassiek, Daily Puzzle, My Garden), en nieuwe spelers beginnen met het lichte thema. De opslag gebruikt nu `fernrow:v2`; een bestaande `fernrow:v1` wordt één keer gemigreerd (beste score, zaadjes, streak, gieters, dagresultaat, tuin en instellingen blijven) en daarna als back-up met rust gelaten, met tests voor de migratie. Volgende stap: V1, de nieuwe look.

### V1 – Nieuwe look

Het spel heeft een nieuwe, warme look: een zachte lucht-verloop (overdag lichtblauw naar crème, 's avonds diepblauw naar paars) met getekende heuvels en langzaam vallende bloemblaadjes. Het raster staat in een houten plantenbak met nerf, de lege vakjes zijn aarde met een lichte binnenschaduw, en de blokjes glanzen (lichte bovenkant, donkere onderrand, glansvlekje, zacht randje). De bovenbalk heeft zelfgetekende SVG-iconen in ronde pillen, knoppen hebben diepte en zakken in bij aantikken, en het lettertype Nunito wordt lokaal meegeleverd. Volgende stap: V2, zodat elke zet fijn voelt.

### V2 – Voelt fijn bij elke zet

Elke zet heeft nu beweging: blokjes ploffen neer (indrukken en terugveren), een gewiste lijn krijgt een witte veeg, de vakjes springen weg als blaadjes en bloemblaadjes, en er zweeft een "+80" omhoog. Grote zetten krijgen een lof-woord (Nice!, Great!, Blooming!, Perfect Garden!), een leeg bord geeft +500 punten, confetti en een fanfare, en bij 3+ lijnen schudt het bord (niet bij reduced motion) en trilt de telefoon als dat kan. Er is een combo-meter boven de plantenbak, nieuwe blokjes springen met een pop in de bak, en het eindscherm toont hoe dichtbij je beste score was met een balkje. `core/dealer.ts` geeft op een voller bord vaker blokjes die passen of een lijn afmaken, en garandeert dat er minstens één past als dat kan (met tests). Volgende stap: V3, speciale tegels.

### V3 – Speciale tegels (logica)

Het raster heeft nu naast kleuren ook tegels (`core/tiles.ts`): bloemen (verzamelen bij wissen), stenen (eerst barsten, dan weg), ijs (eerst smelten, dan weg), onkruid (groeit na 4 zetten zonder lijn naar een leeg buurvakje), bijen (wissen ook de 8 vakjes eromheen, ook kettingreacties) en gouden zaadjes (+5 zaadjes). Blokjes in de bak kunnen een bloem, bij of gouden zaadje dragen, met instelbare kansen. `game.ts` houdt per potje bij wat er verzameld is, zodat levels daar doelen op kunnen zetten. Elke tegel is zelf getekend en heeft een eigen verdwijn-animatie (scherven, een bloem die wegzweeft, een bijen-schokgolf, "+5"), en alles staat in tests. Volgende stap: V4, de level-motor.

### V4 – Levels: de motor

`core/level.ts` is de level-motor: een `LevelDefinition` met zetten, doelen en een startbord dat als 8 regels tekst wordt beschreven (`.` leeg, `S` steen, `I` ijs, `W` onkruid, `F` bloem, enzovoort). Doeltypes: verzamel N bloemen, wis N lijnen, haal X punten, breek alle stenen, smelt al het ijs, haal al het onkruid weg. Een level is gewonnen als alle doelen gehaald zijn en verloren als de zetten op zijn of er niets meer past; sterren gaan op 25% en 50% van de zetten over, en na verliezen kan één keer +5 zetten. Alles staat in tests. Volgende stap: V5, de 60 levels in 3 tuinen.

### V5 – Levels: 60 levels in 3 tuinen

Er zijn 60 zelf ontworpen levels in `src/levels/`: Spring Meadow (1–20), Sunflower Field (21–40) en Moonlit Pond (41–60), elk met eigen lucht- en heuvelkleuren (`themeForGarden`). Nieuwe tegels komen rustig binnen (bloemen 2, stenen 6, ijs 12, onkruid 22, bijen 30, gouden zaadjes 36; het veld `introduces` zegt waar de uitlegkaart moet komen) en elke 10e level is een Big Bloom-level. Een greedy bot (`core/bot.ts`) speelt de levels; daarmee zijn de zetten per level afgesteld, en een test eist dat de bot level 1–10 in minstens 80% van 20 seeds wint. Een tweede test laadt elk level en controleert dat de doelen haalbaar zijn. Volgende stap: V6, de Tuinreis-kaart met start-, win- en verliesschermen.

### V6 – Tuinreis-kaart

Er is een Tuinreis-kaart: een kronkelend pad omhoog door de drie tuinen, met ronde level-knoppen, sterren onder gespeelde levels, een kloppend huidig level, grijze toekomstige levels en een slot met "Collect 40/85 stars to open" op de tweede en derde tuin. Een level opent met een startkaart (doelen met icoontjes, aantal zetten, "Play"), en de eerste keer dat een tegel verschijnt komt eerst een korte uitlegkaart. Tijdens een level toont de bovenbalk de zetten en per doel wat er nog nodig is, in de kleuren van die tuin. Het winscherm laat de sterren één voor één binnenkomen met geluid en telt de zaadjes op; het verliesscherm toont wat er nog miste met "Try again". De voortgang (`core/journey.ts`, met tests) wordt bewaard. Volgende stap: V7, power-ups.

### V7 – Power-ups (tuingereedschap)

Er is tuingereedschap (`core/powerups.ts`, met tests): de schep haalt één vakje of tegel helemaal weg, de hark wist een gekozen rij of kolom, de zonnestraal maakt van een blokje in de bak één vakje, en verplanten vervangt alle drie blokjes. Onder de bak staat een balk met de vier power-ups en hun aantal; aantikken zet de richt-stand aan (met gestippelde markering en een hint, en bij de hark een knop om tussen rij en kolom te wisselen), nog een keer tikken annuleert. Nieuwe spelers (ook uit versie 1) beginnen met 2 van elk; ze werken in alle modi behalve de dagpuzzel. Past er niets meer, dan kun je een power-up gebruiken, en na een verloren level kun je één keer +5 zetten krijgen in ruil voor een power-up. Volgende stap: V8, kisten, XP en spelerslevels.

### V8 – Beloningen: kisten, XP en spelerslevel

Er zijn kisten (`core/rewards.ts`, met tests): een houten kist na elke 3 gewonnen levels, een zilveren kist per Big Bloom-level en een gouden kist per 30 sterren, met een voortgangsbalk voor de gouden kist op het startscherm. Een kist openen schudt, klapt de deksel open en laat de beloningen eruit springen: zaadjes, power-ups en soms een tuindecoratie (bankje, lantaarn, vogelhuisje, fontein, stapstenen, stenen egeltje), volgens vaste tabellen. Spelers krijgen XP voor gewonnen levels en Classic-potjes en stijgen in spelerslevel met titels van Seedling tot Master Gardener; elk niveau omhoog geeft zaadjes en een power-up met een feestelijke melding. Daarnaast is `main.ts` opgesplitst in `src/app/` (context, spel, levels, beloningen), zodat de rest overzichtelijk blijft. Volgende stap: V9, dagelijkse missies en de 7-dagen kalender.

### V9 – Elke dag een reden om te spelen

Er zijn elke dag 3 dagmissies (`core/missions.ts`), gekozen met de datum als seed uit acht soorten (lijnen wissen, combo, bloemen, levels winnen, power-up gebruiken, Classic-score, blokjes neerzetten, dagpuzzel spelen); spelen telt automatisch mee, elke missie geeft zaadjes en XP, en alle drie klaar geeft een dagkist. De 7-dagen kalender (`core/calendar.ts`) verschijnt één keer per dag bij het openen, met oplopende beloningen en een gouden kist op dag 7; een gemiste dag zet hem terug, tenzij een gieter hem redt. De streak heeft nu een plantje dat meegroeit, en het startscherm toont de missie-voortgang met een badge als er iets op te halen is. Alles werkt met lokale datums en is getest rond middernacht, zomer- en wintertijd en maand- en jaargrenzen. Volgende stap: V10, de tuin 2.0.

### V10 – Tuin 2.0: een echte tuin

De tuin is nu een getekende scène (`core/garden2.ts`, `ui/gardenArt.ts`, `ui/gardenView.ts`) met lucht, hek, gras, een pad en vier zones (Front Lawn, Flower Beds, Pond, Greenhouse) die één voor één opengaan met zaadjes of gratis bij genoeg sterren. Op 20 plekjes zet je planten (varen, tulp, zonnebloem, lavendel, roos, klein boompje) of decoraties (uit kisten of gekocht); planten groeien in echte tijd na 1, 8 en 24 uur en zijn volgroeid één keer per dag te oogsten. Planten, decoraties en streak-planten (op een ereplek) geven schoonheid; die lokt vlinders, vogeltjes, een egel en een kikker bij de vijver, en geeft +10% zaadjes uit elk spel (vanaf 30) en elke dag een gratis power-up bij het oogsten (vanaf 60). Planten wiegen, water glinstert en bezoekers bewegen (niet bij reduced motion); een tuin uit versie 1 wordt met al zijn planten overgezet. Volgende stap: V11, Classic en Zen.

### V11 – Classic en Zen

Classic heeft nu de combo-meter, af en toe een bloem of gouden zaadje in de blokjes, en bij elke 1.000 punten een kleine beloning (+5 zaadjes met een banner). Zen is een nieuwe modus zonder game over: past er niets meer, dan wordt het bord zacht leeggeveegd (eerst de volste rijen en kolommen, tot minstens een kwart van het bord leeg is en er weer iets past), zonder score in beeld en met rustige, zelf opgewekte achtergrondmuziek (zachte akkoorden via de Web Audio API). Beide staan in tests (`tests/modes.test.ts`, `scoreMilestones`). Volgende stap: V12, het nieuwe startscherm en de eerste keer spelen.

### V12 – Startscherm en eerste keer spelen

Het startscherm is opnieuw gebouwd (`ui/startScreen.ts`): bovenaan je spelerslevel met titel en XP-balk, je zaadjes en de instellingen, daaronder de streak met plantje, een grote knop "Level N ▶" voor de Tuinreis, kaarten voor Classic, Zen, Daily Puzzle (met vinkje als gedaan) en Daily Missions (met voortgang), een voorbeeld van je eigen tuin en de balk naar de gouden kist. Badges tonen wanneer er iets te halen is (missies, oogst, kisten). Nieuwe spelers starten meteen in level 1 met een bewegend handje dat laat zien hoe je sleept, krijgen na level 1 een welkomstkist, en zien de dagkalender pas daarna; in de browser is het spel binnen een seconde speelbaar. Volgende stap: V13, prestaties en statistieken.

### V13 – Prestaties en statistieken

Er zijn 30 prestaties (`core/achievements.ts`, met tests), van "First Bloom" en "Combo x5" tot "Perfect Garden", "7-Day Streak", "All Stars in Spring Meadow" en "First Visitor", elk met een eigen getekende medaille in brons, zilver of goud. Het spel houdt statistieken bij (potjes, blokjes, lijnen, beste combo, perfecte tuinen, verzamelde tegels, power-ups, kisten, oogsten) en toont bij een nieuwe prestatie een korte melding bovenin. Via de trofee-knop op het startscherm open je een pagina met alle statistieken (plus levels, sterren, beste score en langste streak) en de prestaties met voortgangsbalk. Daarnaast vangt de service worker nu een onschuldige dubbele cache-schrijfactie af. Volgende stap: V14, afronden.

### V14 – Afronden

Er is nu zachte achtergrondmuziek voor het hele spel (zelf opgewekte akkoorden, standaard aan maar zacht), met aparte instellingen voor muziek, geluid en trillen. De tekenlussen maken geen nieuwe objecten meer per frame (effectenlijst, schudden, scène, tuinbezoekers); met een 4× vertraagde CPU op een klein scherm draait het spel op 60 beelden per seconde (gemiddeld 16,9 ms per frame). Een nieuwe test controleert dat elke tekst in Engels en Nederlands bestaat, met dezelfde plekken voor getallen; ongebruikte teksten en CSS uit versie 1 zijn opgeruimd, de service worker is robuuster gemaakt, alle schermen zijn in beide talen nagelopen zonder fouten, `npx cap sync` is gedraaid en de README beschrijft alle nieuwe onderdelen. Alle mijlpalen van versie 2 zijn klaar.

## Keuzes

- **Oude save blijft staan (V0):** `fernrow:v1` wordt alleen gelezen, nooit gewist of overschreven. Bestaat `fernrow:v2` al, dan wordt v1 genegeerd.
- **Thema na migratie (V0):** spelers uit versie 1 houden hun thema; wie in v1 nooit koos (toen standaard "automatisch") houdt "automatisch". Nieuwe spelers krijgen "licht".
- **Prettier en de planbestanden (V0):** `BOUWPLAN-V2.md`, `START-HIER-V2.md` en `PROMPT.txt` staan in `.prettierignore`, zodat de opmaak van jouw bestanden niet verandert. `START-HIER-V2.md` staat net als de v1-versie in `.gitignore`.
- **Nieuwe velden in de save (V0):** ook in versie 2 wordt elk veld los gelezen met een standaardwaarde. Latere mijlpalen voegen velden toe zonder nieuwe sleutel; alleen de overstap van v1 naar v2 is een echte migratie.

- **Lettertype Nunito (V1):** het Latijnse deel van Nunito (variabel gewicht, 39 kB) staat in `public/fonts/` met de licentie `OFL.txt` (SIL Open Font License). Er komt geen nieuw npm-pakket bij.
- **Sprites in plaats van tekenen per frame (V1):** de houten bak, de aarde en elk blokje worden één keer getekend en daarna als plaatje gekopieerd (`ui/sprites.ts`). Glans en verlopen kosten dan per frame niets, en dat is nodig voor 60 beelden per seconde op een telefoon.
- **Geen CSS-schaduw op het canvas (V1):** een `drop-shadow`-filter op een canvas dat elk frame verandert is duur op telefoons, dus de bak heeft alleen een donkere rand.
- **Zelfde blokkleuren in beide thema's (V1):** de zes nieuwe kleuren zijn goed zichtbaar op zowel de aarde overdag als 's avonds.

- **Combo-meter boven het raster (V2):** het plan noemt "naast het raster", maar op een telefoon is de breedte al helemaal gebruikt. De meter staat daarom als smalle balk boven de plantenbak en vervaagt als de combo bijna wegvalt.
- **Slimme verdeler niet in de dagpuzzel (V2):** de dagpuzzel moet voor iedereen dezelfde blokjes geven. De slimme verdeler kijkt naar het bord van de speler, dus de dagpuzzel gebruikt de gewone verdeling.
- **"So close!" (V2):** wie binnen 25% van de beste score eindigt, ziet "So close! Only N points to your best"; verder weg staat er "N points to your best". Het balkje staat er altijd als er al een beste score is.
- **Effecten zonder afval (V2):** deeltjes rekenen hun positie uit vanaf hun starttijd; per frame worden geen nieuwe objecten gemaakt.

- **Stenen en onkruid op het bord (V3):** een vakje met steen of onkruid krijgt de waarde `BLOCKED` (7): het telt als vol voor lijnen en je kunt er niets op zetten, maar het heeft geen blokkleur.
- **Wat een bij raakt (V3):** de 8 vakjes rond een bij worden "geraakt" zoals bij een gewone wis: een steen barst, ijs smelt, een andere bij gaat ook af. Elk extra vakje dat een bij wegveegt geeft 10 punten.
- **Onkruid-teller (V3):** elke zet zonder lijn telt op; bij 4 groeit er één onkruid en begint de teller opnieuw. Een zet met een lijn zet de teller op 0. Onkruid groeit nooit op een bloeiknop.
- **Eén tegel per vakje (V3):** een vakje heeft hooguit één tegel; ijs zit altijd om een gekleurd blokje heen.

- **Doelvoortgang als "nog te gaan" (V4):** elk doel geeft terug hoeveel er nog nodig is (bloemen, lijnen, punten, of tegels die nog op het bord liggen). Zo werkt "al het onkruid weg" ook als er onkruid bijgroeit.
- **Nieuwe seed per poging (V4):** een level heeft een vast startbord, maar elke poging krijgt een andere seed, zodat "Try again" andere blokjes geeft.
- **Power-ups kosten geen zet (V4):** alleen een neergezet blokje telt als zet; power-ups (V7) gebruiken `updateLevelGame`.

- **Zetten afgesteld met de bot (V5):** de bot speelde elk level 20 keer met 99 zetten. Het aantal zetten is daarna gezet op een ruime marge boven wat de bot nodig had: bij level 1–10 het meest, bij latere levels minder. Het maximum is 40 zetten (level 1–9), 45 (level 10) en daarna 50 (60 voor Big Bloom-levels). Een mens met power-ups speelt beter dan deze bot.
- **Moeilijkheid gemeten (V5):** met de echte zetten wint de bot level 1–10 in 85–100% van de pogingen, en levels 11–60 meestal in 40–90%. De laatste Big Bloom-levels zijn bewust het moeilijkst.
- **Uitlegkaart in V6 (V5):** welke tegel een level introduceert staat in de leveldata; de kaart zelf hoort bij het startscherm van een level en komt in V6.

- **Beloning voor een level (V6):** winnen geeft 10 + 5 per ster zaadjes (dubbel bij Big Bloom), plus de zaadjes uit het spel zelf. Verliezen geeft alleen de zaadjes uit het spel.
- **Garden Journey op het startscherm (V6):** tot V12 staat de Tuinreis als eerste knop op het huidige startscherm, met het volgende level erbij.
- **Power-ups op de startkaart (V6):** die komen in V7, als er power-ups zijn.
- **Een tuin openen (V6):** een level kan gespeeld worden als het vorige gewonnen is én de tuin open is (40 sterren voor de tweede tuin, 85 voor de derde).

- **Oude "Verplanten" vervangen (V7):** de eenmalige gratis verplant-knop uit versie 1 is weg; vastlopen kan nu alleen met een power-up worden opgelost. Zonder power-ups (of in de dagpuzzel) is het potje dan voorbij.
- **Gereedschap graaft alles weg (V7):** schep en hark halen een steen in één keer weg en tellen hem mee voor het doel; een bij gaat bij gereedschap niet af. Een hark op een lege lijn kost niets.
- **+5 zetten (V7):** het spel ruilt automatisch de power-up waar je het meest van hebt; de knop zegt welke.
- **Power-ups op de startkaart (V7):** de startkaart laat zien welk gereedschap je hebt; alles wat je hebt mag je in het level gebruiken. Een aparte keuze "meenemen" zou extra tikken kosten zonder veel toe te voegen.

- **Kisten uit de voortgang afgeleid (V8):** hoeveel kisten je verdiend hebt wordt telkens uit de Tuinreis berekend (gewonnen levels, Big Bloom-levels, sterren) min het aantal al geopende kisten. Zo kan een kist nooit dubbel of kwijt raken.
- **XP-curve (V8):** niveau 2 kost 100 XP en elk volgend niveau 50 XP meer. Een gewonnen level geeft 40 + 10 per ster (dubbel bij Big Bloom), een Classic-potje 10 + 1 per 100 punten (max 80), een missie 30 (V9).
- **Feest op het uitslagscherm (V8):** een niveau omhoog en verdiende kisten verschijnen als extra knoppen op het win- of eindscherm ("Level up!", "Open chest"). Na de melding kom je terug op hetzelfde scherm.
- **Decoraties bewaard voor V10 (V8):** decoraties uit kisten worden opgeslagen en krijgen in V10 een plek in de nieuwe tuin.

- **Missie-voortgang (V9):** tellers (lijnen, bloemen, blokjes, levels, power-ups) tellen op over de hele dag; "combo" en "Classic-score" onthouden de beste waarde van de dag.
- **Gieter gedeeld (V9):** kalender en streak gebruiken dezelfde gieters. Een gieter redt één gemiste dag; twee gemiste dagen zetten de kalender terug naar dag 1.
- **Kisten uit kalender en missies tellen niet mee (V9):** de gouden kist van dag 7 en de dagkist zijn cadeaus; ze verlagen het aantal verdiende Tuinreis-kisten niet.
- **Kalender bij het openen (V9):** de kalender verschijnt automatisch bij de eerste start van de dag, boven het startscherm.

- **Oude tuin overgezet (V10):** elke plant uit de v1-tuin krijgt een plekje met dezelfde groei (in bloei = volgroeid); als de voortuin vol is, gaan er gratis extra zones open zodat er niets verloren gaat. Bijzondere planten gaan naar de ereplek. `core/garden.ts` bevat alleen nog de oude types voor deze migratie en de streak-planten.
- **Zones (V10):** Flower Beds 120 zaadjes of 15 sterren, Pond 300 of 40, Greenhouse 600 of 85. Ze gaan in vaste volgorde open.
- **Bonus "power-up bij de start van elk level" anders ingevuld (V10):** dat zou bij elke nieuwe poging een power-up geven en het spel te makkelijk maken. In plaats daarvan geeft een tuin met schoonheid 60+ één keer per dag een gratis power-up bij het oogsten.
- **Decoraties (V10):** decoraties uit kisten zijn gratis te plaatsen; zonder voorraad kun je ze kopen met zaadjes. Opbergen geeft ze terug aan je voorraad; een uitgegraven plant is weg.

- **Zen telt niet voor de beste score (V11):** in Zen wordt geen score getoond en de beste score verandert niet; je krijgt wel zaadjes en XP als je stopt. Zen telt niet voor de Classic-missie.
- **Muziek al in V11 (V11):** de achtergrondmuziek is gebouwd voor Zen en stopt als je het scherm verlaat; in V14 wordt hij algemeen, met een eigen instelling.
- **Classic-tegels (V11):** 5% kans op een bloem en 4% op een gouden zaadje per blokje; geen bijen, zodat Classic rustig blijft.

- **Wie is een nieuwe speler (V12):** alleen wie nog geen level heeft gewonnen én geen beste score heeft, begint met de uitleg in level 1. Spelers uit versie 1 komen gewoon op het startscherm.
- **Kalender na de uitleg (V12):** bij de allereerste start komt eerst het spel, en de dagkalender pas als je daarna op het startscherm komt.
- **Welkomstkist (V12):** een houten kist, eenmalig, als knop op het winscherm van het eerste gewonnen level; hij telt niet mee voor de Tuinreis-kisten.

- **Medailles als icoon (V13):** elke prestatie heeft een medaille in zijn eigen kleur (brons, zilver of goud) met een getekend plaatje uit het spel erin; zo zijn er 30 herkenbare iconen zonder 30 losse tekeningen.
- **Geen beloning voor prestaties (V13):** prestaties geven alleen een melding en een plek op de pagina; zaadjes en XP komen al uit de spellen, missies en kisten.
- **Prestaties blijven behaald (V13):** een behaalde prestatie wordt opgeslagen en gaat nooit meer op slot, ook als bijvoorbeeld de tuin minder mooi wordt.

- **Muziek start na de eerste tik (V14):** browsers laten geluid pas toe na een aanraking; de muziek begint daarom bij de eerste tik en loopt daarna door op alle schermen, tot je hem in de instellingen uitzet.
- **Trillen uit te zetten (V14):** de instelling "Vibration" geldt voor alle trillingen bij grote zetten.
- **README in het Nederlands (V14):** net als de rest van de projectdocumentatie; het spel zelf is standaard Engels.

## Open problemen

- **Android-app niet gebouwd (V14):** net als bij versie 1 staat op deze computer geen Android SDK. `npx cap sync` is gedraaid, dus het Android-project bevat de nieuwste versie; bouwen gaat met Android Studio (zie README).
- **iOS nog niet toegevoegd:** dat kan alleen op een Mac (zie README).
- **`nachtwerk-v2.ps1` is leeg:** het bestand dat bij versie 2 werd meegeleverd heeft 0 bytes. Het nachtscript voor versie 2 doet dus niets; gebruik `nachtwerk.ps1` met de nieuwe prompt, of vul het bestand opnieuw.
- **`npm audit` meldt nog steeds `tar`:** dezelfde ontwikkeltool-melding als in versie 1 (via `@capacitor/cli`); komt niet in het spel.
