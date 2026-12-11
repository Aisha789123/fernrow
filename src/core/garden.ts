import type { StreakMilestone } from './streak';

/**
 * The version 1 garden: twelve plots in a grid. It is only read to move old saves over to the
 * garden scene in `garden2.ts`; the streak plants defined here are still used there.
 */

export const LEGACY_PLOT_COUNT = 12;

export const LEGACY_PLANT_KINDS = ['fern', 'tulip', 'sunflower', 'lavender', 'tree'] as const;
export type LegacyPlantKind = (typeof LEGACY_PLANT_KINDS)[number];

export const SPECIAL_PLANTS = ['goldenFern', 'cherryTree', 'moonflower', 'oldOak'] as const;
export type SpecialPlant = (typeof SPECIAL_PLANTS)[number];

export const SPECIAL_FOR_MILESTONE: Record<StreakMilestone, SpecialPlant> = {
  7: 'goldenFern',
  30: 'cherryTree',
  100: 'moonflower',
  365: 'oldOak',
};

export const LEGACY_STAGES = ['seed', 'sprout', 'bloom'] as const;
export type LegacyStage = (typeof LEGACY_STAGES)[number];

export interface Plot {
  readonly kind: LegacyPlantKind | SpecialPlant;
  readonly stage: LegacyStage;
}

export interface GardenState {
  readonly plots: readonly (Plot | null)[];
  readonly extraSpecials: readonly SpecialPlant[];
}

export function isSpecial(kind: LegacyPlantKind | SpecialPlant): kind is SpecialPlant {
  return (SPECIAL_PLANTS as readonly string[]).includes(kind);
}
