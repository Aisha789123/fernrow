import { describe, expect, it } from 'vitest';
import { BOARD_SIZE, findFullLines } from '../src/core/board';
import { playWithBot } from '../src/core/bot';
import { allGoalsDone, parseLayout, startLevel } from '../src/core/level';
import { countTiles, type TileKind } from '../src/core/tiles';
import { gardenOf, GARDENS, getLevel, LEVELS } from '../src/levels';

/** The level where each tile first appears. */
const INTRODUCED_AT: Record<TileKind, number> = {
  flower: 2,
  stone: 6,
  ice: 12,
  weed: 22,
  bee: 30,
  goldenSeed: 36,
};

const CHANCE_KINDS = ['flower', 'goldenSeed', 'bee'] as const;

describe('level list', () => {
  it('has 60 levels numbered 1 to 60', () => {
    expect(LEVELS.map((level) => level.id)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  });

  it('puts the levels in their gardens', () => {
    for (const level of LEVELS) {
      const expected = level.id <= 20 ? 'spring' : level.id <= 40 ? 'sunflower' : 'moonlit';
      expect(level.garden).toBe(expected);
      expect(gardenOf(level.id).id).toBe(expected);
    }
    expect(GARDENS.map((garden) => garden.starsToOpen)).toEqual([0, 40, 85]);
  });

  it('makes every tenth level a Big Bloom level', () => {
    for (const level of LEVELS) {
      expect(Boolean(level.bigBloom)).toBe(level.id % 10 === 0);
    }
  });

  it('finds levels by id', () => {
    expect(getLevel(12)?.id).toBe(12);
    expect(getLevel(61)).toBeNull();
  });
});

describe.each(LEVELS.map((level) => [level.id, level] as const))('level %i', (_, level) => {
  const { board, tiles } = parseLayout(level.layout);

  it('has a sensible move count and goals', () => {
    expect(level.moves).toBeGreaterThanOrEqual(10);
    expect(level.moves).toBeLessThanOrEqual(60);
    expect(level.goals.length).toBeGreaterThan(0);
  });

  it('starts without full lines and with room to play', () => {
    expect(findFullLines(board)).toEqual({ rows: [], cols: [] });
    expect(board.filter((value) => value === 0).length).toBeGreaterThan(BOARD_SIZE * 3);
  });

  it('only asks for what can be done', () => {
    for (const goal of level.goals) {
      switch (goal.type) {
        case 'stones':
          expect(countTiles(tiles, 'stone')).toBeGreaterThan(0);
          break;
        case 'ice':
          expect(countTiles(tiles, 'ice')).toBeGreaterThan(0);
          break;
        case 'weeds':
          expect(countTiles(tiles, 'weed')).toBeGreaterThan(0);
          break;
        case 'flowers':
          expect(goal.target).toBeGreaterThan(0);
          if (!level.tileChances?.flower) {
            expect(countTiles(tiles, 'flower')).toBeGreaterThanOrEqual(goal.target);
          }
          break;
        default:
          expect(goal.target).toBeGreaterThan(0);
      }
    }
  });

  it('is not won before the first move', () => {
    expect(allGoalsDone(startLevel(level, 1))).toBe(false);
  });

  it('uses only tiles that have been introduced', () => {
    for (const kind of Object.keys(INTRODUCED_AT) as TileKind[]) {
      if (level.id < INTRODUCED_AT[kind]) {
        expect(countTiles(tiles, kind)).toBe(0);
      }
    }
    for (const kind of CHANCE_KINDS) {
      if (level.id < INTRODUCED_AT[kind]) {
        expect(level.tileChances?.[kind] ?? 0).toBe(0);
      }
    }
  });

  it('marks the level that introduces a tile', () => {
    const introduced = (Object.keys(INTRODUCED_AT) as TileKind[]).find(
      (kind) => INTRODUCED_AT[kind] === level.id,
    );
    expect(level.introduces).toBe(introduced);
  });
});

describe('difficulty', () => {
  it('lets a simple greedy bot win levels 1 to 10 in at least 80% of 20 tries', () => {
    for (const level of LEVELS.slice(0, 10)) {
      let wins = 0;
      for (let seed = 1; seed <= 20; seed++) {
        if (playWithBot(startLevel(level, seed * 7919)).result === 'won') {
          wins++;
        }
      }
      expect(wins, `level ${level.id}`).toBeGreaterThanOrEqual(16);
    }
  }, 60000);
});
