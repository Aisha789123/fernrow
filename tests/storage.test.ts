import { describe, expect, it } from 'vitest';
import { defaultSave, migrateFromV1, parseSave, readSave } from '../src/storage';

const v1Save = {
  version: 1,
  bestScore: 1240,
  seeds: 37,
  settings: {
    sound: false,
    music: true,
    vibration: true,
    theme: 'dark',
    colorblind: true,
    language: null,
  },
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

describe('defaultSave', () => {
  it('starts new players in English with the light theme', () => {
    expect(defaultSave().version).toBe(2);
    expect(defaultSave().settings.language).toBe('en');
    expect(defaultSave().settings.theme).toBe('light');
  });
});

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
      ...v1Save,
      version: 2,
      garden: {
        unlocked: ['frontLawn', 'flowerBeds'],
        spots: [
          { kind: 'plant', plant: 'rose', plantedAt: 1_700_000_000_000, lastHarvest: '2026-12-10' },
          { kind: 'decoration', decoration: 'bench' },
          ...new Array(18).fill(null),
        ],
        specials: ['goldenFern'],
      },
      gardenGift: '2026-12-10',
      settings: { ...v1Save.settings, language: 'nl' },
      journey: { stars: { 1: 3, 2: 2 }, introsSeen: ['flower'] },
      inventory: { shovel: 0, rake: 5, sunbeam: 1, replant: 2 },
      xp: 340,
      chestsOpened: { wooden: 2, silver: 1, golden: 0 },
      decorations: {
        bench: 1,
        lantern: 0,
        birdhouse: 0,
        fountain: 2,
        steppingStones: 0,
        stoneHedgehog: 0,
      },
      missions: {
        date: '2026-12-11',
        progress: [3, 0, 1],
        claimed: [false, false, true],
        chestClaimed: false,
      },
      calendar: { day: 4, lastClaim: '2026-12-10' },
      tutorialDone: true,
      welcomeGiftOpened: true,
      stats: {
        gamesPlayed: 12,
        piecesPlaced: 300,
        linesCleared: 80,
        bestCombo: 4,
        perfectClears: 1,
        flowers: 9,
        stones: 3,
        ice: 0,
        weeds: 0,
        bees: 0,
        powerUpsUsed: 2,
        chestsOpened: 1,
        harvests: 5,
      },
      achievements: ['firstBloom'],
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
      music: true,
      vibration: true,
      theme: 'light',
      colorblind: true,
      language: 'en',
    });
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

  it('repairs a broken garden scene', () => {
    const parsed = parseSave(
      JSON.stringify({
        garden: {
          unlocked: ['pond', 'volcano'],
          spots: [
            { kind: 'plant', plant: 'cactus', plantedAt: 5 },
            { kind: 'decoration', decoration: 'lantern' },
          ],
          specials: ['oldOak', 'dragon'],
        },
      }),
    );
    expect(parsed.garden.unlocked).toEqual(['frontLawn', 'pond']);
    expect(parsed.garden.spots).toHaveLength(20);
    expect(parsed.garden.spots.slice(0, 2)).toEqual([
      null,
      { kind: 'decoration', decoration: 'lantern' },
    ]);
    expect(parsed.garden.specials).toEqual(['oldOak']);
  });

  it('moves an old garden of twelve plots into the garden scene', () => {
    const parsed = parseSave(
      JSON.stringify({
        garden: {
          plots: [
            { kind: 'fern', stage: 'bloom' },
            { kind: 'rose', stage: 'bloom' },
          ],
          extraSpecials: ['oldOak', 'dragon'],
        },
      }),
    );
    expect(parsed.garden.spots[0]).toMatchObject({ kind: 'plant', plant: 'fern' });
    expect(parsed.garden.spots.filter(Boolean)).toHaveLength(1);
    expect(parsed.garden.specials).toEqual(['oldOak']);
  });
});

describe('migrateFromV1', () => {
  it('keeps best score, seeds, streak, watering cans, daily result and garden', () => {
    const migrated = migrateFromV1(JSON.stringify(v1Save));
    expect(migrated.version).toBe(2);
    expect(migrated.bestScore).toBe(1240);
    expect(migrated.seeds).toBe(37);
    expect(migrated.streak).toEqual(v1Save.streak);
    expect(migrated.streak.cans).toBe(1);
    expect(migrated.daily).toEqual(v1Save.daily);
    expect(migrated.garden.spots[0]).toMatchObject({ kind: 'plant', plant: 'tulip' });
    expect(migrated.garden.specials).toEqual(['goldenFern', 'oldOak']);
  });

  it('keeps the settings the player chose', () => {
    const migrated = migrateFromV1(JSON.stringify(v1Save));
    expect(migrated.settings.sound).toBe(false);
    expect(migrated.settings.theme).toBe('dark');
    expect(migrated.settings.colorblind).toBe(true);
  });

  it('gives version 1 players the starting power-ups', () => {
    expect(migrateFromV1(JSON.stringify(v1Save)).inventory).toEqual({
      shovel: 2,
      rake: 2,
      sunbeam: 2,
      replant: 2,
    });
  });

  it('switches a player who never chose a language to English', () => {
    expect(migrateFromV1(JSON.stringify(v1Save)).settings.language).toBe('en');
  });

  it('keeps a language the player did choose', () => {
    const chose = { ...v1Save, settings: { ...v1Save.settings, language: 'nl' } };
    expect(migrateFromV1(JSON.stringify(chose)).settings.language).toBe('nl');
  });

  it('keeps the automatic theme that version 1 used by default', () => {
    const { sound, colorblind, language } = v1Save.settings;
    const oldDefault = { ...v1Save, settings: { sound, colorblind, language } };
    expect(migrateFromV1(JSON.stringify(oldDefault)).settings.theme).toBe('auto');
  });

  it('starts fresh from broken version 1 data', () => {
    expect(migrateFromV1('not json')).toEqual(defaultSave());
  });
});

describe('readSave', () => {
  it('prefers the version 2 save', () => {
    const v2 = JSON.stringify({ ...defaultSave(), bestScore: 99 });
    expect(readSave(v2, JSON.stringify(v1Save)).bestScore).toBe(99);
  });

  it('migrates version 1 when there is no version 2 save yet', () => {
    expect(readSave(null, JSON.stringify(v1Save)).bestScore).toBe(1240);
  });

  it('migrates version 1 when the version 2 save is broken', () => {
    expect(readSave('{broken', JSON.stringify(v1Save)).seeds).toBe(37);
  });

  it('starts fresh when nothing is stored', () => {
    expect(readSave(null, null)).toEqual(defaultSave());
  });

  it('repairs broken journey progress', () => {
    const parsed = parseSave(
      JSON.stringify({
        journey: { stars: { 1: 5, x: 2, 3: -1, 4: 2 }, introsSeen: ['stone', 'dragon'] },
      }),
    );
    expect(parsed.journey).toEqual({ stars: { 1: 3, 4: 2 }, introsSeen: ['stone'] });
  });
});
