# Fernrow

Fernrow is een rustige blokpuzzelgame voor telefoon en website. Je sleept blokjes op een raster van 8 bij 8, maakt rijen en kolommen vol, verdient zaadjes en laat daarmee je eigen tuin groeien. Elke dag is er een dagpuzzel met een streak.

Alles is met code getekend en gemaakt: geen afbeeldingen, geluidsbestanden of lettertypes van buitenaf. Spelers hebben geen account nodig en er worden geen gegevens verzameld; voortgang staat alleen in de browser (`localStorage`).

## Zo speel je

- Onderin staan drie blokjes. Sleep er een naar het raster; draaien kan niet. Op de plek waar het blokje past, zie je een zachte schaduw.
- Een volle rij of kolom verdwijnt. Je krijgt 1 punt per vakje dat je neerzet en `10 × gewiste vakjes × aantal lijnen` voor lijnen.
- Wis je meerdere zetten achter elkaar lijnen, dan loopt je combo op (tot × 4). Drie zetten zonder lijn en de combo is weg.
- Elke lijn geeft een zaadje. Soms groeit er een bloeiknop op het raster: wis dat vakje en hij bloeit open voor 2 extra zaadjes. Aan het eind krijg je nog 1 zaadje per 500 punten.
- Eén keer per potje mag je **verplanten**: een blokje uit de bak omruilen voor een nieuw.
- Past er niets meer, dan is het potje voorbij.
- **Dagpuzzel:** iedereen krijgt op dezelfde dag dezelfde blokjes, en het potje stopt na 45 blokjes. Alleen je eerste uitslag van de dag telt voor je streak. Elke week krijg je een gieter (maximaal 2), die één gemiste dag kan redden. Bij 7, 30, 100 en 365 dagen komt er een bijzondere plant in je tuin.
- **Mijn tuin:** tik op een plekje om iets te planten (5 zaadjes), en daarna om het te laten groeien (10 en 20 zaadjes).
- In de **instellingen** (knop rechtsboven op het startscherm) zet je geluid, licht/donker thema, kleurenblind-stand en taal (Nederlands of Engels).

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

## Website

`npm run build` maakt de map `dist/`. Zet die op een gewone webhost (bijvoorbeeld Netlify of Vercel), in de hoofdmap van je domein: de bestanden verwijzen naar `/`, dus een submap zoals `jouwnaam.github.io/fernrow/` werkt niet zonder aanpassing. Na het eerste bezoek werkt het spel ook offline, en spelers kunnen het als app op hun beginscherm zetten.

## Android-app maken

De app gebruikt [Capacitor](https://capacitorjs.com). Het Android-project staat al in de map `android/`.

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

| Map         | Inhoud                                                                         |
| ----------- | ------------------------------------------------------------------------------ |
| `src/core/` | Pure spellogica (raster, blokjes, punten, dagpuzzel, streak, tuin), zonder DOM |
| `src/ui/`   | Tekenen, slepen, schermen, tuin en delen                                       |
| `src/`      | Opstarten, opslag, geluid, teksten en kleuren                                  |
| `tests/`    | Tests voor alles in `src/core/` en de pure hulpfuncties                        |
| `public/`   | Manifest, iconen en service worker                                             |
| `android/`  | Het Android-project van Capacitor                                              |
