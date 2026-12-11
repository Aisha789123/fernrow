export const MAX_COMBO_MULTIPLIER = 4;
export const MOVES_BEFORE_COMBO_RESET = 3;
export const SEEDS_PER_LINE = 1;
export const SEEDS_PER_BLOOM = 2;
export const POINTS_PER_BONUS_SEED = 500;
export const PERFECT_CLEAR_BONUS = 500;
export const SEEDS_PER_MILESTONE = 5;
export const CLASSIC_MILESTONE = 1000;

export interface ComboState {
  readonly combo: number;
  readonly movesWithoutClear: number;
}

export function placementPoints(cellCount: number): number {
  return cellCount;
}

export function comboMultiplier(combo: number): number {
  if (combo <= 1) {
    return 1;
  }
  return Math.min(MAX_COMBO_MULTIPLIER, 1 + 0.5 * (combo - 1));
}

/** `combo` is the combo after this move has been counted. */
export function linePoints(clearedCells: number, lines: number, combo: number): number {
  return Math.round(10 * clearedCells * lines * comboMultiplier(combo));
}

export function nextCombo(state: ComboState, linesCleared: number): ComboState {
  if (linesCleared > 0) {
    return { combo: state.combo + 1, movesWithoutClear: 0 };
  }
  const movesWithoutClear = state.movesWithoutClear + 1;
  return {
    combo: movesWithoutClear >= MOVES_BEFORE_COMBO_RESET ? 0 : state.combo,
    movesWithoutClear,
  };
}

export function endBonusSeeds(score: number): number {
  return Math.floor(score / POINTS_PER_BONUS_SEED);
}

export type Praise = 'nice' | 'great' | 'blooming' | 'perfect';

/** The word shown after a big move: 2 lines, 3 lines, 4 or more, or an empty board. */
export function praiseFor(lines: number, perfectClear: boolean): Praise | null {
  if (perfectClear) {
    return 'perfect';
  }
  if (lines >= 4) {
    return 'blooming';
  }
  if (lines === 3) {
    return 'great';
  }
  return lines === 2 ? 'nice' : null;
}

/** How many multiples of `step` a score passed on its way from `before` to `after`. */
export function scoreMilestones(before: number, after: number, step: number | null): number {
  if (!step || after <= before) {
    return 0;
  }
  return Math.floor(after / step) - Math.floor(before / step);
}
