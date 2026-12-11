# Fernrow

Fernrow is een rustige blokpuzzelgame met een eigen tuin, voor telefoon en website. Je sleept blokjes op een plantenbak van 8 bij 8, maakt rijen en kolommen vol, verdient zaadjes en laat een tuin groeien die tot leven komt met bloemen, decoraties en bezoekers.

Alles is met code getekend (Canvas en SVG) en alle geluiden en de muziek worden opgewekt met de Web Audio API. Geen account en geen persoonlijke gegevens: de voortgang staat alleen op het toestel (`localStorage`, sleutel `fernrow:v2`). Het spel is standaard Engels; Nederlands is te kiezen in de instellingen.

## Zo speel je

- Onderin wachten drie blokjes. Sleep er een naar de plantenbak; draaien kan niet. Een zachte schaduw laat zien waar het landt.
- Een volle rij of kolom verdwijnt. Meerdere lijnen tegelijk, of lijnen in opeenvolgende zetten (een combo), leveren veel meer op. Is het hele bord leeg, dan is dat een **Perfect Garden**: +500 punten en confetti.
- Past er niets meer, dan kun je een power-up gebruiken of is het potje voorbij.

### Modi

- **Garden Journey (Tuinreis)**: 60 levels in drie tuinen (Spring Meadow, Sunflower Field, Moonlit Pond), met doelen zoals "verzamel 12 bloemen" of "breek alle stenen", een beperkt aantal zetten en 1 tot 3 sterren. Een nieuwe tuin gaat open bij 40 en 85 sterren.
- **Classic (Klassiek)**: eindeloos spelen voor je beste score, met combo-meter, af en toe een bloem of gouden zaadje en een paar zaadjes bij elke 1.000 punten.
- **Zen**: geen game over en geen score; past er niets, dan wordt het bord zacht half leeggeveegd. Er speelt rustige muziek.
- **Daily Puzzle (Dagpuzzel)**: elke dag dezelfde blokjes voor iedereen, 45 blokjes lang, met streak en deelknop. Zonder power-ups, zodat het eerlijk blijft.

### Speciale tegels

| Tegel         | Wat het doet                                                |
| ------------- | ----------------------------------------------------------- |
| Bloem         | Wordt verzameld als zijn lijn wordt gewist                  |
| Steen         | Barst bij de eerste wis, breekt bij de tweede               |
| IJs           | Smelt bij de eerste wis; het blokje verdwijnt bij de tweede |
| Onkruid       | Groeit naar een leeg vakje na vier zetten zonder lijn       |
| Bij           | Wist ook de acht vakjes eromheen                            |
| Gouden zaadje | Geeft 5 extra zaadjes                                       |
| Bloeiknop     | Bloeit open voor 2 zaadjes als zijn vakje wordt gewist      |

### Power-ups

De **schep** haalt één vakje weg, de **hark** wist een rij of kolom, de **zonnestraal** maakt van een blokje in de bak één vakje, **verplanten** geeft drie nieuwe blokjes. Nieuwe spelers krijgen er 2 van elk; meer komen uit kisten, missies en de dagkalender.

### Elke dag

- **Daily Missions**: drie missies per dag; alle drie klaar geeft een dagkist.
- **Daily Rewards**: een 7-dagen kalender met een gouden kist op dag 7.
- **Streak**: speel elke dag de dagpuzzel; een gieter (één per week, maximaal twee) redt één gemiste dag.

### Beloningen

Kisten (houten na elke 3 levels, zilveren per Big Bloom-level, gouden per 30 sterren), XP en spelerslevels van Seedling tot Master Gardener, en 30 prestaties met een statistiekenpagina.

### My Garden

Vier zones (Front Lawn, Flower Beds, Pond, Greenhouse) die opengaan met zaadjes of sterren. Plant varen, tulp, zonnebloem, lavendel, roos of een klein boompje; ze groeien in echte tijd (1, 8 en 24 uur) en zijn één keer per dag te oogsten. Zet decoraties uit kisten neer. Een mooie tuin lokt bezoekers (vlinders, vogeltjes, een egel, een kikker) en geeft bonussen: +10% zaadjes uit elk spel, en elke dag een gratis power-up als je oogst.

## Starten

Je hebt [Node.js](https://nodejs.org) 20 of nieuwer nodig.

```
npm install
npm run dev
```

Open daarna de link die in de terminal verschijnt.

## Handige commando's

| Commando           | Wat het doet                                       |
| ------------------ | -------------------------------------------------- |
| `npm run dev`      | Start de ontwikkelserver                           |
| `npm run build`    | Controleert de types en bouwt de site in `dist/`   |
| `npm run preview`  | Bekijkt de gebouwde site, inclusief offline spelen |
| `npm test`         | Draait de tests                                    |
| `npm run lint`     | Controleert de code met ESLint                     |
| `npm run format`   | Zet de opmaak goed met Prettier                    |
| `npm run app:sync` | Bouwt de site en zet hem in de Android-app         |

## Website online zetten

`npm run build` maakt de map `dist/`. Zet die op een gewone webhost (bijvoorbeeld Netlify of Vercel), in de hoofdmap van je domein: de bestanden verwijzen naar `/`, dus een submap zoals `jouwnaam.github.io/fernrow/` werkt niet zonder aanpassing. Na het eerste bezoek werkt het spel ook offline en kun je het op je beginscherm zetten.

## Android-app maken

De app gebruikt [Capacitor](https://capacitorjs.com); het Android-project staat in `android/`.

1. Installeer [Android Studio](https://developer.android.com/studio) (daarmee krijg je ook de Android SDK).
2. Draai `npm run app:sync` na elke wijziging in het spel.
3. Draai `npx cap open android`. Android Studio opent het project.
4. Kies **Run** voor een telefoon of emulator, of **Build > Generate Signed App Bundle** voor Google Play.

De app-naam is `Fernrow` en de app-id is `com.fernrow.app`. Wil je een andere app-id, pas die dan aan vóór je de app voor het eerst publiceert: in `capacitor.config.ts` en in `android/app/build.gradle` (`applicationId` en `namespace`).

## iPhone-app maken

Dat kan alleen op een Mac met Xcode:

```
npm install @capacitor/ios
npx cap add ios
npm run app:sync
npx cap open ios
```

## Mappen

| Map           | Inhoud                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `src/core/`   | Pure spellogica (raster, blokjes, tegels, levels, punten, missies, beloningen, tuin, datums), zonder DOM |
| `src/levels/` | De 60 levels van de Tuinreis                                                                             |
| `src/ui/`     | Tekenen, slepen, effecten en alle schermen                                                               |
| `src/app/`    | De stromen die schermen en opgeslagen voortgang aan elkaar knopen                                        |
| `src/`        | Opstarten, opslag, geluid, teksten en kleuren                                                            |
| `tests/`      | Tests voor alles in `src/core/` en de pure hulpfuncties                                                  |
| `public/`     | Manifest, iconen, lettertype en service worker                                                           |
| `android/`    | Het Android-project van Capacitor                                                                        |

Het lettertype is Nunito, meegeleverd in `public/fonts/` onder de SIL Open Font License (`public/fonts/OFL.txt`).
