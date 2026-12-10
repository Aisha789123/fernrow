import type { StreakMilestone } from './streak';

export const GARDEN_COLUMNS = 3;
export const GARDEN_ROWS = 4;
export const PLOT_COUNT = GARDEN_COLUMNS * GARDEN_ROWS;

export const PLANT_KINDS = ['fern', 'tulip', 'sunflower', 'lavender', 'tree'] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];

export const SPECIAL_PLANTS = ['goldenFern', 'cherryTree', 'moonflower', 'oldOak'] as const;
export type SpecialPlant = (typeof SPECIAL_PLANTS)[number];

export const SPECIAL_FOR_MILESTONE: Record<StreakMilestone, SpecialPlant> = {
  7: 'goldenFern',
  30: 'cherryTree',
  100: 'moonflower',
  365: 'oldOak',
};

export const STAGES = ['seed', 'sprout', 'bloom'] as const;
export type Stage = (typeof STAGES)[number];

/** Seeds it costs to reach each stage. */
export const STAGE_COST: Record<Stage, number> = { seed: 5, sprout: 10, bloom: 20 };

export interface Plot {
  readonly kind: PlantKind | SpecialPlant;
  readonly stage: Stage;
}

export interface GardenState {
  /** PLOT_COUNT plots in reading order; `null` is an empty plot. */
  readonly plots: readonly (Plot | null)[];
  /** Special plants that arrived while every plot was taken. */
  readonly extraSpecials: readonly SpecialPlant[];
}

export interface Purchase {
  readonly garden: GardenState;
  readonly seeds: number;
}

export function createGarden(): GardenState {
  return { plots: new Array<Plot | null>(PLOT_COUNT).fill(null), extraSpecials: [] };
}

export function isSpecial(kind: PlantKind | SpecialPlant): kind is SpecialPlant {
  return (SPECIAL_PLANTS as readonly string[]).includes(kind);
}

/** The stage a plot grows into next, or `null` when it is already in bloom. */
export function nextStage(plot: Plot | null): Stage | null {
  if (!plot) {
    return 'seed';
  }
  return STAGES[STAGES.indexOf(plot.stage) + 1] ?? null;
}

export function nextStepCost(plot: Plot | null): number | null {
  const stage = nextStage(plot);
  return stage ? STAGE_COST[stage] : null;
}

function withPlot(garden: GardenState, index: number, plot: Plot): GardenState {
  return { ...garden, plots: garden.plots.map((current, i) => (i === index ? plot : current)) };
}

/** Returns `null` when the plot is taken or there are not enough seeds. */
export function plant(
  garden: GardenState,
  seeds: number,
  index: number,
  kind: PlantKind,
): Purchase | null {
  if (index < 0 || index >= PLOT_COUNT || garden.plots[index] !== null) {
    return null;
  }
  const cost = STAGE_COST.seed;
  if (seeds < cost) {
    return null;
  }
  return { garden: withPlot(garden, index, { kind, stage: 'seed' }), seeds: seeds - cost };
}

/** Returns `null` when there is nothing to grow or there are not enough seeds. */
export function grow(garden: GardenState, seeds: number, index: number): Purchase | null {
  const plot = garden.plots[index];
  const stage = plot ? nextStage(plot) : null;
  if (!plot || !stage || seeds < STAGE_COST[stage]) {
    return null;
  }
  return {
    garden: withPlot(garden, index, { ...plot, stage }),
    seeds: seeds - STAGE_COST[stage],
  };
}

export function hasSpecial(garden: GardenState, special: SpecialPlant): boolean {
  return (
    garden.extraSpecials.includes(special) || garden.plots.some((plot) => plot?.kind === special)
  );
}

/** Adds a special plant in bloom on the first free plot, or to the extra row. Each one comes once. */
export function addSpecialPlant(garden: GardenState, special: SpecialPlant): GardenState {
  if (hasSpecial(garden, special)) {
    return garden;
  }
  const free = garden.plots.indexOf(null);
  if (free === -1) {
    return { ...garden, extraSpecials: [...garden.extraSpecials, special] };
  }
  return withPlot(garden, free, { kind: special, stage: 'bloom' });
}
