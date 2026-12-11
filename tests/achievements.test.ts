import { describe, expect, it } from 'vitest';
import {
  type AchievementContext,
  achievementProgress,
  ACHIEVEMENTS,
  createStats,
  newlyUnlocked,
  recordStats,
} from '../src/core/achievements';

function context(overrides: Partial<AchievementContext> = {}): AchievementContext {
  return {
    stats: createStats(),
    levelsWon: 0,
    totalStars: 0,
    gardenStars: { spring: 0, sunflower: 0, moonlit: 0 },
    bestScore: 0,
    bestStreak: 0,
    playerLevel: 1,
    beauty: 0,
    visitors: 0,
    ...overrides,
  };
}

describe('recordStats', () => {
  it('adds counts together', () => {
    let stats = recordStats(createStats(), { linesCleared: 3, flowers: 1 });
    stats = recordStats(stats, { linesCleared: 2 });
    expect(stats.linesCleared).toBe(5);
    expect(stats.flowers).toBe(1);
  });

  it('keeps the best combo instead of adding', () => {
    let stats = recordStats(createStats(), { bestCombo: 4 });
    stats = recordStats(stats, { bestCombo: 2 });
    expect(stats.bestCombo).toBe(4);
  });
});

describe('achievements', () => {
  it('has 30 achievements with different ids', () => {
    expect(ACHIEVEMENTS).toHaveLength(30);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(30);
  });

  it('unlocks First Bloom when the first level is won', () => {
    expect(newlyUnlocked(context(), [])).toEqual([]);
    expect(newlyUnlocked(context({ levelsWon: 1 }), [])).toEqual(['firstBloom']);
  });

  it('unlocks a combo of five and the smaller combo with it', () => {
    const stats = recordStats(createStats(), { bestCombo: 5 });
    expect(newlyUnlocked(context({ stats }), [])).toEqual(['comboThree', 'comboFive']);
  });

  it('reports each achievement only once', () => {
    expect(newlyUnlocked(context({ levelsWon: 1 }), ['firstBloom'])).toEqual([]);
  });

  it('knows all stars of a garden', () => {
    const ids = newlyUnlocked(
      context({ gardenStars: { spring: 60, sunflower: 0, moonlit: 0 } }),
      [],
    );
    expect(ids).toContain('springStars');
  });

  it('unlocks Perfect Garden, the first visitor and a 7-day streak', () => {
    const stats = recordStats(createStats(), { perfectClears: 1 });
    const ids = newlyUnlocked(context({ stats, visitors: 1, bestStreak: 7 }), []);
    expect(ids).toEqual(expect.arrayContaining(['perfectGarden', 'firstVisitor', 'streakWeek']));
  });

  it('shows progress capped at the target and keeps unlocked ones unlocked', () => {
    const stats = recordStats(createStats(), { linesCleared: 150 });
    const lines = achievementProgress(context({ stats }), []).find(
      (item) => item.achievement.id === 'hundredLines',
    );
    expect(lines?.value).toBe(100);
    expect(lines?.unlocked).toBe(true);
    const kept = achievementProgress(context(), ['journeyDone']).find(
      (item) => item.achievement.id === 'journeyDone',
    );
    expect(kept?.unlocked).toBe(true);
  });
});
