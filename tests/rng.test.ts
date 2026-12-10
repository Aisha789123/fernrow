import { describe, expect, it } from 'vitest';
import { createRng, hashString, pickWeighted, randomInt } from '../src/core/rng';

function take(seed: number, count: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => rng.next());
}

describe('createRng', () => {
  it('gives the same sequence for the same seed', () => {
    expect(take(42, 20)).toEqual(take(42, 20));
  });

  it('gives a different sequence for another seed', () => {
    expect(take(42, 5)).not.toEqual(take(43, 5));
  });

  it('stays between 0 and 1', () => {
    for (const value of take(7, 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('can continue from its stored state', () => {
    const rng = createRng(99);
    rng.next();
    rng.next();
    const resumed = createRng(rng.state);
    expect(resumed.next()).toBe(rng.next());
  });
});

describe('hashString', () => {
  it('is stable and unsigned', () => {
    expect(hashString('fernrow-2026-12-11')).toBe(hashString('fernrow-2026-12-11'));
    expect(hashString('a')).toBeGreaterThanOrEqual(0);
  });

  it('differs for different text', () => {
    expect(hashString('fernrow-2026-12-11')).not.toBe(hashString('fernrow-2026-12-12'));
  });

  it('matches the known FNV-1a value', () => {
    expect(hashString('')).toBe(0x811c9dc5);
    expect(hashString('a')).toBe(0xe40c292c);
  });
});

describe('randomInt', () => {
  it('stays within range and reaches every value', () => {
    const rng = createRng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const value = randomInt(rng, 6);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(6);
      seen.add(value);
    }
    expect(seen.size).toBe(6);
  });
});

describe('pickWeighted', () => {
  it('never picks an item with weight 0', () => {
    const rng = createRng(5);
    const items = [
      { name: 'never', weight: 0 },
      { name: 'always', weight: 1 },
    ];
    for (let i = 0; i < 100; i++) {
      expect(pickWeighted(rng, items).name).toBe('always');
    }
  });

  it('follows the weights roughly', () => {
    const rng = createRng(11);
    const items = [
      { name: 'rare', weight: 1 },
      { name: 'common', weight: 3 },
    ];
    let common = 0;
    for (let i = 0; i < 4000; i++) {
      if (pickWeighted(rng, items).name === 'common') {
        common++;
      }
    }
    expect(common / 4000).toBeGreaterThan(0.7);
    expect(common / 4000).toBeLessThan(0.8);
  });

  it('throws on an empty list', () => {
    expect(() => pickWeighted(createRng(1), [])).toThrow();
  });
});
