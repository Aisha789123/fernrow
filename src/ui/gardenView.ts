import type { SpecialPlant } from '../core/garden';
import {
  beauty,
  canHarvest,
  DECORATION_INFO,
  type Garden,
  growthStage,
  harvestable,
  nextZoneToOpen,
  PLANT_INFO,
  type PlacedItem,
  type PlantId,
  PLANTS,
  POWER_UP_BONUS_BEAUTY,
  SEED_BONUS_BEAUTY,
  timeToNextStage,
  type Visitor,
  visitors,
  ZONE_INFO,
  zoneOfSpot,
  type ZoneId,
} from '../core/garden2';
import { DECORATIONS, type DecorationId, type DecorationStock } from '../core/rewards';
import { formatNumber, t, type TextKey } from '../i18n';
import type { Theme } from '../theme';
import { DECORATION_NAME } from './chestView';
import {
  drawDecoration,
  drawPlant,
  drawScene,
  drawVisitor,
  HONOUR_POSITIONS,
  SCENE_RATIO,
  SPOT_POSITIONS,
  ZONE_AREAS,
} from './gardenArt';
import { button, el, iconElement, type PanelButton, showOverlay, stat } from './screens';

const PLANT_NAME: Record<PlantId | SpecialPlant, TextKey> = {
  fern: 'plantFern',
  tulip: 'plantTulip',
  sunflower: 'plantSunflower',
  lavender: 'plantLavender',
  rose: 'plantRose',
  smallTree: 'plantTree',
  goldenFern: 'plantGoldenFern',
  cherryTree: 'plantCherryTree',
  moonflower: 'plantMoonflower',
  oldOak: 'plantOldOak',
};

export const ZONE_NAME: Record<ZoneId, TextKey> = {
  frontLawn: 'zoneFrontLawn',
  flowerBeds: 'zoneFlowerBeds',
  pond: 'zonePond',
  greenhouse: 'zoneGreenhouse',
};

const VISITOR_NAME: Record<Visitor, TextKey> = {
  butterflies: 'visitorButterflies',
  birds: 'visitorBirds',
  hedgehog: 'visitorHedgehog',
  frog: 'visitorFrog',
};

const STAGE_NAME: readonly TextKey[] = ['stageSeed', 'stageSprout', 'stageYoung', 'stageBloom'];

export function plantName(kind: PlantId | SpecialPlant): string {
  return t(PLANT_NAME[kind]);
}

function itemName(item: PlacedItem | null): string {
  if (!item) {
    return t('emptyPlot');
  }
  return item.kind === 'plant' ? plantName(item.plant) : t(DECORATION_NAME[item.decoration]);
}

function duration(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? t('hoursMinutes', { h, m }) : t('minutesOnly', { m });
}

export interface GardenViewState {
  readonly garden: Garden;
  readonly seeds: number;
  readonly stock: DecorationStock;
  readonly today: string;
}

export interface GardenActions {
  readonly plant: (spot: number, plant: PlantId) => void;
  readonly place: (spot: number, decoration: DecorationId) => void;
  readonly clear: (spot: number) => void;
  readonly openZone: (zone: ZoneId) => void;
  readonly harvest: () => void;
  readonly back: () => void;
}

export interface GardenScreen {
  readonly root: HTMLElement;
  readonly overlay: HTMLElement;
  update(state: GardenViewState): void;
}

export function createGardenScreen(
  initial: GardenViewState,
  theme: () => Theme,
  reducedMotion: () => boolean,
  actions: GardenActions,
): GardenScreen {
  let state = initial;
  const seeds = stat('seed', t('seeds'));
  seeds.element.classList.add('stat-right');
  const canvas = el('canvas', { class: 'garden-scene', 'aria-hidden': 'true' });
  const spotButtons = SPOT_POSITIONS.map((position, spot) => {
    const spotButton = button('', () => openSpot(spot), 'spot-button');
    spotButton.style.left = `${position.x * 100}%`;
    spotButton.style.top = `${position.y * 100}%`;
    return spotButton;
  });
  const zoneButtons = ZONE_INFO.filter((zone) => zone.seeds > 0).map((zone) => {
    const area = ZONE_AREAS[zone.id];
    const zoneButton = button('', () => actions.openZone(zone.id), 'button zone-button');
    zoneButton.style.left = `${(area.x + area.w / 2) * 100}%`;
    zoneButton.style.top = `${(area.y + area.h / 2) * 100}%`;
    return { zone: zone.id, element: zoneButton };
  });
  const scene = el('div', { class: 'garden-stage' }, [
    canvas,
    ...spotButtons,
    ...zoneButtons.map((item) => item.element),
  ]);
  const beautyLine = el('p', { class: 'garden-beauty' });
  const visitorLine = el('p', { class: 'garden-note' });
  const bonusLine = el('p', { class: 'garden-note' });
  const harvestButton = button('', () => actions.harvest(), 'button button-primary');
  const overlay = el('div', { class: 'overlay', hidden: '' });
  const root = el('main', { class: 'screen garden-screen' }, [
    el('header', { class: 'hud' }, [
      button(t('back'), actions.back, 'button button-small'),
      el('h1', { class: 'garden-title' }, [t('garden')]),
      seeds.element,
    ]),
    scene,
    el('section', { class: 'garden-panel' }, [beautyLine, visitorLine, bonusLine, harvestButton]),
    overlay,
  ]);

  function closePanel(): void {
    overlay.hidden = true;
  }

  function openSpot(spot: number): void {
    const item = state.garden.spots[spot] ?? null;
    const close: PanelButton = { label: t('close'), onClick: closePanel };
    const title = t('spotLabel', { zone: t(ZONE_NAME[zoneOfSpot(spot)]), item: itemName(item) });
    if (!item) {
      showOverlay(overlay, {
        title,
        buttons: [
          { label: t('plantSomething'), primary: true, onClick: () => choosePlant(spot) },
          { label: t('placeDecoration'), onClick: () => chooseDecoration(spot) },
          close,
        ],
      });
      return;
    }
    if (item.kind === 'decoration') {
      showOverlay(overlay, {
        title,
        buttons: [{ label: t('putAway'), onClick: () => actions.clear(spot) }, close],
      });
      return;
    }
    const now = Date.now();
    const stage = growthStage(item.plantedAt, now);
    const ready = canHarvest(item, now, state.today);
    const status =
      stage < 3
        ? t('growsIn', { time: duration(timeToNextStage(item.plantedAt, now)) })
        : ready
          ? t('readyToHarvest')
          : t('harvestedToday');
    showOverlay(overlay, {
      title,
      lines: [t(STAGE_NAME[stage] ?? 'stageSeed'), status],
      buttons: [
        ...(ready
          ? [{ label: t('harvest'), primary: true, onClick: () => actions.harvest() }]
          : []),
        { label: t('digUp'), onClick: () => actions.clear(spot) },
        close,
      ],
    });
  }

  function choosePlant(spot: number): void {
    showOverlay(overlay, {
      title: t('plantSomething'),
      buttons: [
        ...PLANTS.map((plant) => ({
          label: t('costSeeds', { name: plantName(plant), cost: PLANT_INFO[plant].cost }),
          onClick: () => actions.plant(spot, plant),
        })),
        { label: t('back'), onClick: () => openSpot(spot) },
      ],
    });
    markUnaffordable(PLANTS.map((plant) => PLANT_INFO[plant].cost));
  }

  function chooseDecoration(spot: number): void {
    showOverlay(overlay, {
      title: t('placeDecoration'),
      buttons: [
        ...DECORATIONS.map((decoration) => {
          const name = t(DECORATION_NAME[decoration]);
          const owned = state.stock[decoration];
          return {
            label:
              owned > 0
                ? t('fromChest', { name, count: owned })
                : t('costSeeds', { name, cost: DECORATION_INFO[decoration].cost }),
            primary: owned > 0,
            onClick: () => actions.place(spot, decoration),
          };
        }),
        { label: t('back'), onClick: () => openSpot(spot) },
      ],
    });
    markUnaffordable(
      DECORATIONS.map((decoration) =>
        state.stock[decoration] > 0 ? 0 : DECORATION_INFO[decoration].cost,
      ),
    );
  }

  /** Greys out the choices in the open panel that cost more seeds than the player has. */
  function markUnaffordable(costs: readonly number[]): void {
    const choices = overlay.querySelectorAll<HTMLButtonElement>('.panel-actions .button');
    costs.forEach((cost, i) => {
      const choice = choices[i];
      if (choice) {
        choice.disabled = cost > state.seeds;
      }
    });
  }

  function bonusText(score: number): string {
    const active = [
      ...(score >= SEED_BONUS_BEAUTY ? [t('bonusSeeds')] : []),
      ...(score >= POWER_UP_BONUS_BEAUTY ? [t('bonusPowerUp')] : []),
    ];
    const next =
      score < SEED_BONUS_BEAUTY
        ? t('nextBonus', { beauty: SEED_BONUS_BEAUTY, bonus: t('bonusSeeds') })
        : score < POWER_UP_BONUS_BEAUTY
          ? t('nextBonus', { beauty: POWER_UP_BONUS_BEAUTY, bonus: t('bonusPowerUp') })
          : '';
    return [...active, next].filter(Boolean).join(' · ');
  }

  function refreshPanel(): void {
    const now = Date.now();
    const score = beauty(state.garden, now);
    beautyLine.replaceChildren(iconElement('star'), t('beauty', { beauty: score }));
    const here = visitors(state.garden, now);
    visitorLine.textContent = here.length
      ? t('visitorsHere', { list: here.map((visitor) => t(VISITOR_NAME[visitor])).join(', ') })
      : t('noVisitors');
    bonusLine.textContent = bonusText(score);
    const ready = harvestable(state.garden, now, state.today);
    harvestButton.textContent = ready > 0 ? t('harvestCount', { count: ready }) : t('harvest');
    harvestButton.disabled = ready === 0;
    seeds.value.textContent = formatNumber(state.seeds);
    const nextZone = nextZoneToOpen(state.garden);
    for (const { zone, element } of zoneButtons) {
      const info = ZONE_INFO.find((item) => item.id === zone);
      element.hidden = zone !== nextZone || !info;
      if (info) {
        element.replaceChildren(
          el('strong', {}, [t(ZONE_NAME[zone])]),
          el('span', {}, [t('openZone', { seeds: info.seeds })]),
          el('small', {}, [t('zoneStars', { stars: info.stars })]),
        );
        element.disabled = state.seeds < info.seeds;
      }
    }
    spotButtons.forEach((spotButton, spot) => {
      const zone = zoneOfSpot(spot);
      spotButton.hidden = !state.garden.unlocked.includes(zone);
      spotButton.setAttribute(
        'aria-label',
        t('spotLabel', {
          zone: t(ZONE_NAME[zone]),
          item: itemName(state.garden.spots[spot] ?? null),
        }),
      );
    });
  }

  let width = 0;
  let height = 0;
  /** Worked out when the garden changes, not every frame. */
  let currentVisitors = visitors(state.garden, Date.now());
  const ctx = canvas.getContext('2d');

  function resize(): void {
    width = scene.clientWidth || 320;
    height = width * SCENE_RATIO;
    const ratio = window.devicePixelRatio || 1;
    scene.style.height = `${height}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function draw(time: number): void {
    if (!ctx) {
      return;
    }
    const look = theme();
    const still = reducedMotion();
    const clock = still ? 0 : time;
    const now = Date.now();
    drawScene(ctx, width, height, look, clock, state.garden.unlocked);
    const size = width * 0.2;
    state.garden.specials.forEach((special, i) => {
      const position = HONOUR_POSITIONS[i];
      if (position) {
        const sway = still ? 0 : Math.sin(time / 1300 + i) * 0.03;
        drawPlant(ctx, special, 3, position.x * width, position.y * height, size, look, sway);
      }
    });
    state.garden.spots.forEach((item, spot) => {
      const position = SPOT_POSITIONS[spot];
      if (!item || !position) {
        return;
      }
      const x = position.x * width;
      const base = position.y * height + size * 0.25;
      if (item.kind === 'plant') {
        const sway = still ? 0 : Math.sin(time / 1100 + spot * 1.7) * 0.04;
        drawPlant(ctx, item.plant, growthStage(item.plantedAt, now), x, base, size, look, sway);
      } else {
        drawDecoration(ctx, item.decoration, x, base, size, look, clock);
      }
    });
    for (const visitor of currentVisitors) {
      drawVisitor(ctx, visitor, width, height, clock);
    }
  }

  function frame(time: number): void {
    if (!root.isConnected) {
      return;
    }
    draw(time);
    if (!reducedMotion()) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(() => {
    resize();
    refreshPanel();
    requestAnimationFrame(frame);
  });
  window.addEventListener('resize', () => {
    if (root.isConnected) {
      resize();
      draw(performance.now());
    }
  });

  return {
    root,
    overlay,
    update(next) {
      state = next;
      currentVisitors = visitors(state.garden, Date.now());
      closePanel();
      refreshPanel();
      draw(performance.now());
    },
  };
}
