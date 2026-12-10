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
});
