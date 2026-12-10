import { describe, expect, it } from 'vitest';
import {
  createDailyGame,
  DAILY_PIECE_LIMIT,
  dailyResultFrom,
  dailySeed,
  isFirstResultOfDay,
} from '../src/core/daily';
import { hashString } from '../src/core/rng';

describe('dailySeed', () => {
  it('hashes fernrow-YYYY-MM-DD', () => {
    expect(dailySeed('2026-12-11')).toBe(hashString('fernrow-2026-12-11'));
  });

  it('differs per day', () => {
    expect(dailySeed('2026-12-11')).not.toBe(dailySeed('2026-12-12'));
  });
});

describe('createDailyGame', () => {
  it('gives everyone the same pieces and buds on the same day', () => {
    expect(createDailyGame('2026-12-11')).toEqual(createDailyGame('2026-12-11'));
  });

  it('gives other pieces on another day', () => {
    const days = ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'];
    const trays = new Set(days.map((day) => JSON.stringify(createDailyGame(day).tray)));
    expect(trays.size).toBeGreaterThan(1);
  });

  it('stops after 45 pieces', () => {
    expect(createDailyGame('2026-12-11').pieceLimit).toBe(DAILY_PIECE_LIMIT);
    expect(DAILY_PIECE_LIMIT).toBe(45);
  });
});

describe('isFirstResultOfDay', () => {
  it('counts the first result of a day', () => {
    expect(isFirstResultOfDay(null, '2026-12-11')).toBe(true);
    expect(isFirstResultOfDay({ date: '2026-12-10', score: 9, lines: 1 }, '2026-12-11')).toBe(true);
  });

  it('ignores later results on the same day', () => {
    expect(isFirstResultOfDay({ date: '2026-12-11', score: 9, lines: 1 }, '2026-12-11')).toBe(
      false,
    );
  });
});

describe('dailyResultFrom', () => {
  it('takes the score and the number of cleared lines', () => {
    const game = { ...createDailyGame('2026-12-11'), score: 1240, linesCleared: 9 };
    expect(dailyResultFrom(game, '2026-12-11')).toEqual({
      date: '2026-12-11',
      score: 1240,
      lines: 9,
    });
  });
});
