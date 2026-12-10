import { describe, expect, it } from 'vitest';
import {
  completeDaily,
  createStreak,
  grantWeeklyCan,
  type StreakState,
  visibleStreak,
} from '../src/core/streak';

function streak(overrides: Partial<StreakState>): StreakState {
  return { ...createStreak(), ...overrides };
}

// 2026-12-07 is a Monday; the whole week 2026-W50 runs until Sunday 2026-12-13.
const week50 = '2026-W50';

describe('completeDaily', () => {
  it('starts a streak of 1 the first time', () => {
    const { streak: next } = completeDaily(createStreak(), '2026-12-10');
    expect(next.current).toBe(1);
    expect(next.best).toBe(1);
    expect(next.lastDate).toBe('2026-12-10');
  });

  it('changes nothing when the day was already done', () => {
    const state = streak({ current: 4, best: 4, lastDate: '2026-12-10', lastCanWeek: week50 });
    expect(completeDaily(state, '2026-12-10').streak).toEqual(state);
  });

  it('goes up by one on the next day', () => {
    const state = streak({ current: 4, best: 6, lastDate: '2026-12-09', lastCanWeek: week50 });
    const { streak: next } = completeDaily(state, '2026-12-10');
    expect(next.current).toBe(5);
    expect(next.best).toBe(6);
  });

  it('uses a watering can after one missed day', () => {
    const state = streak({
      current: 4,
      best: 4,
      lastDate: '2026-12-08',
      cans: 1,
      lastCanWeek: week50,
    });
    const result = completeDaily(state, '2026-12-10');
    expect(result.usedCan).toBe(true);
    expect(result.streak.current).toBe(5);
    expect(result.streak.cans).toBe(0);
  });

  it('starts over after one missed day without a watering can', () => {
    const state = streak({ current: 4, best: 4, lastDate: '2026-12-08', lastCanWeek: week50 });
    const result = completeDaily(state, '2026-12-10');
    expect(result.usedCan).toBe(false);
    expect(result.streak.current).toBe(1);
    expect(result.streak.best).toBe(4);
  });

  it('starts over after two missed days, even with watering cans', () => {
    const state = streak({
      current: 9,
      best: 9,
      lastDate: '2026-12-07',
      cans: 2,
      lastCanWeek: week50,
    });
    const result = completeDaily(state, '2026-12-10');
    expect(result.streak.current).toBe(1);
    expect(result.streak.cans).toBe(2);
  });

  it('keeps going across the end of the year', () => {
    const state = streak({ current: 2, best: 2, lastDate: '2026-12-31', lastCanWeek: '2026-W53' });
    expect(completeDaily(state, '2027-01-01').streak.current).toBe(3);
  });

  it('keeps going across the switch to summer time', () => {
    const state = streak({ current: 2, best: 2, lastDate: '2026-03-28', lastCanWeek: '2026-W13' });
    expect(completeDaily(state, '2026-03-29').streak.current).toBe(3);
  });

  it('reports the milestones of 7, 30, 100 and 365 days', () => {
    for (const days of [7, 30, 100, 365]) {
      const state = streak({ current: days - 1, best: days - 1, lastDate: '2026-12-09' });
      expect(completeDaily(state, '2026-12-10').milestone).toBe(days);
    }
    const ordinary = streak({ current: 7, best: 7, lastDate: '2026-12-09' });
    expect(completeDaily(ordinary, '2026-12-10').milestone).toBeNull();
  });
});

describe('grantWeeklyCan', () => {
  it('gives one can in a new week', () => {
    const next = grantWeeklyCan(createStreak(), '2026-12-10');
    expect(next.cans).toBe(1);
    expect(next.lastCanWeek).toBe(week50);
  });

  it('gives nothing more in the same week', () => {
    const once = grantWeeklyCan(createStreak(), '2026-12-07');
    expect(grantWeeklyCan(once, '2026-12-13')).toBe(once);
  });

  it('never gives more than two', () => {
    let state = createStreak();
    for (const day of ['2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16']) {
      state = grantWeeklyCan(state, day);
    }
    expect(state.cans).toBe(2);
  });

  it('happens when the daily puzzle is finished', () => {
    const state = streak({ current: 3, best: 3, lastDate: '2026-12-13', lastCanWeek: week50 });
    expect(completeDaily(state, '2026-12-14').streak.cans).toBe(1);
  });
});

describe('visibleStreak', () => {
  it('is 0 before the first daily puzzle', () => {
    expect(visibleStreak(createStreak(), '2026-12-10')).toBe(0);
  });

  it('shows the streak on the same day and the next day', () => {
    const state = streak({ current: 5, lastDate: '2026-12-09' });
    expect(visibleStreak(state, '2026-12-09')).toBe(5);
    expect(visibleStreak(state, '2026-12-10')).toBe(5);
  });

  it('still shows it after one missed day when a can can save it', () => {
    expect(
      visibleStreak(streak({ current: 5, lastDate: '2026-12-08', cans: 1 }), '2026-12-10'),
    ).toBe(5);
  });

  it('shows 0 when the streak is lost', () => {
    expect(
      visibleStreak(streak({ current: 5, lastDate: '2026-12-08', cans: 0 }), '2026-12-10'),
    ).toBe(0);
    expect(
      visibleStreak(streak({ current: 5, lastDate: '2026-12-07', cans: 2 }), '2026-12-10'),
    ).toBe(0);
  });
});
