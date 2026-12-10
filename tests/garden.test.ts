import { describe, expect, it } from 'vitest';
import {
  addSpecialPlant,
  createGarden,
  type GardenState,
  grow,
  hasSpecial,
  isSpecial,
  nextStage,
  nextStepCost,
  plant,
  PLOT_COUNT,
  SPECIAL_FOR_MILESTONE,
} from '../src/core/garden';

function fullGarden(): GardenState {
  return {
    plots: new Array(PLOT_COUNT).fill({ kind: 'fern', stage: 'bloom' }),
    extraSpecials: [],
  };
}

describe('createGarden', () => {
  it('has 12 empty plots', () => {
    const garden = createGarden();
    expect(garden.plots).toHaveLength(12);
    expect(garden.plots.every((plot) => plot === null)).toBe(true);
    expect(garden.extraSpecials).toEqual([]);
  });
});

describe('nextStage and nextStepCost', () => {
  it('goes from empty to seed, sprout and bloom', () => {
    expect(nextStage(null)).toBe('seed');
    expect(nextStage({ kind: 'tulip', stage: 'seed' })).toBe('sprout');
    expect(nextStage({ kind: 'tulip', stage: 'sprout' })).toBe('bloom');
    expect(nextStage({ kind: 'tulip', stage: 'bloom' })).toBeNull();
  });

  it('costs 5, 10 and 20 seeds', () => {
    expect(nextStepCost(null)).toBe(5);
    expect(nextStepCost({ kind: 'tulip', stage: 'seed' })).toBe(10);
    expect(nextStepCost({ kind: 'tulip', stage: 'sprout' })).toBe(20);
    expect(nextStepCost({ kind: 'tulip', stage: 'bloom' })).toBeNull();
  });
});

describe('plant', () => {
  it('puts a seed in an empty plot for 5 seeds', () => {
    const result = plant(createGarden(), 12, 4, 'sunflower');
    expect(result?.seeds).toBe(7);
    expect(result?.garden.plots[4]).toEqual({ kind: 'sunflower', stage: 'seed' });
  });

  it('refuses without enough seeds', () => {
    expect(plant(createGarden(), 4, 0, 'fern')).toBeNull();
  });

  it('refuses a plot that is taken', () => {
    const first = plant(createGarden(), 20, 0, 'fern');
    expect(first && plant(first.garden, first.seeds, 0, 'tulip')).toBeNull();
  });

  it('refuses a plot outside the garden', () => {
    expect(plant(createGarden(), 20, 12, 'fern')).toBeNull();
    expect(plant(createGarden(), 20, -1, 'fern')).toBeNull();
  });

  it('does not change the old garden', () => {
    const garden = createGarden();
    plant(garden, 20, 0, 'fern');
    expect(garden.plots[0]).toBeNull();
  });
});

describe('grow', () => {
  it('grows a plant all the way for 35 seeds in total', () => {
    let state = { garden: createGarden(), seeds: 40 };
    state = plant(state.garden, state.seeds, 2, 'lavender') ?? state;
    state = grow(state.garden, state.seeds, 2) ?? state;
    expect(state.garden.plots[2]?.stage).toBe('sprout');
    state = grow(state.garden, state.seeds, 2) ?? state;
    expect(state.garden.plots[2]?.stage).toBe('bloom');
    expect(state.seeds).toBe(5);
  });

  it('refuses without enough seeds', () => {
    const planted = plant(createGarden(), 14, 0, 'tree');
    expect(planted?.seeds).toBe(9);
    expect(planted && grow(planted.garden, planted.seeds, 0)).toBeNull();
  });

  it('refuses an empty plot or a plant in bloom', () => {
    expect(grow(createGarden(), 100, 0)).toBeNull();
    expect(grow(fullGarden(), 100, 0)).toBeNull();
  });
});

describe('special plants', () => {
  it('belong to the streak milestones', () => {
    expect(SPECIAL_FOR_MILESTONE[7]).toBe('goldenFern');
    expect(SPECIAL_FOR_MILESTONE[30]).toBe('cherryTree');
    expect(SPECIAL_FOR_MILESTONE[100]).toBe('moonflower');
    expect(SPECIAL_FOR_MILESTONE[365]).toBe('oldOak');
    expect(isSpecial('oldOak')).toBe(true);
    expect(isSpecial('fern')).toBe(false);
  });

  it('arrive in bloom on the first free plot', () => {
    const planted = plant(createGarden(), 5, 0, 'fern');
    const garden = addSpecialPlant(planted?.garden ?? createGarden(), 'goldenFern');
    expect(garden.plots[1]).toEqual({ kind: 'goldenFern', stage: 'bloom' });
    expect(hasSpecial(garden, 'goldenFern')).toBe(true);
  });

  it('go to the extra row when every plot is taken', () => {
    const garden = addSpecialPlant(fullGarden(), 'cherryTree');
    expect(garden.extraSpecials).toEqual(['cherryTree']);
    expect(hasSpecial(garden, 'cherryTree')).toBe(true);
  });

  it('come only once each', () => {
    const once = addSpecialPlant(createGarden(), 'moonflower');
    expect(addSpecialPlant(once, 'moonflower')).toBe(once);
    const full = addSpecialPlant(fullGarden(), 'oldOak');
    expect(addSpecialPlant(full, 'oldOak')).toBe(full);
  });
});
