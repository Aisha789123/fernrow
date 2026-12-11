import { describe, expect, it } from 'vitest';
import { DEFAULT_LANGUAGE, formatNumber, LANGUAGES, translate } from '../src/i18n';
import { DARK_THEME, LIGHT_THEME, resolveTheme, shade, themeForGarden } from '../src/theme';
import { computeLayout } from '../src/ui/render';

describe('shade', () => {
  it('mixes toward white and black', () => {
    expect(shade('#808080', 1)).toBe('#FFFFFF');
    expect(shade('#808080', -1)).toBe('#000000');
    expect(shade('#808080', 0)).toBe('#808080');
    expect(shade('#000000', 0.5)).toBe('#808080');
  });
});

describe('resolveTheme', () => {
  it('follows the setting, and the system when automatic', () => {
    expect(resolveTheme('light', true)).toBe(LIGHT_THEME);
    expect(resolveTheme('dark', false)).toBe(DARK_THEME);
    expect(resolveTheme('auto', true)).toBe(DARK_THEME);
    expect(resolveTheme('auto', false)).toBe(LIGHT_THEME);
  });

  it('has six block colors in both themes', () => {
    expect(LIGHT_THEME.blocks).toHaveLength(6);
    expect(DARK_THEME.blocks).toHaveLength(6);
  });
});

describe('languages', () => {
  it('uses English by default and offers Dutch', () => {
    expect(DEFAULT_LANGUAGE).toBe('en');
    expect(LANGUAGES).toEqual(['en', 'nl']);
  });

  it('uses the version 2 names', () => {
    expect(translate('en', 'playFree')).toBe('Classic');
    expect(translate('nl', 'playFree')).toBe('Klassiek');
    expect(translate('en', 'daily')).toBe('Daily Puzzle');
    expect(translate('en', 'garden')).toBe('My Garden');
  });
});

describe('translate', () => {
  it('fills in parameters', () => {
    expect(translate('nl', 'combo', { combo: 2 })).toBe('Combo x2');
    expect(translate('en', 'streakDays', { days: 5 })).toBe('Streak: 5 days');
  });

  it('leaves unknown parameters alone', () => {
    expect(translate('nl', 'seedsGained')).toBe('+{seeds} zaadjes');
  });
});

describe('formatNumber', () => {
  it('uses a point in Dutch and a comma in English', () => {
    expect(formatNumber(1240, 'nl')).toBe('1.240');
    expect(formatNumber(1240, 'en')).toBe('1,240');
  });
});

describe('computeLayout', () => {
  it('leaves 16 pixels on each side on a phone', () => {
    const layout = computeLayout(390);
    expect(layout.width).toBe(358);
    expect(layout.cell * 8 + layout.frame * 2).toBeCloseTo(358);
    expect(layout.frame).toBeGreaterThan(8);
  });

  it('never gets wider than 480 pixels', () => {
    expect(computeLayout(1400).width).toBe(480);
  });

  it('fits the longest piece inside a tray slot', () => {
    const layout = computeLayout(390);
    expect(layout.trayCell * 5).toBeLessThanOrEqual(layout.slotWidth);
  });
});

describe('themeForGarden', () => {
  it('keeps the spring garden as the plain theme', () => {
    expect(themeForGarden(LIGHT_THEME, 'spring')).toEqual(LIGHT_THEME);
  });

  it('gives the other gardens their own sky but keeps the blocks', () => {
    const sunflower = themeForGarden(LIGHT_THEME, 'sunflower');
    const moonlit = themeForGarden(DARK_THEME, 'moonlit');
    expect(sunflower.skyTop).not.toBe(LIGHT_THEME.skyTop);
    expect(moonlit.skyTop).not.toBe(DARK_THEME.skyTop);
    expect(sunflower.blocks).toBe(LIGHT_THEME.blocks);
    expect(moonlit.id).toBe('dark');
  });
});
