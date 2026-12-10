import type { DailyResult } from './core/daily';
import { createStreak, type StreakState } from './core/streak';
import { type Language, LANGUAGES } from './i18n';
import type { ThemeSetting } from './theme';

export const STORAGE_KEY = 'fernrow:v1';
const VERSION = 1;

export interface Settings {
  readonly sound: boolean;
  readonly theme: ThemeSetting;
  readonly colorblind: boolean;
  /** `null` follows the browser language. */
  readonly language: Language | null;
}

export interface SaveData {
  readonly version: typeof VERSION;
  readonly bestScore: number;
  readonly seeds: number;
  readonly settings: Settings;
  readonly streak: StreakState;
  /** The first finished daily puzzle of the most recent day played. */
  readonly daily: DailyResult | null;
}

export function defaultSave(): SaveData {
  return {
    version: VERSION,
    bestScore: 0,
    seeds: 0,
    settings: { sound: true, theme: 'auto', colorblind: false, language: null },
    streak: createStreak(),
    daily: null,
  };
}

type Unknown = Record<string, unknown>;

function asObject(value: unknown): Unknown {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Unknown)
    : {};
}

function count(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function oneOf<T>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function dateText(value: unknown, pattern: RegExp): string | null {
  return typeof value === 'string' && pattern.test(value) ? value : null;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEK_PATTERN = /^\d{4}-W\d{2}$/;

function parseStreak(value: unknown, defaults: StreakState): StreakState {
  const raw = asObject(value);
  const current = count(raw.current, defaults.current);
  return {
    current,
    best: Math.max(current, count(raw.best, defaults.best)),
    lastDate: dateText(raw.lastDate, DATE_PATTERN),
    cans: Math.min(2, count(raw.cans, defaults.cans)),
    lastCanWeek: dateText(raw.lastCanWeek, WEEK_PATTERN),
  };
}

function parseDaily(value: unknown): DailyResult | null {
  const raw = asObject(value);
  const date = dateText(raw.date, DATE_PATTERN);
  if (!date) {
    return null;
  }
  return { date, score: count(raw.score, 0), lines: count(raw.lines, 0) };
}

function parseSettings(value: unknown, defaults: Settings): Settings {
  const raw = asObject(value);
  return {
    sound: flag(raw.sound, defaults.sound),
    theme: oneOf<ThemeSetting>(raw.theme, ['light', 'dark', 'auto'], defaults.theme),
    colorblind: flag(raw.colorblind, defaults.colorblind),
    language: oneOf<Language | null>(raw.language, [...LANGUAGES, null], defaults.language),
  };
}

/**
 * Reads whatever was stored, keeping every field that still makes sense, so broken or older
 * data never stops the game from starting.
 */
export function parseSave(text: string | null): SaveData {
  const defaults = defaultSave();
  if (!text) {
    return defaults;
  }
  let raw: Unknown;
  try {
    raw = asObject(JSON.parse(text));
  } catch {
    return defaults;
  }
  return {
    version: VERSION,
    bestScore: count(raw.bestScore, defaults.bestScore),
    seeds: count(raw.seeds, defaults.seeds),
    settings: parseSettings(raw.settings, defaults.settings),
    streak: parseStreak(raw.streak, defaults.streak),
    daily: parseDaily(raw.daily),
  };
}

export function loadSave(): SaveData {
  try {
    return parseSave(localStorage.getItem(STORAGE_KEY));
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Private browsing or a full disk: the game keeps working, it just will not remember.
  }
}
