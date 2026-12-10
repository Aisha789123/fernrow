import { describe, expect, it } from 'vitest';
import { formatShareText } from '../src/ui/share';

describe('formatShareText', () => {
  it('matches the example from the plan in Dutch', () => {
    expect(formatShareText({ date: '2026-12-11', score: 1240, lines: 9 }, 5, 'nl')).toBe(
      'Fernrow dagpuzzel 11-12-2026\n🌱 1.240 punten · 9 rijen\n🔥 Streak: 5 dagen',
    );
  });

  it('has an English version', () => {
    expect(formatShareText({ date: '2026-12-11', score: 1240, lines: 9 }, 1, 'en')).toBe(
      'Fernrow Daily Puzzle 11-12-2026\n🌱 1,240 points · 9 lines\n🔥 Streak: 1 day',
    );
  });
});
