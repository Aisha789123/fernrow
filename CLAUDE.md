# Fernrow – werkafspraken voor dit project

Fernrow is een blokpuzzelgame voor telefoon en website met een tuin-thema. Versie 1 (BOUWPLAN.md, M0–M12) is af. We bouwen nu **versie 2**: veel mooier, met levels, sterren, speciale tegels, power-ups, kisten, dagelijkse missies en een tuin die echt iets oplevert.

- Plan: `BOUWPLAN-V2.md`
- Voortgang: `VOORTGANG-V2.md` (maak dit bestand aan als het nog niet bestaat)
- Het oude plan `BOUWPLAN.md` en `VOORTGANG.md` zijn alleen nog naslag.

## Zo werk je

1. Lees `VOORTGANG-V2.md`. Begin bij de eerste mijlpaal die nog niet is afgevinkt. Bestaat het bestand nog niet, begin bij V0.
2. Werk de mijlpalen in volgorde af, één voor één, zonder te stoppen tussen mijlpalen. Vraag niets aan de gebruiker; maak zelf verstandige keuzes en noteer ze in `VOORTGANG-V2.md`.
3. Een mijlpaal is klaar als `npm run lint`, `npm test` en `npm run build` zonder fouten draaien.
4. Werk daarna `VOORTGANG-V2.md` bij: vink de mijlpaal af en schrijf in 2 tot 4 zinnen wat je deed en wat de volgende stap is.
5. Commit met een korte, gewone Engelse boodschap (bijvoorbeeld `Add level map screen`) en doe daarna `git push`.
   - Geen `Co-Authored-By` regels of andere vermeldingen van tools in commits.
   - Lukt de push niet, noteer dat in `VOORTGANG-V2.md` en ga door.
6. Zit je na 3 pogingen vast, noteer het onder "Open problemen" in `VOORTGANG-V2.md`, maak de mijlpaal zo goed mogelijk af en ga door.
7. Na de laatste mijlpaal: zet bovenaan `VOORTGANG-V2.md` de regel `STATUS: ALLES KLAAR`.
8. Word je onderbroken (bijvoorbeeld door een limiet) en zegt de gebruiker daarna "ga verder": lees `VOORTGANG-V2.md` en `git status`, maak een half afgemaakte mijlpaal eerst af en ga dan door.

## Taal

- De game is standaard in het **Engels**. Nederlands is te kiezen in de instellingen. Alle teksten gaan via `src/i18n.ts`, nooit losse tekst in de code.

## Code-stijl

- TypeScript strict. Geen `any` tenzij het echt niet anders kan.
- Schrijf zoals een zorgvuldige ontwikkelaar: duidelijke namen, kleine functies, geen onnodige abstracties.
- Comments in het Engels en alleen waar ze het waarom uitleggen. Geen commentaar bij elke regel.
- Geen uitgecommentarieerde code en geen TODO's in de code; open punten gaan in `VOORTGANG-V2.md`.
- Spellogica in `src/core/` blijft puur (geen DOM, geen `window`, geen `localStorage`) en heeft tests in `tests/`.
- Draai `npm run format` voor elke commit.
- Nieuwe npm-pakketten alleen als het echt nodig is; noteer de reden in `VOORTGANG-V2.md`.
- Bestaande opgeslagen spelerdata (`fernrow:v1`) moet blijven werken: schrijf een migratie naar een nieuwe versie, gooi niets weg.

## Wat je nooit doet

- Geen afbeeldingen, geluiden, namen, levels of logo's van andere games gebruiken of namaken. Alles tekenen we zelf met code (Canvas of SVG) en alle geluid maken we met de Web Audio API.
- Geen persoonlijke gegevens van spelers verzamelen.
- Geen `git push --force`, geen `git reset --hard`, geen bestanden buiten deze projectmap aanpassen.
