import type { Goal, GoalType } from '../core/level';
import type { TileKind } from '../core/tiles';
import { formatNumber, t, type TextKey } from '../i18n';
import { LIGHT_THEME } from '../theme';
import { ICONS } from './icons';
import { drawGlossyBlock } from './sprites';
import { drawTile } from './tileArt';

const GOAL_TILE: Partial<Record<GoalType, TileKind>> = {
  flowers: 'flower',
  stones: 'stone',
  ice: 'ice',
  weeds: 'weed',
};

/** A small picture of a tile, drawn with the same art as the board. */
export function tileIcon(kind: TileKind, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(size * ratio);
  canvas.height = Math.round(size * ratio);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(ratio, ratio);
    if (kind === 'ice' || kind === 'bee' || kind === 'goldenSeed') {
      drawGlossyBlock(ctx, LIGHT_THEME.blocks[3] ?? '#5AB0F0', 0, 0, size);
    }
    drawTile(ctx, kind, 0, 0, size);
  }
  return canvas;
}

export function goalIcon(type: GoalType, size = 22): HTMLElement {
  const tile = GOAL_TILE[type];
  if (tile) {
    return tileIcon(tile, size);
  }
  const holder = document.createElement('span');
  holder.className = 'icon';
  holder.innerHTML = type === 'lines' ? ICONS.lines : ICONS.star;
  return holder;
}

const GOAL_TEXT: Record<GoalType, TextKey> = {
  flowers: 'goalFlowers',
  lines: 'goalLines',
  score: 'goalScore',
  stones: 'goalStones',
  ice: 'goalIce',
  weeds: 'goalWeeds',
};

export function goalText(goal: Goal): string {
  const count = 'target' in goal ? formatNumber(goal.target) : '';
  return t(GOAL_TEXT[goal.type], { count });
}
