import { describe, expect, it } from 'vitest';
import { createJourney, recordStars } from '../src/core/journey';
import {
  addXp,
  applyRewards,
  chestsWaiting,
  createDecorationStock,
  DECORATIONS,
  goldenChestProgress,
  levelForXp,
  levelUpRewards,
  NO_CHESTS_OPENED,
  openChest,
  titleFor,
  xpForClassic,
  xpForLevel,
  xpForLevelWin,
} from '../src/core/rewards';

function won(levels: number, stars: number) {
  let progress = createJourney();
  for (let id = 1; id <= levels; id++) {
    progress = recordStars(progress, id, stars);
  }
  return progress;
}

const BIG_BLOOMS = [10, 20, 30, 40, 50, 60];

describe('openChest', () => {
  it('always gives seeds and power-ups within the table', () => {
    for (let seed = 0; seed < 100; seed++) {
      const wooden = openChest('wooden', seed);
      const seeds = wooden.find((reward) => reward.kind === 'seeds');
      expect(seeds?.kind === 'seeds' && seeds.amount).toBeGreaterThanOrEqual(15);
      expect(seeds?.kind === 'seeds' && seeds.amount).toBeLessThanOrEqual(30);
      const powerUps = wooden.reduce((sum, r) => sum + (r.kind === 'powerUp' ? r.amount : 0), 0);
      expect(powerUps).toBe(1);
    }
  });

  it('gives bigger chests more', () => {
    const total = (type: 'silver' | 'golden') =>
      openChest(type, 3).reduce((sum, r) => sum + (r.kind === 'powerUp' ? r.amount : 0), 0);
    expect(total('silver')).toBe(2);
    expect(total('golden')).toBe(3);
  });

  it('always puts a decoration in a golden chest', () => {
    for (let seed = 0; seed < 30; seed++) {
      const decoration = openChest('golden', seed).find((r) => r.kind === 'decoration');
      expect(decoration?.kind === 'decoration' && DECORATIONS.includes(decoration.decoration)).toBe(
        true,
      );
    }
  });

  it('gives the same contents for the same seed', () => {
    expect(openChest('silver', 42)).toEqual(openChest('silver', 42));
  });
});

describe('chestsWaiting', () => {
  it('gives a wooden chest for every three levels won', () => {
    expect(chestsWaiting(won(2, 1), BIG_BLOOMS, NO_CHESTS_OPENED)).toEqual([]);
    expect(chestsWaiting(won(3, 1), BIG_BLOOMS, NO_CHESTS_OPENED)).toEqual(['wooden']);
    expect(chestsWaiting(won(7, 1), BIG_BLOOMS, NO_CHESTS_OPENED)).toEqual(['wooden', 'wooden']);
  });

  it('gives a silver chest for a Big Bloom level', () => {
    expect(chestsWaiting(won(10, 1), BIG_BLOOMS, NO_CHESTS_OPENED)).toContain('silver');
  });

  it('gives a golden chest per 30 stars', () => {
    expect(chestsWaiting(won(10, 3), BIG_BLOOMS, NO_CHESTS_OPENED)).toEqual([
      'golden',
      'silver',
      'wooden',
      'wooden',
      'wooden',
    ]);
  });

  it('leaves out chests that were opened', () => {
    const opened = { wooden: 3, silver: 1, golden: 0 };
    expect(chestsWaiting(won(10, 3), BIG_BLOOMS, opened)).toEqual(['golden']);
  });

  it('shows progress toward the next golden chest', () => {
    expect(goldenChestProgress(won(5, 3))).toBe(15);
    expect(goldenChestProgress(won(11, 3))).toBe(3);
  });
});

describe('player levels', () => {
  it('needs 100 XP for level 2 and more for each level after', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(250);
    expect(xpForLevel(4)).toBe(450);
  });

  it('finds the level for an amount of XP', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(449)).toBe(3);
  });

  it('gives the titles from Seedling to Master Gardener', () => {
    expect(titleFor(1)).toBe('seedling');
    expect(titleFor(5)).toBe('sprout');
    expect(titleFor(10)).toBe('gardener');
    expect(titleFor(20)).toBe('headGardener');
    expect(titleFor(40)).toBe('masterGardener');
  });

  it('gives XP for wins, more with stars and on Big Bloom levels', () => {
    expect(xpForLevelWin(1, false)).toBe(50);
    expect(xpForLevelWin(3, false)).toBe(70);
    expect(xpForLevelWin(3, true)).toBe(140);
  });

  it('gives Classic XP for the score, with a cap', () => {
    expect(xpForClassic(0)).toBe(10);
    expect(xpForClassic(1240)).toBe(22);
    expect(xpForClassic(100000)).toBe(80);
  });
});

describe('addXp', () => {
  it('reports a level up with its rewards', () => {
    const gain = addXp(90, 20);
    expect(gain.xp).toBe(110);
    expect(gain.levelBefore).toBe(1);
    expect(gain.levelAfter).toBe(2);
    expect(gain.rewards).toEqual(levelUpRewards(2));
  });

  it('gives rewards for every level passed at once', () => {
    expect(addXp(0, 460).rewards).toHaveLength(levelUpRewards(2).length * 3);
  });

  it('gives nothing extra without a level up', () => {
    expect(addXp(0, 50).rewards).toEqual([]);
  });
});

describe('applyRewards', () => {
  it('adds seeds, power-ups and decorations', () => {
    const wallet = {
      seeds: 10,
      inventory: { shovel: 1, rake: 0, sunbeam: 0, replant: 0 },
      decorations: createDecorationStock(),
      other: 'kept',
    };
    const next = applyRewards(wallet, [
      { kind: 'seeds', amount: 25 },
      { kind: 'powerUp', powerUp: 'rake', amount: 2 },
      { kind: 'decoration', decoration: 'lantern' },
    ]);
    expect(next.seeds).toBe(35);
    expect(next.inventory.rake).toBe(2);
    expect(next.inventory.shovel).toBe(1);
    expect(next.decorations.lantern).toBe(1);
    expect(next.other).toBe('kept');
    expect(wallet.seeds).toBe(10);
  });
});
