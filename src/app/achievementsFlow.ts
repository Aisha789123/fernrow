import {
  type AchievementContext,
  achievementProgress,
  ACHIEVEMENTS,
  newlyUnlocked,
  STAT_KEYS,
} from '../core/achievements';
import { beauty, visitors } from '../core/garden2';
import { totalStars } from '../core/journey';
import { levelForXp } from '../core/rewards';
import { t, type TextKey } from '../i18n';
import { GARDENS } from '../levels';
import { createAchievementsScreen, showAchievementToast } from '../ui/achievementsView';
import { getSave, nav, show, updateSave } from './context';

function gardenStars(firstLevel: number, lastLevel: number): number {
  const { stars } = getSave().journey;
  let total = 0;
  for (let id = firstLevel; id <= lastLevel; id++) {
    total += stars[id] ?? 0;
  }
  return total;
}

function achievementContext(): AchievementContext {
  const save = getSave();
  const now = Date.now();
  const starsOf = (id: 'spring' | 'sunflower' | 'moonlit') => {
    const garden = GARDENS.find((item) => item.id === id);
    return garden ? gardenStars(garden.firstLevel, garden.lastLevel) : 0;
  };
  return {
    stats: save.stats,
    levelsWon: Object.keys(save.journey.stars).length,
    totalStars: totalStars(save.journey),
    gardenStars: {
      spring: starsOf('spring'),
      sunflower: starsOf('sunflower'),
      moonlit: starsOf('moonlit'),
    },
    bestScore: save.bestScore,
    bestStreak: save.streak.best,
    playerLevel: levelForXp(save.xp),
    beauty: beauty(save.garden, now),
    visitors: visitors(save.garden, now).length,
  };
}

/** Unlocks any achievements reached and shows a short note for each. */
export function checkAchievements(): void {
  const unlocked = getSave().achievements;
  const fresh = newlyUnlocked(achievementContext(), unlocked);
  if (fresh.length === 0) {
    return;
  }
  updateSave({ achievements: [...unlocked, ...fresh] });
  fresh.forEach((id, i) => {
    const achievement = ACHIEVEMENTS.find((item) => item.id === id);
    if (achievement) {
      window.setTimeout(() => showAchievementToast(achievement), i * 600);
    }
  });
}

const STAT_LABELS: Record<(typeof STAT_KEYS)[number], TextKey> = {
  gamesPlayed: 'statGamesPlayed',
  piecesPlaced: 'statPiecesPlaced',
  linesCleared: 'statLinesCleared',
  bestCombo: 'statBestCombo',
  perfectClears: 'statPerfectClears',
  flowers: 'statFlowers',
  stones: 'statStones',
  ice: 'statIce',
  weeds: 'statWeeds',
  bees: 'statBees',
  powerUpsUsed: 'statPowerUpsUsed',
  chestsOpened: 'statChestsOpened',
  harvests: 'statHarvests',
};

export function showAchievements(): void {
  checkAchievements();
  const save = getSave();
  const context = achievementContext();
  const lines = [
    { label: t('statLevelsWon'), value: context.levelsWon },
    { label: t('statStars'), value: context.totalStars },
    { label: t('statBestScore'), value: save.bestScore },
    { label: t('statLongestStreak'), value: save.streak.best },
    ...STAT_KEYS.map((key) => ({ label: t(STAT_LABELS[key]), value: save.stats[key] })),
  ];
  show(
    createAchievementsScreen(lines, achievementProgress(context, save.achievements), () =>
      nav.start(),
    ),
  );
}
