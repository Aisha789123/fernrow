# Fernrow – werkafspraken voor dit project

Fernrow is een rustige blokpuzzelgame voor telefoon en website. Je sleept blokjes op een raster van 8 bij 8, maakt rijen en kolommen vol, verdient zaadjes en laat daarmee je eigen tuin groeien. Er is een dagpuzzel met een streak.

Het volledige bouwplan staat in `BOUWPLAN.md`. De voortgang staat in `VOORTGANG.md`.

## Zo werk je

1. Lees eerst `VOORTGANG.md`. Begin bij de eerste mijlpaal die nog niet is afgevinkt. Bestaat het bestand nog niet, begin dan bij M0.
2. Werk één mijlpaal per keer af. Begin pas aan de volgende als de vorige helemaal klaar is.
3. Een mijlpaal is klaar als alle drie deze commando's zonder fouten draaien:
   - `npm run lint`
   - `npm test`
   - `npm run build`
4. Werk daarna `VOORTGANG.md` bij: vink de mijlpaal af, schrijf in 2 tot 4 zinnen wat je gedaan hebt en wat de volgende stap is.
5. Maak dan één commit met een korte, gewone commit-boodschap in het Engels, bijvoorbeeld `Add line clearing and scoring`.
   - Geen `Co-Authored-By` regels of andere vermeldingen in commit-boodschappen.
   - Niet pushen. Alleen lokaal committen.
6. Zit je vast op iets dat je na 3 pogingen niet kunt oplossen? Schrijf het onder "Open problemen" in `VOORTGANG.md`, maak de mijlpaal zo goed mogelijk af en ga door.
7. Zijn alle mijlpalen klaar? Zet dan bovenaan `VOORTGANG.md` de regel `STATUS: ALLES KLAAR`.

## Code-stijl

- TypeScript in strict mode. Geen `any` tenzij het echt niet anders kan.
- Schrijf code zoals een zorgvuldige ontwikkelaar dat doet: duidelijke namen, kleine functies, geen onnodige abstracties.
- Comments alleen waar ze iets uitleggen dat niet uit de code zelf blijkt (het waarom, niet het wat). Geen commentaar bij elke regel.
- Geen uitgecommentarieerde code en geen TODO-lijstjes in de code; open punten gaan in `VOORTGANG.md`.
- De spellogica in `src/core/` is puur: geen DOM, geen `window`, geen `localStorage`. Daardoor is alles goed te testen.
- Elke functie in `src/core/` heeft tests in `tests/`.
- Prettier en ESLint bepalen de opmaak. Draai `npm run format` voor je commit.
- Geen nieuwe libraries toevoegen buiten de lijst in `BOUWPLAN.md` zonder dat te noteren in `VOORTGANG.md` met de reden.

## Wat je nooit doet

- Geen afbeeldingen, geluiden, namen of logo's van andere games gebruiken. Alles tekenen we zelf met code (Canvas of SVG).
- Geen code kopiëren uit andere blokpuzzelgames.
- Geen persoonlijke gegevens van spelers verzamelen.
- Geen `git push`, geen `git reset --hard`, geen bestanden buiten deze projectmap aanpassen.
