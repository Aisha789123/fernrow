import {
  gardenOpen,
  isUnlocked,
  isWon,
  type JourneyProgress,
  nextLevel,
  totalStars,
} from '../core/journey';
import type { GardenId, GoalProgress, LevelDefinition } from '../core/level';
import { type Inventory, POWER_UPS } from '../core/powerups';
import type { TileKind } from '../core/tiles';
import { formatNumber, t, type TextKey } from '../i18n';
import type { GardenInfo } from '../levels';
import { goalIcon, goalText, tileIcon } from './goalIcons';
import { ICONS } from './icons';
import { button, el, iconElement, type PanelButton, POWER_NAME, showOverlay } from './screens';

const NODE_SPACING = 92;
const GARDEN_HEADER = 70;

export const GARDEN_NAME: Record<GardenId, TextKey> = {
  spring: 'gardenSpring',
  sunflower: 'gardenSunflower',
  moonlit: 'gardenMoonlit',
};

const TILE_NAME: Record<TileKind, TextKey> = {
  flower: 'tileFlower',
  stone: 'tileStone',
  ice: 'tileIce',
  weed: 'tileWeed',
  bee: 'tileBee',
  goldenSeed: 'tileGoldenSeed',
};

const TILE_INTRO: Record<TileKind, TextKey> = {
  flower: 'introFlower',
  stone: 'introStone',
  ice: 'introIce',
  weed: 'introWeed',
  bee: 'introBee',
  goldenSeed: 'introGoldenSeed',
};

function starRow(earned: number, className: string): HTMLElement {
  return el(
    'span',
    { class: className, 'aria-hidden': 'true' },
    [0, 1, 2].map((i) => {
      const star = el('span', { class: i < earned ? 'star star-on' : 'star' });
      star.innerHTML = ICONS.star;
      return star;
    }),
  );
}

export interface JourneyScreenOptions {
  readonly progress: JourneyProgress;
  readonly levels: readonly LevelDefinition[];
  readonly gardens: readonly GardenInfo[];
  readonly back: () => void;
  readonly openLevel: (id: number) => void;
}

/** A winding path up through the three gardens, with level 1 at the bottom. */
export function createJourneyScreen(options: JourneyScreenOptions): HTMLElement {
  const { progress, levels, gardens } = options;
  const lastId = levels.length;
  const current = nextLevel(progress, lastId);
  const height = lastId * NODE_SPACING + gardens.length * GARDEN_HEADER + NODE_SPACING;

  const yOf = (id: number) => {
    const gardenIndex = gardens.findIndex((g) => id >= g.firstLevel && id <= g.lastLevel);
    return height - NODE_SPACING / 2 - (id - 1) * NODE_SPACING - (gardenIndex + 1) * GARDEN_HEADER;
  };
  const xOf = (id: number) => 50 + Math.sin(id * 0.85) * 28;

  const sections = gardens.map((garden) => {
    const bottom = yOf(garden.firstLevel) + NODE_SPACING / 2 + GARDEN_HEADER;
    const top = garden.lastLevel === lastId ? 0 : yOf(garden.lastLevel) - NODE_SPACING / 2;
    const open = gardenOpen(garden, progress);
    const banner = el('div', { class: 'journey-banner' }, [t(GARDEN_NAME[garden.id])]);
    const children: Node[] = [banner];
    if (!open) {
      children.push(
        el('div', { class: 'journey-lock' }, [
          iconElement('lock'),
          t('starsToOpen', { stars: garden.starsToOpen }),
        ]),
      );
    }
    const section = el('div', { class: `journey-garden journey-${garden.id}` }, children);
    section.style.top = `${top}px`;
    section.style.height = `${bottom - top}px`;
    return section;
  });

  const points = levels.map((level) => `${xOf(level.id)},${yOf(level.id)}`);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  path.setAttribute('class', 'journey-path');
  path.setAttribute('viewBox', `0 0 100 ${height}`);
  path.setAttribute('preserveAspectRatio', 'none');
  path.setAttribute('aria-hidden', 'true');
  path.innerHTML = `<polyline points="${points.join(' ')}" vector-effect="non-scaling-stroke" />`;

  let currentNode: HTMLElement | null = null;
  const nodes = levels.map((level) => {
    const unlocked = isUnlocked(level.id, progress, gardens);
    const earned = progress.stars[level.id] ?? 0;
    const classes = ['level-node'];
    if (isWon(progress, level.id)) {
      classes.push('level-won');
    }
    if (level.id === current && unlocked) {
      classes.push('level-current');
    }
    if (!unlocked) {
      classes.push('level-locked');
    }
    if (level.bigBloom) {
      classes.push('level-big');
    }
    const node = button(String(level.id), () => options.openLevel(level.id), classes.join(' '));
    node.disabled = !unlocked;
    node.setAttribute(
      'aria-label',
      `${t('levelNumber', { level: level.id })}, ${unlocked ? t('starsTotal', { stars: earned }) : t('levelLocked')}`,
    );
    node.append(starRow(earned, 'node-stars'));
    node.style.left = `${xOf(level.id)}%`;
    node.style.top = `${yOf(level.id)}px`;
    if (level.id === current) {
      currentNode = node;
    }
    return node;
  });

  const map = el('div', { class: 'journey-map' }, [...sections, path, ...nodes]);
  map.style.height = `${height}px`;
  const scroller = el('div', { class: 'journey-scroll' }, [map]);
  const starsPill = el('div', { class: 'stat stat-right' }, [
    iconElement('star'),
    el('span', { class: 'stat-value' }, [formatNumber(totalStars(progress))]),
  ]);
  const root = el('main', { class: 'screen journey-screen' }, [
    el('header', { class: 'hud' }, [
      button(t('back'), options.back, 'button button-small'),
      el('h1', { class: 'garden-title' }, [t('gardenJourney')]),
      starsPill,
    ]),
    scroller,
  ]);

  requestAnimationFrame(() => {
    const target = currentNode as HTMLElement | null;
    target?.scrollIntoView({ block: 'center' });
  });
  return root;
}

export function showLevelStart(
  overlay: HTMLElement,
  level: LevelDefinition,
  inventory: Inventory,
  play: () => void,
  close: () => void,
): void {
  const goals = el(
    'ul',
    { class: 'goal-list' },
    level.goals.map((goal) =>
      el('li', {}, [goalIcon(goal.type, 32), el('span', {}, [goalText(goal)])]),
    ),
  );
  const extra = el('div', { class: 'level-card' }, [
    el('p', { class: 'level-garden' }, [
      t(GARDEN_NAME[level.garden]),
      ...(level.bigBloom ? [el('span', { class: 'big-chip' }, [t('bigBloom')])] : []),
    ]),
    el('h3', { class: 'goal-heading' }, [t('goals')]),
    goals,
    el('p', { class: 'level-moves' }, [
      iconElement('moves'),
      t('movesCount', { moves: level.moves }),
    ]),
    el('h3', { class: 'goal-heading' }, [t('yourTools')]),
    el(
      'div',
      { class: 'tool-row' },
      POWER_UPS.map((kind) => {
        const label = t('powerUpCount', { tool: t(POWER_NAME[kind]), count: inventory[kind] });
        return el('span', { class: 'tool-chip', role: 'img', 'aria-label': label }, [
          iconElement(kind),
          String(inventory[kind]),
        ]);
      }),
    ),
  ]);
  showOverlay(overlay, {
    title: t('levelNumber', { level: level.id }),
    extra,
    buttons: [
      { label: t('play'), primary: true, big: true, onClick: play },
      { label: t('close'), onClick: close },
    ],
  });
}

export function showTileIntro(overlay: HTMLElement, tile: TileKind, done: () => void): void {
  const extra = el('div', { class: 'tile-intro' }, [
    tileIcon(tile, 84),
    el('h3', {}, [t(TILE_NAME[tile])]),
    el('p', {}, [t(TILE_INTRO[tile])]),
  ]);
  showOverlay(overlay, {
    title: t('newTile'),
    extra,
    buttons: [{ label: t('gotIt'), primary: true, big: true, onClick: done }],
  });
}

/** Counts a number up, so a reward feels like it is being added. */
function countUp(
  target: HTMLElement,
  to: number,
  text: (value: number) => string,
  instant: boolean,
) {
  if (instant) {
    target.textContent = text(to);
    return;
  }
  const start = performance.now() + 500;
  const step = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - start) / 800));
    target.textContent = text(Math.round(to * progress));
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  };
  target.textContent = text(0);
  requestAnimationFrame(step);
}

export interface LevelWonInfo {
  readonly level: LevelDefinition;
  readonly stars: number;
  readonly seeds: number;
  readonly xp: number;
  /** Buttons for extra celebrations, such as a level up or a chest to open. */
  readonly extraButtons: readonly PanelButton[];
  /** False when the screen comes back after a celebration, so the stars do not replay. */
  readonly animate: boolean;
  readonly reducedMotion: boolean;
  readonly playStar: (index: number) => void;
}

export function showLevelWon(
  overlay: HTMLElement,
  info: LevelWonInfo,
  next: (() => void) | null,
  map: () => void,
): void {
  const stars = starRow(info.stars, info.animate ? 'win-stars' : 'win-stars no-animation');
  const rewardValue = el('span');
  const reward = el('p', { class: 'reward' }, [iconElement('seed'), rewardValue]);
  const seedsText = (value: number) => t('rewardSeeds', { seeds: value });
  countUp(rewardValue, info.seeds, seedsText, info.reducedMotion || !info.animate);
  if (info.animate) {
    for (let i = 0; i < info.stars; i++) {
      window.setTimeout(() => info.playStar(i), 350 + i * 350);
    }
  }
  const nextButton: PanelButton[] = next
    ? [{ label: t('nextLevel'), primary: info.extraButtons.length === 0, big: true, onClick: next }]
    : [];
  showOverlay(overlay, {
    title: t('levelComplete'),
    lines: [t('levelNumber', { level: info.level.id })],
    extra: el('div', { class: 'win-body' }, [
      stars,
      reward,
      el('p', { class: 'xp-line' }, [t('xpGained', { xp: info.xp })]),
    ]),
    buttons: [...info.extraButtons, ...nextButton, { label: t('toMap'), onClick: map }],
  });
}

export function showLevelLost(
  overlay: HTMLElement,
  level: LevelDefinition,
  missing: readonly GoalProgress[],
  outOfMoves: boolean,
  retry: () => void,
  map: () => void,
  extraButtons: readonly PanelButton[] = [],
): void {
  const list = el(
    'ul',
    { class: 'goal-list goal-list-small' },
    missing
      .filter((progress) => !progress.done)
      .map((progress) =>
        el('li', {}, [
          goalIcon(progress.goal.type, 26),
          el('span', {}, [formatNumber(progress.remaining)]),
        ]),
      ),
  );
  showOverlay(overlay, {
    title: outOfMoves ? t('outOfMoves') : t('stuckTitle'),
    lines: [t('levelNumber', { level: level.id }), t('stillNeeded')],
    extra: list,
    buttons: [
      ...extraButtons,
      { label: t('tryAgain'), primary: true, big: true, onClick: retry },
      { label: t('toMap'), onClick: map },
    ],
  });
}
