import { describe, expect, it } from 'vitest';
import { isSpecial, SPECIAL_FOR_MILESTONE, SPECIAL_PLANTS } from '../src/core/garden';

describe('special plants', () => {
  it('belong to the streak milestones', () => {
    expect(SPECIAL_FOR_MILESTONE[7]).toBe('goldenFern');
    expect(SPECIAL_FOR_MILESTONE[30]).toBe('cherryTree');
    expect(SPECIAL_FOR_MILESTONE[100]).toBe('moonflower');
    expect(SPECIAL_FOR_MILESTONE[365]).toBe('oldOak');
    expect(SPECIAL_PLANTS).toHaveLength(4);
  });

  it('can be told apart from ordinary plants', () => {
    expect(isSpecial('oldOak')).toBe(true);
    expect(isSpecial('fern')).toBe(false);
  });
});
