import { totalStars } from '../core/journey';
import {
  bonuses,
  buyZone,
  clearSpot,
  harvestAll,
  openZonesByStars,
  placeDecoration,
  plantAt,
} from '../core/garden2';
import { addPowerUp, POWER_UPS } from '../core/powerups';
import { t } from '../i18n';
import { createGardenScreen, type GardenViewState } from '../ui/gardenView';
import { POWER_NAME, showOverlay } from '../ui/screens';
import {
  addStats,
  currentTheme,
  getSave,
  nav,
  randomSeed,
  reducedMotion,
  setActive,
  show,
  today,
  updateSave,
} from './context';

/** The garden scene: planting, decorating, opening zones and the daily harvest. */
export function showGarden(): void {
  const stars = totalStars(getSave().journey);
  updateSave({ garden: openZonesByStars(getSave().garden, stars) });
  const viewState = (): GardenViewState => {
    const save = getSave();
    return { garden: save.garden, seeds: save.seeds, stock: save.decorations, today: today() };
  };
  const screen = createGardenScreen(viewState(), currentTheme, reducedMotion, {
    plant: (spot, plant) => {
      const save = getSave();
      const result = plantAt(save.garden, save.seeds, spot, plant, Date.now());
      if (result) {
        updateSave({ garden: result.garden, seeds: result.seeds });
      }
      screen.update(viewState());
    },
    place: (spot, decoration) => {
      const save = getSave();
      const result = placeDecoration(save.garden, save.seeds, save.decorations, spot, decoration);
      if (result) {
        updateSave({ garden: result.garden, seeds: result.seeds, decorations: result.stock });
      }
      screen.update(viewState());
    },
    clear: (spot) => {
      const save = getSave();
      const result = clearSpot(save.garden, save.decorations, spot);
      updateSave({ garden: result.garden, decorations: result.stock });
      screen.update(viewState());
    },
    openZone: (zone) => {
      const save = getSave();
      const result = buyZone(save.garden, zone, save.seeds);
      if (result) {
        updateSave({ garden: result.garden, seeds: result.seeds });
      }
      screen.update(viewState());
    },
    harvest: () => {
      const save = getSave();
      const harvest = harvestAll(save.garden, Date.now(), today());
      updateSave({ garden: harvest.garden, seeds: save.seeds + harvest.seeds });
      addStats({ harvests: 1 });
      const lines = [t('harvestGot', { seeds: harvest.seeds })];
      if (bonuses(harvest.garden, Date.now()).dailyPowerUp && getSave().gardenGift !== today()) {
        const gift = POWER_UPS[randomSeed() % POWER_UPS.length] ?? 'shovel';
        updateSave({ inventory: addPowerUp(getSave().inventory, gift, 1), gardenGift: today() });
        lines.push(t('giftPowerUp', { tool: t(POWER_NAME[gift]) }));
      }
      screen.update(viewState());
      showOverlay(screen.overlay, {
        title: t('harvest'),
        lines,
        buttons: [
          { label: t('continue'), primary: true, onClick: () => screen.update(viewState()) },
        ],
      });
    },
    back: () => nav.start(),
  });
  show(screen.root);
  setActive(null, () => screen.update(viewState()));
}

/** Extra seeds from a beautiful garden, added to what a game gives. */
export function withGardenBonus(seeds: number): number {
  const bonus = bonuses(getSave().garden, Date.now()).seedBonus;
  return seeds + Math.round(seeds * bonus);
}
