import { describe, expect, it } from 'vitest';
import { defaultSave, parseSave } from '../src/storage';

describe('parseSave', () => {
  it('returns defaults when nothing is stored', () => {
    expect(parseSave(null)).toEqual(defaultSave());
    expect(parseSave('')).toEqual(defaultSave());
  });

  it('returns defaults for broken JSON', () => {
    expect(parseSave('{"bestScore": 12')).toEqual(defaultSave());
    expect(parseSave('[1,2,3]')).toEqual(defaultSave());
    expect(parseSave('"hello"')).toEqual(defaultSave());
  });

  it('reads a valid save', () => {
    const save = {
      version: 1,
      bestScore: 1240,
      seeds: 37,
      settings: { sound: false, theme: 'dark', colorblind: true, language: 'en' },
      streak: { current: 5, best: 8, lastDate: '2026-12-10', cans: 1, lastCanWeek: '2026-W50' },
      daily: { date: '2026-12-10', score: 1240, lines: 9 },
      garden: {
        plots: [
          { kind: 'tulip', stage: 'sprout' },
          { kind: 'goldenFern', stage: 'bloom' },
          ...new Array(10).fill(null),
        ],
        extraSpecials: ['oldOak'],
      },
    };
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it('keeps good fields and repairs bad ones', () => {
    const parsed = parseSave(
      JSON.stringify({
        bestScore: -5,
        seeds: 12.7,
        settings: { sound: 'yes', theme: 'purple', colorblind: true, language: 'de' },
      }),
    );
    expect(parsed.bestScore).toBe(0);
    expect(parsed.seeds).toBe(12);
    expect(parsed.settings).toEqual({
      sound: true,
      theme: 'auto',
      colorblind: true,
      language: null,
    });
  });

  it('reads older data without a version number', () => {
    expect(parseSave(JSON.stringify({ bestScore: 300 })).bestScore).toBe(300);
  });

  it('repairs a broken streak and daily result', () => {
    const parsed = parseSave(
      JSON.stringify({
        streak: { current: 4, best: 2, lastDate: 'yesterday', cans: 9, lastCanWeek: 50 },
        daily: { date: '10-12-2026', score: 5 },
      }),
    );
    expect(parsed.streak).toEqual({
      current: 4,
      best: 4,
      lastDate: null,
      cans: 2,
      lastCanWeek: null,
    });
    expect(parsed.daily).toBeNull();
  });

  it('repairs a broken garden', () => {
    const parsed = parseSave(
      JSON.stringify({
        garden: {
          plots: [
            { kind: 'rose', stage: 'bloom' },
            { kind: 'fern', stage: 'huge' },
            { kind: 'fern', stage: 'seed' },
          ],
          extraSpecials: ['oldOak', 'dragon'],
        },
      }),
    );
    expect(parsed.garden.plots).toHaveLength(12);
    expect(parsed.garden.plots.slice(0, 3)).toEqual([null, null, { kind: 'fern', stage: 'seed' }]);
    expect(parsed.garden.extraSpecials).toEqual(['oldOak']);
  });
});
