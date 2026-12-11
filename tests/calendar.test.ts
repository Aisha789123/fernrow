import { describe, expect, it } from 'vitest';
import {
  CALENDAR_REWARDS,
  type CalendarState,
  canClaim,
  claimCalendar,
  createCalendar,
  dayToClaim,
} from '../src/core/calendar';
import { streakPlantStage } from '../src/core/streak';

function claimDays(dates: string[], cans = 0): CalendarState {
  let state = createCalendar();
  for (const date of dates) {
    state = claimCalendar(state, date, cans)?.calendar ?? state;
  }
  return state;
}

describe('calendar', () => {
  it('starts on day 1 and moves on each day', () => {
    const first = claimCalendar(createCalendar(), '2026-12-11', 0);
    expect(first?.claimedDay).toBe(0);
    expect(first?.rewards).toEqual(CALENDAR_REWARDS[0]);
    expect(claimDays(['2026-12-11', '2026-12-12', '2026-12-13']).day).toBe(3);
  });

  it('can only be claimed once a day', () => {
    const state = claimDays(['2026-12-11']);
    expect(canClaim(state, '2026-12-11')).toBe(false);
    expect(claimCalendar(state, '2026-12-11', 0)).toBeNull();
    expect(canClaim(state, '2026-12-12')).toBe(true);
  });

  it('gives a golden chest on day 7 and then starts a new week', () => {
    const six = claimDays([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
    const seventh = claimCalendar(six, '2026-12-13', 0);
    expect(seventh?.rewards).toEqual([{ kind: 'chest' }]);
    expect(seventh?.calendar.day).toBe(0);
  });

  it('starts over after a missed day without a watering can', () => {
    const state = claimDays(['2026-12-10', '2026-12-11']);
    expect(dayToClaim(state, '2026-12-13', 0)).toBe(0);
  });

  it('lets a watering can save one missed day', () => {
    const state = claimDays(['2026-12-10', '2026-12-11']);
    const claim = claimCalendar(state, '2026-12-13', 1);
    expect(claim?.claimedDay).toBe(2);
    expect(claim?.usedCan).toBe(true);
    expect(claim?.cans).toBe(0);
  });

  it('does not save two missed days', () => {
    const state = claimDays(['2026-12-10', '2026-12-11']);
    expect(claimCalendar(state, '2026-12-14', 2)?.claimedDay).toBe(0);
  });

  it('keeps going over the end of a month, a year and summer time', () => {
    expect(claimDays(['2026-11-30', '2026-12-01']).day).toBe(2);
    expect(claimDays(['2026-12-31', '2027-01-01']).day).toBe(2);
    expect(claimDays(['2026-03-28', '2026-03-29', '2026-03-30']).day).toBe(3);
    expect(claimDays(['2026-10-24', '2026-10-25', '2026-10-26']).day).toBe(3);
  });
});

describe('streakPlantStage', () => {
  it('grows with the streak', () => {
    expect(streakPlantStage(0)).toBe('seed');
    expect(streakPlantStage(1)).toBe('sprout');
    expect(streakPlantStage(3)).toBe('leaves');
    expect(streakPlantStage(7)).toBe('bud');
    expect(streakPlantStage(30)).toBe('bloom');
  });
});
