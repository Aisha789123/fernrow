# Fernrow – voortgang

## Mijlpalen

- [x] M0 – Project opzetten
- [x] M1 – Raster en blokvormen
- [ ] M2 – Willekeur en het potje
- [ ] M3 – Punten, combo's, zaadjes en bloeiknoppen
- [ ] M4 – Tekenen
- [ ] M5 – Slepen en spelen
- [ ] M6 – Verplanten en opslaan
- [ ] M7 – Dagpuzzel en streak
- [ ] M8 – Tuin
- [ ] M9 – Geluid, instellingen en toegankelijkheid
- [ ] M10 – Website als app (PWA)
- [ ] M11 – Capacitor voor Android en iPhone
- [ ] M12 – Afronden

## Logboek

### M0 – Project opzetten

Vite, TypeScript (strict), Vitest, ESLint en Prettier staan klaar, met de scripts `dev`, `build`, `preview`, `test`, `lint` en `format`. De mappenstructuur uit het bouwplan is aangemaakt met lege modules, en `index.html` toont een eenvoudig startscherm met "Fernrow". Vitest draait met `passWithNoTests` zolang er nog geen tests zijn. Volgende stap: M1, het raster en de blokvormen in `src/core/` met tests.

### M1 – Raster en blokvormen

`core/pieces.ts` bevat alle 35 standen uit het bouwplan; de standen worden met draaien en spiegelen uit een basisvorm gemaakt, zodat er geen dubbele vormen in zitten. `core/board.ts` heeft `createBoard`, `canPlace`, `place`, `findFullLines`, `clearLines` en `fitsAnywhere`; `place` krijgt een kleurnummer 0 tot 5 en slaat het op als 1 tot 6. Tests dekken randen, overlap, volle rijen en kolommen en `fitsAnywhere`. Volgende stap: M2, de random-generator en het potje.

## Open problemen

Geen.
