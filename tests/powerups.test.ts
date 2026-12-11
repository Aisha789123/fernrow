import { describe, expect, it } from 'vitest';
import { type Board, cellIndex, createBoard } from '../src/core/board';
import { createGame, type GameState } from '../src/core/game';
import {
  addPowerUp,
  createInventory,
  hasAnyPowerUp,
  mostPlentiful,
  useRake,
  usePowerUp,
  useReplant,
  useShovel,
  useSunbeam,
} from '../src/core/powerups';
import { BLOCKED, createTiles, setTile, type TileGrid } from '../src/core/tiles';

function gameWith(board: Board, tiles: TileGrid, overrides: Partial<GameState> = {}): GameState {
  return { ...createGame({ seed: 1, start: { board, tiles } }), buds: [], ...overrides };
}

describe('inventory', () => {
  it('starts new players with 2 of each', () => {
    expect(createInventory()).toEqual({ shovel: 2, rake: 2, sunbeam: 2, replant: 2 });
  });

  it('uses one at a time and refuses when none are left', () => {
    let inventory = createInventory();
    inventory = usePowerUp(inventory, 'rake') ?? inventory;
    inventory = usePowerUp(inventory, 'rake') ?? inventory;
    expect(inventory.rake).toBe(0);
    expect(usePowerUp(inventory, 'rake')).toBeNull();
  });

  it('adds power-ups and knows whether any are left', () => {
    const empty = { shovel: 0, rake: 0, sunbeam: 0, replant: 0 };
    expect(hasAnyPowerUp(empty)).toBe(false);
    expect(addPowerUp(empty, 'sunbeam', 3).sunbeam).toBe(3);
    expect(hasAnyPowerUp(addPowerUp(empty, 'sunbeam', 1))).toBe(true);
  });

  it('finds the power-up there is most of', () => {
    expect(mostPlentiful({ shovel: 1, rake: 4, sunbeam: 0, replant: 2 })).toBe('rake');
    expect(mostPlentiful({ shovel: 0, rake: 0, sunbeam: 0, replant: 0 })).toBeNull();
  });
});

describe('useShovel', () => {
  it('digs out a block', () => {
    const board = createBoard().map((_, i) => (i === 10 ? 3 : 0));
    const next = useShovel(gameWith(board, createTiles()), 10);
    expect(next.board[10]).toBe(0);
    expect(next.lastMove?.clearedCells).toEqual([10]);
  });

  it('removes a whole stone at once and counts it', () => {
    const start = setTile(createBoard(), createTiles(), 20, { kind: 'stone', cracked: false });
    const next = useShovel(gameWith(start.board, start.tiles), 20);
    expect(next.board[20]).toBe(0);
    expect(next.tiles[20]).toBeNull();
    expect(next.collected.stones).toBe(1);
  });

  it('collects a flower and counts weeds and ice', () => {
    let board: Board = createBoard();
    let tiles: TileGrid = createTiles();
    ({ board, tiles } = setTile(board, tiles, 1, { kind: 'flower' }));
    ({ board, tiles } = setTile(board, tiles, 2, { kind: 'weed' }));
    ({ board, tiles } = setTile(board, tiles, 3, { kind: 'ice' }));
    let game = gameWith(board, tiles);
    for (const index of [1, 2, 3]) {
      game = useShovel(game, index);
    }
    expect(game.collected).toMatchObject({ flowers: 1, weeds: 1, ice: 1 });
  });

  it('gives the seeds of a golden seed', () => {
    const start = setTile(createBoard(), createTiles(), 5, { kind: 'goldenSeed' });
    expect(useShovel(gameWith(start.board, start.tiles), 5).seeds).toBe(5);
  });

  it('does nothing on an empty cell', () => {
    const game = gameWith(createBoard(), createTiles());
    expect(useShovel(game, 0)).toBe(game);
  });
});

describe('useRake', () => {
  const full = createBoard().map(() => 2);

  it('clears a whole row', () => {
    const next = useRake(gameWith(full, createTiles()), { row: 3 });
    for (let col = 0; col < 8; col++) {
      expect(next.board[cellIndex(3, col)]).toBe(0);
    }
    expect(next.board.filter((value) => value === 0)).toHaveLength(8);
  });

  it('clears a whole column, stones included', () => {
    const start = setTile(full, createTiles(), cellIndex(4, 6), { kind: 'stone', cracked: false });
    const next = useRake(gameWith(start.board, start.tiles), { col: 6 });
    for (let row = 0; row < 8; row++) {
      expect(next.board[cellIndex(row, 6)]).toBe(0);
    }
    expect(next.collected.stones).toBe(1);
    expect(next.board.includes(BLOCKED)).toBe(false);
  });

  it('turns a stuck game back into a playing one', () => {
    const stuck = gameWith(full, createTiles(), {
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, null, null],
      status: 'stuck',
    });
    expect(useRake(stuck, { row: 0 }).status).toBe('playing');
  });
});

describe('useSunbeam', () => {
  it('turns a piece into a single cell with the same color', () => {
    const game = gameWith(createBoard(), createTiles(), {
      tray: [{ pieceId: 'square3-0', colorIndex: 4 }, null, null],
    });
    expect(useSunbeam(game, 0).tray[0]).toEqual({ pieceId: 'single-0', colorIndex: 4 });
  });

  it('keeps a special tile on the piece', () => {
    const game = gameWith(createBoard(), createTiles(), {
      tray: [{ pieceId: 'line3-0', colorIndex: 1, tile: { cell: 2, kind: 'bee' } }, null, null],
    });
    expect(useSunbeam(game, 0).tray[0]?.tile).toEqual({ cell: 0, kind: 'bee' });
  });

  it('can rescue a stuck game', () => {
    const board = createBoard().map((_, i) => (i === 0 ? 0 : 1));
    const stuck = gameWith(board, createTiles(), {
      tray: [{ pieceId: 'square2-0', colorIndex: 0 }, null, null],
      status: 'stuck',
    });
    expect(useSunbeam(stuck, 0).status).toBe('playing');
  });

  it('does nothing on an empty slot or a single', () => {
    const game = gameWith(createBoard(), createTiles(), {
      tray: [null, { pieceId: 'single-0', colorIndex: 0 }, null],
    });
    expect(useSunbeam(game, 0)).toBe(game);
    expect(useSunbeam(game, 1)).toBe(game);
  });
});

describe('useReplant', () => {
  it('deals three new pieces', () => {
    const game = gameWith(createBoard(), createTiles(), {
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, null, null],
    });
    const next = useReplant(game);
    expect(next.tray.every((slot) => slot !== null)).toBe(true);
    expect(next.rngState).not.toBe(game.rngState);
  });

  it('deals the same new pieces from the same state', () => {
    const game = gameWith(createBoard(), createTiles());
    expect(useReplant(game).tray).toEqual(useReplant(game).tray);
  });
});
