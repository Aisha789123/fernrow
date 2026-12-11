import type { DailyResult } from './core/daily';
import {
  type GardenState as LegacyGarden,
  LEGACY_PLANT_KINDS,
  LEGACY_PLOT_COUNT,
  LEGACY_STAGES,
  type Plot,
  SPECIAL_PLANTS,
  type SpecialPlant,
} from './core/garden';
import {
  createGarden2,
  type Garden,
  isDecoration,
  migrateLegacyGarden,
  PLANTS,
  type PlacedItem,
  SPOT_COUNT,
  ZONES,
} from './core/garden2';
import { createStats, STAT_KEYS, type Stats } from './core/achievements';
import { type CalendarState, createCalendar } from './core/calendar';
import { createJourney, type JourneyProgress } from './core/journey';
import { createMissionState, type MissionState } from './core/missions';
import { createInventory, type Inventory, POWER_UPS } from './core/powerups';
import {
  type ChestsOpened,
  createDecorationStock,
  DECORATIONS,
  type DecorationStock,
  NO_CHESTS_OPENED,
} from './core/rewards';
import { createStreak, type StreakState } from './core/streak';
import { TILE_KINDS, type TileKind } from './core/tiles';
import { DEFAULT_LANGUAGE, type Language, LANGUAGES } from './i18n';
import type { ThemeSetting } from './theme';

export const STORAGE_KEY = 'fernrow:v2';
/** Version 1 saves are read once, migrated and then left alone as a backup. */
export const LEGACY_STORAGE_KEY = 'fernrow:v1';
const VERSION = 2;

export interface Settings {
  readonly sound: boolean;
  readonly music: boolean;
  readonly vibration: boolean;
  readonly theme: ThemeSetting;
  readonly colorblind: boolean;
  readonly language: Language;
}

export interface SaveData {
  readonly version: typeof VERSION;
  readonly bestScore: number;
  readonly seeds: number;
  readonly settings: Settings;
  readonly streak: StreakState;
  /** The first finished daily puzzle of the most recent day played. */
  readonly daily: DailyResult | null;
  readonly garden: Garden;
  /** The day the garden last gave its free power-up. */
  readonly gardenGift: string | null;
  readonly journey: JourneyProgress;
  readonly inventory: Inventory;
  readonly xp: number;
  readonly chestsOpened: ChestsOpened;
  /** Garden decorations won from chests and not yet placed. */
  readonly decorations: DecorationStock;
  readonly missions: MissionState;
  readonly calendar: CalendarState;
  /** The first game with the dragging hand has been played. */
  readonly tutorialDone: boolean;
  readonly welcomeGiftOpened: boolean;
  readonly stats: Stats;
  /** Ids of unlocked achievements. */
  readonly achievements: readonly string[];
}

export function defaultSave(): SaveData {
  return {
    version: VERSION,
    bestScore: 0,
    seeds: 0,
    settings: {
      sound: true,
      music: true,
      vibration: true,
      theme: 'light',
      colorblind: false,
      language: DEFAULT_LANGUAGE,
    },
    streak: createStreak(),
    daily: null,
    garden: createGarden2(),
    gardenGift: null,
    journey: createJourney(),
    inventory: createInventory(),
    xp: 0,
    chestsOpened: NO_CHESTS_OPENED,
    decorations: createDecorationStock(),
    missions: createMissionState(),
    calendar: createCalendar(),
    tutorialDone: false,
    welcomeGiftOpened: false,
    stats: createStats(),
    achievements: [],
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

function parsePlot(value: unknown): Plot | null {
  const raw = asObject(value);
  const kind = oneOf<Plot['kind'] | null>(
    raw.kind,
    [...LEGACY_PLANT_KINDS, ...SPECIAL_PLANTS],
    null,
  );
  const stage = oneOf<Plot['stage'] | null>(raw.stage, LEGACY_STAGES, null);
  return kind && stage ? { kind, stage } : null;
}

function parseLegacyGarden(raw: Unknown): LegacyGarden {
  const plots = Array.isArray(raw.plots) ? raw.plots : [];
  return {
    plots: Array.from({ length: LEGACY_PLOT_COUNT }, (_, i) => parsePlot(plots[i])),
    extraSpecials: (Array.isArray(raw.extraSpecials) ? raw.extraSpecials : []).filter(
      (item): item is SpecialPlant => (SPECIAL_PLANTS as readonly unknown[]).includes(item),
    ),
  };
}

function parsePlacedItem(value: unknown): PlacedItem | null {
  const raw = asObject(value);
  if (raw.kind === 'decoration' && isDecoration(raw.decoration)) {
    return { kind: 'decoration', decoration: raw.decoration };
  }
  const plant = oneOf(raw.plant, PLANTS, null);
  if (raw.kind === 'plant' && plant && typeof raw.plantedAt === 'number') {
    return {
      kind: 'plant',
      plant,
      plantedAt: raw.plantedAt,
      lastHarvest: dateText(raw.lastHarvest, DATE_PATTERN),
    };
  }
  return null;
}

/** Reads the garden scene, or moves a version 1 garden (twelve plots) over to it. */
function parseGarden(value: unknown, now: number): Garden {
  const raw = asObject(value);
  if (!Array.isArray(raw.spots)) {
    return Array.isArray(raw.plots)
      ? migrateLegacyGarden(parseLegacyGarden(raw), now)
      : createGarden2();
  }
  const spots = raw.spots;
  const unlocked = ZONES.filter(
    (zone) => zone === 'frontLawn' || (Array.isArray(raw.unlocked) && raw.unlocked.includes(zone)),
  );
  return {
    unlocked,
    spots: Array.from({ length: SPOT_COUNT }, (_, i) => parsePlacedItem(spots[i])),
    specials: SPECIAL_PLANTS.filter(
      (special) => Array.isArray(raw.specials) && raw.specials.includes(special),
    ),
  };
}

function parseJourney(value: unknown): JourneyProgress {
  const raw = asObject(value);
  const stars: Record<number, number> = {};
  for (const [key, entry] of Object.entries(asObject(raw.stars))) {
    const id = Number(key);
    const earned = count(entry, 0);
    if (Number.isInteger(id) && id > 0 && earned > 0) {
      stars[id] = Math.min(3, earned);
    }
  }
  const seen = Array.isArray(raw.introsSeen) ? raw.introsSeen : [];
  return {
    stars,
    introsSeen: TILE_KINDS.filter((kind: TileKind) => seen.includes(kind)),
  };
}

function parseInventory(value: unknown, defaults: Inventory): Inventory {
  const raw = asObject(value);
  const inventory = { ...defaults };
  for (const kind of POWER_UPS) {
    inventory[kind] = count(raw[kind], defaults[kind]);
  }
  return inventory;
}

function parseCounts<K extends string>(value: unknown, keys: readonly K[]): Record<K, number> {
  const raw = asObject(value);
  return Object.fromEntries(keys.map((key) => [key, count(raw[key], 0)])) as Record<K, number>;
}

function parseMissions(value: unknown): MissionState {
  const raw = asObject(value);
  const date = dateText(raw.date, DATE_PATTERN);
  if (!date) {
    return createMissionState();
  }
  const list = (entry: unknown) => (Array.isArray(entry) ? entry : []);
  return {
    date,
    progress: [0, 1, 2].map((i) => count(list(raw.progress)[i], 0)),
    claimed: [0, 1, 2].map((i) => flag(list(raw.claimed)[i], false)),
    chestClaimed: flag(raw.chestClaimed, false),
  };
}

function parseCalendar(value: unknown): CalendarState {
  const raw = asObject(value);
  return {
    day: Math.min(6, count(raw.day, 0)),
    lastClaim: dateText(raw.lastClaim, DATE_PATTERN),
  };
}

function parseSettings(value: unknown, defaults: Settings): Settings {
  const raw = asObject(value);
  return {
    sound: flag(raw.sound, defaults.sound),
    music: flag(raw.music, defaults.music),
    vibration: flag(raw.vibration, defaults.vibration),
    theme: oneOf<ThemeSetting>(raw.theme, ['light', 'dark', 'auto'], defaults.theme),
    colorblind: flag(raw.colorblind, defaults.colorblind),
    language: oneOf<Language>(raw.language, LANGUAGES, defaults.language),
  };
}

function parseJson(text: string | null): Unknown | null {
  if (!text) {
    return null;
  }
  try {
    return asObject(JSON.parse(text));
  } catch {
    return null;
  }
}

function fromRaw(raw: Unknown): SaveData {
  const defaults = defaultSave();
  return {
    version: VERSION,
    bestScore: count(raw.bestScore, defaults.bestScore),
    seeds: count(raw.seeds, defaults.seeds),
    settings: parseSettings(raw.settings, defaults.settings),
    streak: parseStreak(raw.streak, defaults.streak),
    daily: parseDaily(raw.daily),
    garden: parseGarden(raw.garden, Date.now()),
    gardenGift: dateText(raw.gardenGift, DATE_PATTERN),
    journey: parseJourney(raw.journey),
    inventory: parseInventory(raw.inventory, defaults.inventory),
    xp: count(raw.xp, 0),
    chestsOpened: parseCounts(raw.chestsOpened, ['wooden', 'silver', 'golden'] as const),
    decorations: parseCounts(raw.decorations, DECORATIONS),
    missions: parseMissions(raw.missions),
    calendar: parseCalendar(raw.calendar),
    tutorialDone: flag(raw.tutorialDone, false),
    welcomeGiftOpened: flag(raw.welcomeGiftOpened, false),
    stats: parseCounts(raw.stats, STAT_KEYS),
    achievements: (Array.isArray(raw.achievements) ? raw.achievements : []).filter(
      (id): id is string => typeof id === 'string',
    ),
  };
}

/**
 * Reads whatever was stored, keeping every field that still makes sense, so broken or older
 * data never stops the game from starting.
 */
export function parseSave(text: string | null): SaveData {
  const raw = parseJson(text);
  return raw ? fromRaw(raw) : defaultSave();
}

/**
 * Version 1 kept the same fields; the only change is that a language of `null` meant "follow the
 * browser", and version 2 starts everyone who never chose on English.
 */
export function migrateFromV1(text: string | null): SaveData {
  const raw = parseJson(text);
  if (!raw) {
    return defaultSave();
  }
  const settings = asObject(raw.settings);
  return fromRaw({
    ...raw,
    settings: { theme: 'auto', ...settings, language: settings.language ?? DEFAULT_LANGUAGE },
  });
}

/** Picks the version 2 save, or migrates a version 1 save, or starts fresh. */
export function readSave(current: string | null, legacy: string | null): SaveData {
  if (parseJson(current)) {
    return parseSave(current);
  }
  return legacy ? migrateFromV1(legacy) : defaultSave();
}

export function loadSave(): SaveData {
  try {
    const save = readSave(
      localStorage.getItem(STORAGE_KEY),
      localStorage.getItem(LEGACY_STORAGE_KEY),
    );
    writeSave(save);
    return save;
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
