import type { Garden } from '../core/garden2';
import { growthStage } from '../core/garden2';
import type { PlayerTitle } from '../core/rewards';
import type { StreakPlantStage } from '../core/streak';
import { formatNumber, streakText, t } from '../i18n';
import type { Theme } from '../theme';
import { TITLE_NAME } from './chestView';
import { streakPlant } from './dailyViews';
import {
  drawDecoration,
  drawPlant,
  drawScene,
  HONOUR_POSITIONS,
  SCENE_RATIO,
  SPOT_POSITIONS,
} from './gardenArt';
import { type IconName, ICONS } from './icons';
import { button, el, iconElement, progressBar } from './screens';

export interface StartScreenData {
  readonly journeyLevel: number;
  readonly playerLevel: number;
  readonly playerTitle: PlayerTitle;
  /** XP earned toward the next player level, and how much that level needs. */
  readonly xpInLevel: number;
  readonly xpForNext: number;
  readonly seeds: number;
  readonly streak: number;
  readonly streakPlant: StreakPlantStage;
  readonly cans: number;
  readonly dailyDone: boolean;
  readonly missionsDone: number;
  readonly missionsToCollect: number;
  readonly harvestReady: number;
  readonly goldenStars: number;
  readonly chestsWaiting: number;
  readonly garden: Garden;
  readonly theme: Theme;
}

export interface StartScreenActions {
  readonly journey: () => void;
  readonly freePlay: () => void;
  readonly zen: () => void;
  readonly daily: () => void;
  readonly missions: () => void;
  readonly garden: () => void;
  readonly openChest: () => void;
  readonly settings: () => void;
  readonly achievements: () => void;
}

/** A little dot with a number when something is waiting to be collected. */
export function withBadge<T extends HTMLElement>(target: T, count: number): T {
  if (count > 0) {
    target.append(el('span', { class: 'badge', 'aria-hidden': 'true' }, [String(count)]));
  }
  return target;
}

function modeCard(
  icon: IconName,
  title: string,
  note: string,
  onClick: () => void,
  badge = 0,
): HTMLButtonElement {
  const card = button('', onClick, 'mode-card');
  card.append(
    iconElement(icon),
    el('span', { class: 'mode-title' }, [title]),
    el('span', { class: 'mode-note' }, [note]),
  );
  return withBadge(card, badge);
}

/** The lawn and flower beds of the player's own garden, as a small still picture. */
function gardenPreview(garden: Garden, theme: Theme): HTMLCanvasElement {
  const canvas = el('canvas', { class: 'garden-preview', 'aria-hidden': 'true' });
  requestAnimationFrame(() => {
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || width * 0.4;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const sceneHeight = width * SCENE_RATIO;
    ctx.scale(ratio, ratio);
    ctx.translate(0, height - sceneHeight);
    drawScene(ctx, width, sceneHeight, theme, 0, garden.unlocked);
    const size = width * 0.2;
    const now = Date.now();
    garden.specials.forEach((special, i) => {
      const position = HONOUR_POSITIONS[i];
      if (position) {
        drawPlant(ctx, special, 3, position.x * width, position.y * sceneHeight, size, theme, 0);
      }
    });
    garden.spots.forEach((item, spot) => {
      const position = SPOT_POSITIONS[spot];
      if (!item || !position) {
        return;
      }
      const x = position.x * width;
      const base = position.y * sceneHeight + size * 0.25;
      if (item.kind === 'plant') {
        drawPlant(ctx, item.plant, growthStage(item.plantedAt, now), x, base, size, theme, 0);
      } else {
        drawDecoration(ctx, item.decoration, x, base, size, theme, 0);
      }
    });
  });
  return canvas;
}

export function createStartScreen(data: StartScreenData, actions: StartScreenActions): HTMLElement {
  const trophyButton = button('', actions.achievements, 'icon-button');
  trophyButton.setAttribute('aria-label', t('achievements'));
  trophyButton.innerHTML = ICONS.trophy;
  const settingsButton = button('', actions.settings, 'icon-button');
  settingsButton.setAttribute('aria-label', t('settings'));
  settingsButton.innerHTML = ICONS.settings;

  const playerBadge = el('div', { class: 'player-badge' }, [String(data.playerLevel)]);
  const player = el('div', { class: 'player' }, [
    playerBadge,
    el('div', { class: 'player-info' }, [
      el('span', { class: 'player-title' }, [t(TITLE_NAME[data.playerTitle])]),
      progressBar(data.xpInLevel, data.xpForNext, t('levelNumber', { level: data.playerLevel })),
    ]),
  ]);
  const top = el('header', { class: 'start-top' }, [
    player,
    el('div', { class: 'stat start-pill' }, [
      iconElement('seed'),
      el('span', { class: 'stat-value' }, [formatNumber(data.seeds)]),
    ]),
    trophyButton,
    settingsButton,
  ]);

  const streak = el('div', { class: 'streak-card' }, [
    el('span', {}, [streakPlant(data.streakPlant), streakText(data.streak)]),
    el('span', {}, [iconElement('wateringCan'), t('wateringCans', { cans: data.cans })]),
  ]);

  const journey = button('', actions.journey, 'button button-primary journey-button');
  journey.append(
    el('span', { class: 'journey-label' }, [t('gardenJourney')]),
    el('span', { class: 'journey-level' }, [t('levelNumber', { level: data.journeyLevel }), ' ▶']),
  );

  const cards = el('nav', { class: 'mode-grid', 'aria-label': t('menu') }, [
    modeCard('star', t('playFree'), t('classicNote'), actions.freePlay),
    modeCard('sunbeam', t('playZen'), t('zenNote'), actions.zen),
    modeCard(
      'wateringCan',
      t('daily'),
      data.dailyDone ? `✓ ${t('dailyDone')}` : t('dailyNote'),
      actions.daily,
    ),
    modeCard(
      'map',
      t('dailyMissions'),
      t('missionsDone', { done: data.missionsDone }),
      actions.missions,
      data.missionsToCollect,
    ),
  ]);

  const gardenButton = withBadge(button('', actions.garden, 'garden-card'), data.harvestReady);
  gardenButton.setAttribute('aria-label', t('garden'));
  gardenButton.append(
    gardenPreview(data.garden, data.theme),
    el('span', { class: 'garden-card-label' }, [t('garden')]),
  );

  const chest =
    data.chestsWaiting > 0
      ? [
          withBadge(
            button(t('openChest'), actions.openChest, 'button button-primary chest-button'),
            data.chestsWaiting,
          ),
        ]
      : [];

  return el('main', { class: 'screen start-screen' }, [
    top,
    el('h1', { class: 'start-title' }, ['Fernrow']),
    streak,
    journey,
    cards,
    gardenButton,
    ...chest,
    el('div', { class: 'golden-bar' }, [
      el('span', {}, [t('goldenChestBar', { stars: data.goldenStars })]),
      progressBar(data.goldenStars, 30, t('chestGolden')),
    ]),
  ]);
}
