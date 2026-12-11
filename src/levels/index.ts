import type { GardenId, LevelDefinition } from '../core/level';
import { MOONLIT_LEVELS } from './moonlit';
import { SPRING_LEVELS } from './spring';
import { SUNFLOWER_LEVELS } from './sunflower';

export const LEVELS: readonly LevelDefinition[] = [
  ...SPRING_LEVELS,
  ...SUNFLOWER_LEVELS,
  ...MOONLIT_LEVELS,
];

export interface GardenInfo {
  readonly id: GardenId;
  readonly firstLevel: number;
  readonly lastLevel: number;
  /** Total stars needed across all levels before this garden opens. */
  readonly starsToOpen: number;
}

const SPRING_MEADOW: GardenInfo = { id: 'spring', firstLevel: 1, lastLevel: 20, starsToOpen: 0 };

export const GARDENS: readonly GardenInfo[] = [
  SPRING_MEADOW,
  { id: 'sunflower', firstLevel: 21, lastLevel: 40, starsToOpen: 40 },
  { id: 'moonlit', firstLevel: 41, lastLevel: 60, starsToOpen: 85 },
];

export function getLevel(id: number): LevelDefinition | null {
  return LEVELS.find((level) => level.id === id) ?? null;
}

export function gardenOf(levelId: number): GardenInfo {
  return (
    GARDENS.find((garden) => levelId >= garden.firstLevel && levelId <= garden.lastLevel) ??
    SPRING_MEADOW
  );
}
