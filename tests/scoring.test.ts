import { describe, expect, it } from 'vitest';
import {
  comboMultiplier,
  endBonusSeeds,
  linePoints,
  nextCombo,
  placementPoints,
  praiseFor,
  scoreMilestones,
} from '../src/core/scoring';

describe('placementPoints', () => {
  it('gives one point per cell', () => {
    expect(placementPoints(1)).toBe(1);
    expect(placementPoints(9)).toBe(9);
  });
});

describe('linePoints', () => {
  it('gives 80 points for one row', () => {
    expect(linePoints(8, 1, 1)).toBe(80);
  });

  it('gives 300 points for a row and a column together', () => {
    expect(linePoints(15, 2, 1)).toBe(300);
  });

  it('gives 320 points for two rows together', () => {
    expect(linePoints(16, 2, 1)).toBe(320);
  });

  it('gives nothing without lines', () => {
    expect(linePoints(0, 0, 0)).toBe(0);
  });

  it('applies the combo multiplier', () => {
    expect(linePoints(8, 1, 2)).toBe(120);
    expect(linePoints(8, 1, 3)).toBe(160);
    expect(linePoints(15, 2, 2)).toBe(450);
  });

  it('stops growing at four times', () => {
    expect(linePoints(8, 1, 7)).toBe(320);
    expect(linePoints(8, 1, 20)).toBe(320);
  });
});

describe('comboMultiplier', () => {
  it('follows 1 + 0.5 × (combo − 1)', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(2)).toBe(1.5);
    expect(comboMultiplier(3)).toBe(2);
    expect(comboMultiplier(6)).toBe(3.5);
  });

  it('is at most 4', () => {
    expect(comboMultiplier(7)).toBe(4);
    expect(comboMultiplier(8)).toBe(4);
    expect(comboMultiplier(100)).toBe(4);
  });
});

describe('nextCombo', () => {
  it('goes up by one for every move that clears a line', () => {
    expect(nextCombo({ combo: 0, movesWithoutClear: 0 }, 1)).toEqual({
      combo: 1,
      movesWithoutClear: 0,
    });
    expect(nextCombo({ combo: 1, movesWithoutClear: 2 }, 3)).toEqual({
      combo: 2,
      movesWithoutClear: 0,
    });
  });

  it('survives two moves without a clear', () => {
    let state = { combo: 3, movesWithoutClear: 0 };
    state = nextCombo(state, 0);
    state = nextCombo(state, 0);
    expect(state).toEqual({ combo: 3, movesWithoutClear: 2 });
  });

  it('drops to zero after three moves in a row without a clear', () => {
    let state = { combo: 3, movesWithoutClear: 0 };
    state = nextCombo(state, 0);
    state = nextCombo(state, 0);
    state = nextCombo(state, 0);
    expect(state.combo).toBe(0);
  });
});

describe('endBonusSeeds', () => {
  it('gives one seed per 500 points, rounded down', () => {
    expect(endBonusSeeds(0)).toBe(0);
    expect(endBonusSeeds(499)).toBe(0);
    expect(endBonusSeeds(500)).toBe(1);
    expect(endBonusSeeds(1240)).toBe(2);
  });
});

describe('praiseFor', () => {
  it('praises two, three and four or more lines', () => {
    expect(praiseFor(0, false)).toBeNull();
    expect(praiseFor(1, false)).toBeNull();
    expect(praiseFor(2, false)).toBe('nice');
    expect(praiseFor(3, false)).toBe('great');
    expect(praiseFor(4, false)).toBe('blooming');
    expect(praiseFor(6, false)).toBe('blooming');
  });

  it('puts an empty board above everything', () => {
    expect(praiseFor(1, true)).toBe('perfect');
    expect(praiseFor(4, true)).toBe('perfect');
  });
});

describe('scoreMilestones', () => {
  it('counts the multiples passed', () => {
    expect(scoreMilestones(950, 1010, 1000)).toBe(1);
    expect(scoreMilestones(900, 3100, 1000)).toBe(3);
    expect(scoreMilestones(1000, 1500, 1000)).toBe(0);
  });

  it('is off without a step', () => {
    expect(scoreMilestones(0, 5000, null)).toBe(0);
  });
});
