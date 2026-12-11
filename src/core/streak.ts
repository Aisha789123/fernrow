import { daysBetween, isoWeekKey } from './dates';

export const STREAK_MILESTONES = [7, 30, 100, 365] as const;
export type StreakMilestone = (typeof STREAK_MILESTONES)[number];
export const MAX_WATERING_CANS = 2;

export interface StreakState {
  readonly current: number;
  readonly best: number;
  readonly lastDate: string | null;
  readonly cans: number;
  readonly lastCanWeek: string | null;
}

export interface DailyCompletion {
  readonly streak: StreakState;
  readonly usedCan: boolean;
  readonly milestone: StreakMilestone | null;
}

export function createStreak(): StreakState {
  return { current: 0, best: 0, lastDate: null, cans: 0, lastCanWeek: null };
}

/** Gives one watering can for every new ISO week the player shows up in, up to the maximum. */
export function grantWeeklyCan(state: StreakState, today: string): StreakState {
  const week = isoWeekKey(today);
  if (state.lastCanWeek === week) {
    return state;
  }
  return { ...state, cans: Math.min(MAX_WATERING_CANS, state.cans + 1), lastCanWeek: week };
}

export function completeDaily(state: StreakState, date: string): DailyCompletion {
  const withCan = grantWeeklyCan(state, date);
  if (withCan.lastDate === date) {
    return { streak: withCan, usedCan: false, milestone: null };
  }

  const gap = withCan.lastDate === null ? null : daysBetween(withCan.lastDate, date);
  let current = 1;
  let cans = withCan.cans;
  let usedCan = false;
  if (gap === 1) {
    current = withCan.current + 1;
  } else if (gap === 2 && cans > 0) {
    current = withCan.current + 1;
    cans -= 1;
    usedCan = true;
  }

  const milestone = STREAK_MILESTONES.find((days) => days === current) ?? null;
  return {
    streak: {
      ...withCan,
      current,
      best: Math.max(withCan.best, current),
      lastDate: date,
      cans,
    },
    usedCan,
    milestone,
  };
}

/** The streak as the start screen shows it: 0 once it can no longer be saved. */
export function visibleStreak(state: StreakState, today: string): number {
  if (state.lastDate === null) {
    return 0;
  }
  const gap = daysBetween(state.lastDate, today);
  if (gap <= 1 || (gap === 2 && state.cans > 0)) {
    return state.current;
  }
  return 0;
}

export type StreakPlantStage = 'seed' | 'sprout' | 'leaves' | 'bud' | 'bloom';

/** The little plant next to the streak number grows as the streak gets longer. */
export function streakPlantStage(days: number): StreakPlantStage {
  if (days >= 14) {
    return 'bloom';
  }
  if (days >= 7) {
    return 'bud';
  }
  if (days >= 3) {
    return 'leaves';
  }
  return days >= 1 ? 'sprout' : 'seed';
}
