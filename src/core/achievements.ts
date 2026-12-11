/** Lifetime statistics and the achievements built on them. */

export interface Stats {
  readonly gamesPlayed: number;
  readonly piecesPlaced: number;
  readonly linesCleared: number;
  readonly bestCombo: number;
  readonly perfectClears: number;
  readonly flowers: number;
  readonly stones: number;
  readonly ice: number;
  readonly weeds: number;
  readonly bees: number;
  readonly powerUpsUsed: number;
  readonly chestsOpened: number;
  readonly harvests: number;
}

export type StatKey = keyof Stats;

export const STAT_KEYS: readonly StatKey[] = [
  'gamesPlayed',
  'piecesPlaced',
  'linesCleared',
  'bestCombo',
  'perfectClears',
  'flowers',
  'stones',
  'ice',
  'weeds',
  'bees',
  'powerUpsUsed',
  'chestsOpened',
  'harvests',
];

/** Statistics that keep the highest value seen instead of adding up. */
const BEST_OF: ReadonlySet<StatKey> = new Set(['bestCombo']);

export function createStats(): Stats {
  return Object.fromEntries(STAT_KEYS.map((key) => [key, 0])) as unknown as Stats;
}

export function recordStats(stats: Stats, change: Partial<Stats>): Stats {
  const next: Record<StatKey, number> = { ...stats };
  for (const key of STAT_KEYS) {
    const value = change[key];
    if (value !== undefined) {
      next[key] = BEST_OF.has(key) ? Math.max(next[key], value) : next[key] + value;
    }
  }
  return next;
}

/** Everything achievements look at: the statistics plus progress kept elsewhere. */
export interface AchievementContext {
  readonly stats: Stats;
  readonly levelsWon: number;
  readonly totalStars: number;
  /** Stars per garden, out of 60 each. */
  readonly gardenStars: Readonly<Record<'spring' | 'sunflower' | 'moonlit', number>>;
  readonly bestScore: number;
  readonly bestStreak: number;
  readonly playerLevel: number;
  readonly beauty: number;
  readonly visitors: number;
}

export type AchievementTier = 'bronze' | 'silver' | 'gold';

export interface Achievement {
  readonly id: string;
  readonly icon: string;
  readonly tier: AchievementTier;
  readonly target: number;
  readonly value: (context: AchievementContext) => number;
}

const stat =
  (key: StatKey) =>
  (context: AchievementContext): number =>
    context.stats[key];

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'firstBloom', icon: 'map', tier: 'bronze', target: 1, value: (c) => c.levelsWon },
  { id: 'tenLevels', icon: 'map', tier: 'silver', target: 10, value: (c) => c.levelsWon },
  { id: 'thirtyLevels', icon: 'map', tier: 'silver', target: 30, value: (c) => c.levelsWon },
  { id: 'journeyDone', icon: 'map', tier: 'gold', target: 60, value: (c) => c.levelsWon },
  {
    id: 'springStars',
    icon: 'star',
    tier: 'silver',
    target: 60,
    value: (c) => c.gardenStars.spring,
  },
  {
    id: 'sunflowerStars',
    icon: 'star',
    tier: 'gold',
    target: 60,
    value: (c) => c.gardenStars.sunflower,
  },
  {
    id: 'moonlitStars',
    icon: 'star',
    tier: 'gold',
    target: 60,
    value: (c) => c.gardenStars.moonlit,
  },
  { id: 'hundredStars', icon: 'star', tier: 'gold', target: 100, value: (c) => c.totalStars },
  { id: 'comboThree', icon: 'flame', tier: 'bronze', target: 3, value: stat('bestCombo') },
  { id: 'comboFive', icon: 'flame', tier: 'silver', target: 5, value: stat('bestCombo') },
  { id: 'comboEight', icon: 'flame', tier: 'gold', target: 8, value: stat('bestCombo') },
  { id: 'hundredLines', icon: 'lines', tier: 'bronze', target: 100, value: stat('linesCleared') },
  { id: 'thousandLines', icon: 'lines', tier: 'gold', target: 1000, value: stat('linesCleared') },
  { id: 'perfectGarden', icon: 'sunbeam', tier: 'silver', target: 1, value: stat('perfectClears') },
  { id: 'perfectTen', icon: 'sunbeam', tier: 'gold', target: 10, value: stat('perfectClears') },
  { id: 'score2000', icon: 'trophy', tier: 'bronze', target: 2000, value: (c) => c.bestScore },
  { id: 'score5000', icon: 'trophy', tier: 'silver', target: 5000, value: (c) => c.bestScore },
  { id: 'flowerPicker', icon: 'flower', tier: 'silver', target: 100, value: stat('flowers') },
  { id: 'stoneBreaker', icon: 'stone', tier: 'silver', target: 50, value: stat('stones') },
  { id: 'iceMelter', icon: 'ice', tier: 'silver', target: 50, value: stat('ice') },
  { id: 'weedPuller', icon: 'weed', tier: 'silver', target: 50, value: stat('weeds') },
  { id: 'beeKeeper', icon: 'bee', tier: 'silver', target: 25, value: stat('bees') },
  { id: 'toolUser', icon: 'shovel', tier: 'bronze', target: 10, value: stat('powerUpsUsed') },
  { id: 'chestOpener', icon: 'chest', tier: 'silver', target: 10, value: stat('chestsOpened') },
  { id: 'streakWeek', icon: 'wateringCan', tier: 'silver', target: 7, value: (c) => c.bestStreak },
  { id: 'streakMonth', icon: 'wateringCan', tier: 'gold', target: 30, value: (c) => c.bestStreak },
  { id: 'firstVisitor', icon: 'birdhouse', tier: 'bronze', target: 1, value: (c) => c.visitors },
  { id: 'greenThumb', icon: 'replant', tier: 'silver', target: 20, value: stat('harvests') },
  { id: 'beautifulGarden', icon: 'fountain', tier: 'gold', target: 60, value: (c) => c.beauty },
  { id: 'gardenerTitle', icon: 'seed', tier: 'gold', target: 10, value: (c) => c.playerLevel },
];

export interface AchievementProgress {
  readonly achievement: Achievement;
  readonly value: number;
  readonly unlocked: boolean;
}

export function achievementProgress(
  context: AchievementContext,
  unlocked: readonly string[],
): AchievementProgress[] {
  return ACHIEVEMENTS.map((achievement) => {
    const value = Math.min(achievement.target, achievement.value(context));
    return {
      achievement,
      value,
      unlocked: unlocked.includes(achievement.id) || value >= achievement.target,
    };
  });
}

/** Achievements reached now that were not unlocked before. Once unlocked, they stay unlocked. */
export function newlyUnlocked(context: AchievementContext, unlocked: readonly string[]): string[] {
  return ACHIEVEMENTS.filter(
    (achievement) =>
      !unlocked.includes(achievement.id) && achievement.value(context) >= achievement.target,
  ).map((achievement) => achievement.id);
}
