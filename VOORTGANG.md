STATUS: ALLES KLAAR

# Fernrow – voortgang

## Mijlpalen

- [x] M0 – Project opzetten
- [x] M1 – Raster en blokvormen
- [x] M2 – Willekeur en het potje
- [x] M3 – Punten, combo's, zaadjes en bloeiknoppen
- [x] M4 – Tekenen
- [x] M5 – Slepen en spelen
- [x] M6 – Verplanten en opslaan
- [x] M7 – Dagpuzzel en streak
- [x] M8 – Tuin
- [x] M9 – Geluid, instellingen en toegankelijkheid
- [x] M10 – Website als app (PWA)
- [x] M11 – Capacitor voor Android en iPhone
- [x] M12 – Afronden

## Logboek

### M0 – Project opzetten

Vite, TypeScript (strict), Vitest, ESLint en Prettier staan klaar, met de scripts `dev`, `build`, `preview`, `test`, `lint` en `format`. De mappenstructuur uit het bouwplan is aangemaakt met lege modules, en `index.html` toont een eenvoudig startscherm met "Fernrow". Vitest draait met `passWithNoTests` zolang er nog geen tests zijn. Volgende stap: M1, het raster en de blokvormen in `src/core/` met tests.

### M1 – Raster en blokvormen

`core/pieces.ts` bevat alle 35 standen uit het bouwplan; de standen worden met draaien en spiegelen uit een basisvorm gemaakt, zodat er geen dubbele vormen in zitten. `core/board.ts` heeft `createBoard`, `canPlace`, `place`, `findFullLines`, `clearLines` en `fitsAnywhere`; `place` krijgt een kleurnummer 0 tot 5 en slaat het op als 1 tot 6. Tests dekken randen, overlap, volle rijen en kolommen en `fitsAnywhere`. Volgende stap: M2, de random-generator en het potje.

### M2 – Willekeur en het potje

`core/rng.ts` heeft een seedbare mulberry32-generator met een opvraagbare toestand, een FNV-1a string-hash, `randomInt` en `pickWeighted`. `core/game.ts` houdt een potje bij als gewone data (raster, bak van 3, toestand van de generator) en heeft `createGame`, `placeFromTray`, `replant` en `endGame`; na elke zet wordt gekeken of er nog iets past. Tests laten zien dat dezelfde seed hetzelfde potje geeft en dat vastlopen en game over goed werken. Volgende stap: M3, punten, combo's, zaadjes en bloeiknoppen.

### M3 – Punten, combo's, zaadjes en bloeiknoppen

`core/scoring.ts` rekent punten per vakje, lijnpunten (`10 × vakjes × lijnen`), de combo-vermenigvuldiger (maximaal × 4), het terugvallen van de combo na 3 zetten zonder lijn en de eindbonus van 1 zaadje per 500 punten. `game.ts` houdt nu score, combo, zaadjes, bloeiknoppen en gewiste lijnen bij, en geeft per zet een `lastMove` mee zodat het scherm kan animeren. Alle voorbeelden uit het bouwplan staan in de tests, ook de combo-grens en het maximum. Volgende stap: M4, het tekenen van raster, blokjes, bak en scorebalk.

### M4 – Tekenen

`theme.ts` heeft het lichte en donkere thema met de kleuren uit het bouwplan, en `i18n.ts` alle teksten in het Nederlands en Engels. `ui/render.ts` tekent op één canvas het raster, de blokjes (afgeronde hoeken, lichte bovenrand, donkere onderrand), bloeiknoppen, de bak en later ook het slepen en de animaties; het canvas schaalt mee met het scherm (breedte min 32 px, maximaal 480 px) en houdt rekening met `devicePixelRatio`. `ui/screens.ts` maakt de scorebalk met score, beste score, zaadjes en een menuknop. Volgende stap: M5, slepen en neerzetten zodat Vrij spelen speelbaar wordt.

### M5 – Slepen en spelen

`ui/input.ts` regelt slepen met Pointer Events: bij een vinger zweeft het blokje boven de vinger, er is een zachte schaduw op de plek waar het past, en loslaten op een verkeerde plek laat het blokje terugschuiven naar de bak. `ui/gameSession.ts` koppelt potje, tekenen en slepen, met de lijn-animatie (krimpen en vervagen met zwevende blaadjes), het openen van bloeiknoppen en de tekst "Combo x2"; bij `prefers-reduced-motion` blijven de blaadjes weg en zijn de animaties korter. Het scherm "Potje voorbij" toont score, nieuwe beste score en verdiende zaadjes met de knop "Nog een keer". Getest door in headless Chrome een heel potje te laten spelen. Volgende stap: M6, verplanten en opslaan.

### M6 – Verplanten en opslaan

Onder het raster staat de knop "Verplanten": daarna tik je op het blokje dat je wilt omruilen, en dat kan één keer per potje. Past er niets meer, dan verschijnt "Er past niets meer" met de keuze tussen verplanten en stoppen; via de menuknop kun je verder spelen of het potje stoppen. `storage.ts` bewaart beste score, zaadjes en instellingen onder de sleutel `fernrow:v1` en repareert kapotte of oude data veld voor veld; dat is getest, en in de browser is gecontroleerd dat de beste score na herladen terugkomt. Volgende stap: M7, dagpuzzel en streak.

### M7 – Dagpuzzel en streak

`core/dates.ts` werkt met lokale datumstrings en rekent dagen en ISO-weken via UTC-middernachten, zodat zomer- en wintertijd niets verschuiven; `core/daily.ts` maakt de dagpuzzel uit de seed `fernrow-YYYY-MM-DD` met een limiet van 45 blokjes, en `core/streak.ts` regelt streak, gieters en mijlpalen. De tests draaien in de tijdzone Europe/Amsterdam en dekken de overgang naar zomer- en wintertijd, het einde van de maand en het jaar, en alle streakregels. Het startscherm heeft de knoppen Vrij spelen, Dagpuzzel en Mijn tuin en toont streak en gieters; na de dagpuzzel volgt een uitslagscherm met "Delen" (`navigator.share`, anders het klembord). Volgende stap: M8, de tuin.

### M8 – Tuin

`core/garden.ts` heeft 12 plekjes, vijf gewone planten, de groeistappen zaadje (5), kiempje (10) en in bloei (20), en de vier bijzondere planten die bij streak-mijlpalen meteen in bloei komen; dat staat in tests, net als het opslaan en repareren van de tuin in `storage.ts`. `ui/gardenView.ts` tekent alle planten zelf op een canvas, in licht en donker thema, en legt over elk plekje een onzichtbare knop met een `aria-label`, zodat planten en laten groeien ook met toetsenbord en schermlezer werkt. Haal je in de dagpuzzel een mijlpaal, dan komt de bijzondere plant in je tuin en meldt het uitslagscherm dat. Volgende stap: M9, geluid, instellingen en toegankelijkheid.

### M9 – Geluid, instellingen en toegankelijkheid

`audio.ts` maakt alle geluiden zelf met de Web Audio API: een zachte "plop" bij neerzetten, belletjes bij een lijn (meer tonen bij meer lijnen) en een hoger belletje bij een combo. Het instellingenscherm (via de knop rechtsboven op het startscherm) heeft geluid aan/uit, licht/donker/automatisch, kleurenblind-stand en taal; wijzigingen gelden meteen en worden bewaard, en het automatische thema volgt een wissel van het systeem ook tijdens het spelen. Alle knoppen zijn minstens 44 bij 44 pixels (in de browser nagemeten), de icoonknoppen hebben een `aria-label` en het speelveld heeft een beschrijving voor schermlezers. Volgende stap: M10, de website als app (PWA).

### M10 – Website als app (PWA)

`public/manifest.webmanifest` maakt Fernrow installeerbaar (naam, themakleuren, staand scherm) met `icon.svg` en een extra `icon-maskable.svg`, beide zelf getekend: een blaadje op een vakje. Een eigen service worker (`public/sw.js`) zet bij het eerste bezoek de pagina en de gebouwde bestanden in de cache; pagina's komen eerst van het netwerk (zodat updates binnenkomen), de rest uit de cache. In headless Chrome getest: na één bezoek de server helemaal uitgezet, herladen, en het startscherm en het spel werken nog. Volgende stap: M11, Capacitor voor Android en iPhone.

### M11 – Capacitor voor Android en iPhone

Capacitor is toegevoegd met app-naam `Fernrow` en app-id `com.fernrow.app` (aan te passen in `capacitor.config.ts` en in de map `android/` voordat je publiceert), en `npx cap add android` heeft het Android-project gemaakt. `npm run app:sync` bouwt de website en zet hem met `npx cap sync` in de app. De standaard Capacitor-iconen en -splashafbeeldingen zijn vervangen door het eigen blaadje als vector-tekening, en in de app wordt geen service worker gebruikt omdat alle bestanden al op het toestel staan. Volgende stap: M12, alles nalopen en de README afmaken.

### M12 – Afronden

Een heel potje en alle schermen zijn nagelopen, in code en in headless Chrome (startscherm, vrij spelen, verplanten, menu, uitslag, dagpuzzel, tuin, instellingen), zonder fouten in de console. Daarbij is één fout gevonden en opgelost: drukte je binnen 0,65 seconde na vastlopen op "Verplanten", dan schoof het venster "Er past niets meer" er alsnog overheen. Er staan nergens namen, plaatjes of teksten van andere games in het project, en `gradlew.bat` houdt nu Windows-regeleinden zodat hij blijft werken. De `README.md` legt uit hoe je speelt, bouwt, de website online zet en de Android- en iPhone-app maakt. Volgende stap: Android Studio installeren en de app op een telefoon proberen (zie "Open problemen").

## Keuzes

- **Willekeur als getal in de spelstatus (M2):** het potje bewaart de toestand van de random-generator als getal. Zo blijft `game.ts` puur, kan een potje later worden opgeslagen, en geeft dezelfde seed altijd exact hetzelfde potje.
- **Status `stuck` (M2):** past er niets meer en is verplanten nog niet gebruikt, dan krijgt het potje de status `stuck`. De speler kan dan verplanten of stoppen (`endGame`).
- **Daglimiet in het potje (M2):** `createGame` krijgt een optionele `pieceLimit`; de dagpuzzel gebruikt 45.
- **Combo-teller (M3):** de eerste zet met een lijn geeft combo 1 (× 1), de tweede combo 2 (× 1,5), enzovoort; vanaf combo 7 is het × 4.
- **Bloeiknoppen (M3):** er wordt ook bij het allereerste uitdelen gekeken of er een knop komt. Een knop komt alleen op een leeg vakje dat nog geen knop heeft.
- **Eindbonus (M3):** de zaadjes uit lijnen en knoppen staan in `seeds`; `seedsEarned` telt daar de eindbonus bij op zodra het potje voorbij is, zodat die nooit dubbel geteld wordt.
- **Eén canvas voor raster en bak (M4):** raster en bak staan op hetzelfde canvas, zodat een gesleept blokje zonder overgang van de bak naar het raster kan worden getekend. Scorebalk en menu's zijn gewone HTML.
- **Kleurenblind-patronen meteen in de tekencode (M4):** de patronen (stip, streep, kruisje, ring, staande streep, driehoek) zitten al in `render.ts`; de instelling om ze aan te zetten komt in M9.
- **Regeleinden (M4):** `.gitattributes` zet alle tekstbestanden op LF, passend bij Prettier.
- **Extra module `ui/gameSession.ts` (M5):** de koppeling tussen potje, canvas en slepen staat in een eigen module, zodat `main.ts` alleen schermen wisselt.
- **Hoogte boven de vinger (M5):** de onderkant van het blokje zweeft 1 vakje boven de vinger; bij een enkel vakje zit het midden daardoor zo'n 1,5 vakje boven de vinger. Met een muis zit de muis in het midden van het blokje.
- **Waar een blokje landt (M5):** de linkerbovenhoek van het gesleepte blokje wordt afgerond naar het dichtstbijzijnde vakje.
- **Vastlopen vóór M6 (M5):** tot verplanten er is, eindigt een vastgelopen potje direct.
- **Opslaan bij het einde van een potje (M6):** beste score en zaadjes worden opgeslagen als een potje voorbij is (ook bij "Potje stoppen"). Sluit je het tabblad midden in een potje, dan zijn de zaadjes van dat potje weg.
- **Kapotte data (M6):** elk veld wordt los gecontroleerd; een fout veld krijgt de standaardwaarde, de rest blijft bewaard. Een nieuw veld in een latere versie krijgt zo vanzelf de standaardwaarde, zonder nieuwe sleutel.
- **Datum van de dagpuzzel (M7):** de datum wordt vastgelegd als je de dagpuzzel start. Begin je om 23:58 en ben je na middernacht klaar, dan telt het voor de dag waarop je begon.
- **Gieter bij het startscherm (M7):** de wekelijkse gieter wordt gegeven als het startscherm opent en als een dagpuzzel klaar is, dus ook in weken waarin je alleen kijkt.
- **Delen na een tweede potje (M7):** speel je de dagpuzzel opnieuw, dan deelt "Delen" nog steeds de eerste uitslag van die dag, omdat alleen die telt.
- **Beste score (M7):** er is één beste score voor vrij spelen en de dagpuzzel samen.
- **Mijn tuin vóór M8 (M7):** de knop opent tot M8 een eenvoudig scherm met het aantal zaadjes.
- **Bijzondere planten (M8):** elke bijzondere plant komt maar één keer, ook als je streak later opnieuw 7 dagen haalt. Is de tuin vol, dan komt hij in de rij "Bijzondere planten" onder de tuin.
- **Plekjes als knoppen (M8):** de tuin is één canvas met daaroverheen 12 gewone knoppen. Zo hoeft er geen klik-rekenwerk te gebeuren en is elk plekje met toetsenbord en schermlezer te bereiken.
- **Kleur `soil` in het thema (M8):** beide thema's hebben een extra kleur voor de plantenbakjes.
- **Instellingenknop (M9):** de instellingen zitten achter een icoonknop rechtsboven op het startscherm, zodat de drie hoofdknoppen uit het bouwplan blijven zoals ze zijn.
- **Geluid pas na een tik (M9):** browsers staan geluid pas toe na een aanraking of klik; de AudioContext wordt daarom gemaakt bij het eerste geluid, en dat komt altijd na een zet.
- **Service worker leest `index.html` (M10):** omdat de bestandsnamen na het bouwen een hash krijgen, haalt de service worker bij installatie `index.html` op en zet hij de bestanden die daarin staan in de cache. Zo is er geen extra bouwstap of plugin nodig.
- **`ignoreVary` (M10):** zonder deze optie vond de cache de script- en stylebestanden offline niet terug, omdat die met `crossorigin` worden geladen. Gevonden tijdens het testen.
- **Geen PNG-icoon voor iOS (M10):** iOS gebruikt voor "Zet op beginscherm" alleen een PNG als `apple-touch-icon`. Er staan bewust geen afbeeldingsbestanden in het project; iOS maakt dan zelf een schermafbeelding als icoon. Voor de App Store-versie maakt Capacitor/Xcode later wel de juiste iconen.
- **Eigen Android-icoon en -splash (M11):** de PNG's van het Capacitor-sjabloon (met het Capacitor-logo) zijn verwijderd. Omdat de app minimaal Android 8 (API 26) vraagt, is een adaptief icoon met vector-tekeningen genoeg; er zijn geen afbeeldingsbestanden nodig.
- **Geen service worker in de app (M11):** `main.ts` registreert de service worker alleen op de website (`Capacitor.isNativePlatform()` is dan onwaar).

## Open problemen

- **Android-app bouwen lukt hier niet (M11):** op deze computer staat wel een JDK (`C:\Program Files\Android\openjdk\jdk-21.0.8`), maar geen Android SDK of Android Studio. Het Android-project is klaar; installeer Android Studio, open de map `android/` (of draai `npx cap open android`) en bouw daar. Dit is geen fout in het project.
- **iOS nog niet toegevoegd (M11):** dit is een Windows-computer. Doe op een Mac `npm install @capacitor/ios`, `npx cap add ios` en `npm run app:sync`, en open het project in Xcode.
- **Melding van `npm audit` over `tar` (M11):** `@capacitor/cli` 9.1.1 gebruikt `tar` 7.x, en de oplossing zit pas in `tar` 8. Het gaat om een ontwikkeltool die alleen Capacitor's eigen sjablonen uitpakt; niets daarvan komt in het spel. `npm audit fix` kan het niet oplossen zolang Capacitor `tar` 7 vraagt; kijk bij een volgende Capacitor-versie of de melding weg is.
