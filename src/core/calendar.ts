import { daysBetween } from './dates';
import type { Reward } from './rewards';

export const CALENDAR_DAYS = 7;

/** What each day of the week-long calendar gives; day 7 is a golden chest. */
export type CalendarReward = Reward | { readonly kind: 'chest' };

export const CALENDAR_REWARDS: readonly (readonly CalendarReward[])[] = [
  [{ kind: 'seeds', amount: 20 }],
  [{ kind: 'powerUp', powerUp: 'shovel', amount: 1 }],
  [{ kind: 'seeds', amount: 40 }],
  [
    { kind: 'powerUp', powerUp: 'rake', amount: 1 },
    { kind: 'powerUp', powerUp: 'sunbeam', amount: 1 },
  ],
  [{ kind: 'seeds', amount: 60 }],
  [{ kind: 'powerUp', powerUp: 'replant', amount: 2 }],
  [{ kind: 'chest' }],
];

export interface CalendarState {
  /** The calendar day (0–6) the next claim gives. */
  readonly day: number;
  readonly lastClaim: string | null;
}

export function createCalendar(): CalendarState {
  return { day: 0, lastClaim: null };
}

export function canClaim(state: CalendarState, today: string): boolean {
  return state.lastClaim !== today;
}

/**
 * The day today's claim lands on. Missing a day starts the week over, unless a watering can
 * covers a single missed day, just like the streak.
 */
export function dayToClaim(state: CalendarState, today: string, cans: number): number {
  if (state.lastClaim === null) {
    return 0;
  }
  const gap = daysBetween(state.lastClaim, today);
  if (gap === 1 || (gap === 2 && cans > 0)) {
    return state.day;
  }
  return 0;
}

export interface CalendarClaim {
  readonly calendar: CalendarState;
  readonly rewards: readonly CalendarReward[];
  readonly claimedDay: number;
  readonly cans: number;
  readonly usedCan: boolean;
}

export function claimCalendar(
  state: CalendarState,
  today: string,
  cans: number,
): CalendarClaim | null {
  if (!canClaim(state, today)) {
    return null;
  }
  const claimedDay = dayToClaim(state, today, cans);
  const usedCan =
    state.lastClaim !== null && claimedDay > 0 && daysBetween(state.lastClaim, today) === 2;
  return {
    calendar: { day: (claimedDay + 1) % CALENDAR_DAYS, lastClaim: today },
    rewards: CALENDAR_REWARDS[claimedDay] ?? [],
    claimedDay,
    cans: usedCan ? cans - 1 : cans,
    usedCan,
  };
}
