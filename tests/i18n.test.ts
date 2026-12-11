import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/core/achievements';
import { LANGUAGES, TEXT_KEYS, type TextKey, translate } from '../src/i18n';

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '').sort();
}

describe('texts', () => {
  it('has every text in English and Dutch, never empty', () => {
    expect(TEXT_KEYS.length).toBeGreaterThan(200);
    for (const language of LANGUAGES) {
      for (const key of TEXT_KEYS) {
        expect(translate(language, key).trim(), `${language}.${key}`).not.toBe('');
      }
    }
  });

  it('uses the same placeholders in both languages', () => {
    for (const key of TEXT_KEYS) {
      expect(placeholders(translate('nl', key)), key).toEqual(placeholders(translate('en', key)));
    }
  });

  it('has a name and a description for every achievement', () => {
    for (const achievement of ACHIEVEMENTS) {
      const name = `ach${achievement.id.charAt(0).toUpperCase()}${achievement.id.slice(1)}`;
      expect(TEXT_KEYS).toContain(name as TextKey);
      expect(TEXT_KEYS).toContain(`${name}Desc` as TextKey);
    }
  });

  it('translates the Dutch texts instead of copying the English ones', () => {
    const same = TEXT_KEYS.filter((key) => translate('nl', key) === translate('en', key));
    expect(same.length / TEXT_KEYS.length).toBeLessThan(0.15);
  });
});
