import { describe, expect, it } from 'vitest';
import { type Board, cellIndex, createBoard, findFullLines } from '../src/core/board';
import { createGame, type GameState, placeFromTray } from '../src/core/game';
import { getPiece } from '../src/core/pieces';
import { createRng } from '../src/core/rng';
import {
  addCollected,
  BLOCKED,
  clearWithTiles,
  countTiles,
  createTiles,
  growWeed,
  hitCells,
  neighbours,
  NO_COLLECTED,
  setTile,
  type Tile,
  type TileGrid,
} from '../src/core/tiles';

/** Row `row` filled with color 1 except `openCol`, plus whatever tiles are given. */
function rowSetup(row: number, openCol: number, extra: [number, Tile][] = []) {
  let board: Board = createBoard().map((_, i) =>
    Math.floor(i / 8) === row && i % 8 !== openCol ? 1 : 0,
  );
  let tiles: TileGrid = createTiles();
  for (const [index, tile] of extra) {
    ({ board, tiles } = setTile(board, tiles, index, tile));
  }
  return { board, tiles };
}

function fullRow(row: number, extra: [number, Tile][] = []) {
  const setup = rowSetup(row, -1, extra);
  return { ...setup, lines: findFullLines(setup.board) };
}

const single = [
  { pieceId: 'single-0', colorIndex: 0 },
  { pieceId: 'single-0', colorIndex: 1 },
  { pieceId: 'single-0', colorIndex: 2 },
];

function gameOn(setup: { board: Board; tiles: TileGrid }, overrides: Partial<GameState> = {}) {
  return { ...createGame({ seed: 1, start: setup }), tray: single, buds: [], ...overrides };
}

describe('neighbours', () => {
  it('finds 8 cells around a middle cell and 3 around a corner', () => {
    expect(neighbours(cellIndex(3, 3), true)).toHaveLength(8);
    expect(neighbours(0, true)).toEqual([1, 8, 9]);
    expect(neighbours(0, false)).toEqual([1, 8]);
  });
});

describe('setTile', () => {
  it('blocks the cell for stones and weeds and keeps a color for ice', () => {
    const empty = { board: createBoard(), tiles: createTiles() };
    expect(setTile(empty.board, empty.tiles, 5, { kind: 'stone', cracked: false }).board[5]).toBe(
      BLOCKED,
    );
    expect(setTile(empty.board, empty.tiles, 5, { kind: 'weed' }).board[5]).toBe(BLOCKED);
    expect(setTile(empty.board, empty.tiles, 5, { kind: 'ice' }, 4).board[5]).toBe(4);
  });
});

describe('flower', () => {
  it('is collected when its line is cleared', () => {
    const { board, tiles, lines } = fullRow(2, [[cellIndex(2, 4), { kind: 'flower' }]]);
    const result = clearWithTiles(board, tiles, lines);
    expect(result.collected.flowers).toBe(1);
    expect(result.board[cellIndex(2, 4)]).toBe(0);
    expect(result.tiles[cellIndex(2, 4)]).toBeNull();
  });

  it('is collected from a piece in a real move', () => {
    const game = gameOn(rowSetup(0, 0), {
      tray: [{ pieceId: 'single-0', colorIndex: 0, tile: { cell: 0, kind: 'flower' } }, null, null],
    });
    const next = placeFromTray(game, 0, 0, 0);
    expect(next.collected.flowers).toBe(1);
    expect(next.lastMove?.collected.flowers).toBe(1);
  });

  it('stays on the board when its line is not full', () => {
    const game = gameOn(rowSetup(0, 0), {
      tray: [{ pieceId: 'single-0', colorIndex: 0, tile: { cell: 0, kind: 'flower' } }, null, null],
    });
    const next = placeFromTray(game, 0, 5, 5);
    expect(next.tiles[cellIndex(5, 5)]).toEqual({ kind: 'flower' });
    expect(next.collected.flowers).toBe(0);
  });
});

describe('stone', () => {
  const stone: Tile = { kind: 'stone', cracked: false };

  it('cracks the first time its line is cleared and stays', () => {
    const { board, tiles, lines } = fullRow(3, [[cellIndex(3, 6), stone]]);
    const result = clearWithTiles(board, tiles, lines);
    expect(result.tiles[cellIndex(3, 6)]).toEqual({ kind: 'stone', cracked: true });
    expect(result.board[cellIndex(3, 6)]).toBe(BLOCKED);
    expect(result.collected.stones).toBe(0);
    expect(result.hits.find((hit) => hit.index === cellIndex(3, 6))?.outcome).toBe('cracked');
  });

  it('breaks the second time', () => {
    const { board, tiles, lines } = fullRow(3, [
      [cellIndex(3, 6), { kind: 'stone', cracked: true }],
    ]);
    const result = clearWithTiles(board, tiles, lines);
    expect(result.board[cellIndex(3, 6)]).toBe(0);
    expect(result.collected.stones).toBe(1);
  });

  it('cannot be placed on', () => {
    const game = gameOn(rowSetup(6, 0, [[cellIndex(2, 2), stone]]));
    expect(placeFromTray(game, 0, 2, 2)).toBe(game);
  });

  it('counts toward a full line', () => {
    const game = gameOn(rowSetup(4, 0, [[cellIndex(4, 0), stone]]));
    expect(findFullLines(game.board).rows).toEqual([4]);
  });
});

describe('ice', () => {
  it('melts on the first clear and keeps the block', () => {
    const { board, tiles, lines } = fullRow(1, [[cellIndex(1, 1), { kind: 'ice' }]]);
    const result = clearWithTiles(board, tiles, lines);
    expect(result.board[cellIndex(1, 1)]).toBe(1);
    expect(result.tiles[cellIndex(1, 1)]).toBeNull();
    expect(result.collected.ice).toBe(1);
    expect(result.removed).not.toContain(cellIndex(1, 1));
  });

  it('is gone after the second clear', () => {
    const setup = fullRow(1, [[cellIndex(1, 1), { kind: 'ice' }]]);
    let { board, tiles } = setup;
    const { lines } = setup;
    ({ board, tiles } = clearWithTiles(board, tiles, lines));
    const rowAgain = board.map((value, i) => (Math.floor(i / 8) === 1 ? 1 : value));
    const result = clearWithTiles(rowAgain, tiles, findFullLines(rowAgain));
    expect(result.board[cellIndex(1, 1)]).toBe(0);
  });
});

describe('weed', () => {
  it('is pulled out when its line is cleared', () => {
    const { board, tiles, lines } = fullRow(5, [[cellIndex(5, 3), { kind: 'weed' }]]);
    const result = clearWithTiles(board, tiles, lines);
    expect(result.board[cellIndex(5, 3)]).toBe(0);
    expect(result.collected.weeds).toBe(1);
  });

  it('grows into a free cell next to it', () => {
    const start = setTile(createBoard(), createTiles(), cellIndex(3, 3), { kind: 'weed' });
    const growth = growWeed(createRng(4), start.board, start.tiles, []);
    expect(growth.grown).not.toBeNull();
    expect(neighbours(cellIndex(3, 3), false)).toContain(growth.grown);
    expect(countTiles(growth.tiles, 'weed')).toBe(2);
    expect(growth.board[growth.grown ?? 0]).toBe(BLOCKED);
  });

  it('does not grow onto cells it must avoid, or when there is no room', () => {
    const start = setTile(createBoard(), createTiles(), 0, { kind: 'weed' });
    expect(growWeed(createRng(1), start.board, start.tiles, [1, 8]).grown).toBeNull();
  });

  it('grows after four moves in a row without a clear', () => {
    let game = gameOn(rowSetup(7, 7, [[cellIndex(3, 3), { kind: 'weed' }]]));
    const spots: [number, number][] = [
      [0, 0],
      [0, 7],
      [6, 0],
      [0, 5],
    ];
    spots.forEach(([row, col], i) => {
      game = placeFromTray({ ...game, tray: single }, i % 3, row, col);
      expect(countTiles(game.tiles, 'weed')).toBe(i < 3 ? 1 : 2);
    });
    expect(game.lastMove?.grownWeed).not.toBeNull();
    expect(game.weedTimer).toBe(0);
  });

  it('does not grow while lines keep being cleared', () => {
    const game = gameOn(rowSetup(7, 0, [[cellIndex(3, 3), { kind: 'weed' }]]), { weedTimer: 3 });
    const next = placeFromTray(game, 0, 7, 0);
    expect(next.weedTimer).toBe(0);
    expect(next.lastMove?.grownWeed).toBeNull();
  });
});

describe('bee', () => {
  it('also clears the 8 cells around it', () => {
    const setup = rowSetup(4, -1, [[cellIndex(4, 4), { kind: 'bee' }]]);
    const board = setup.board.map((value, i) =>
      i === cellIndex(3, 4) || i === cellIndex(5, 5) ? 2 : value,
    );
    const cells = hitCells(board, setup.tiles, findFullLines(board));
    expect(cells).toContain(cellIndex(3, 4));
    expect(cells).toContain(cellIndex(5, 5));
    const result = clearWithTiles(board, setup.tiles, findFullLines(board));
    expect(result.board[cellIndex(3, 4)]).toBe(0);
    expect(result.board[cellIndex(5, 5)]).toBe(0);
    expect(result.collected.bees).toBe(1);
  });

  it('sets off a bee next to it', () => {
    const setup = rowSetup(0, -1, [
      [cellIndex(0, 0), { kind: 'bee' }],
      [cellIndex(1, 1), { kind: 'bee' }],
    ]);
    const board = setup.board.map((value, i) => (i === cellIndex(2, 2) ? 3 : value));
    expect(hitCells(board, setup.tiles, findFullLines(board))).toContain(cellIndex(2, 2));
  });

  it('cracks a stone next to it instead of removing it', () => {
    const setup = rowSetup(4, -1, [
      [cellIndex(4, 4), { kind: 'bee' }],
      [cellIndex(3, 3), { kind: 'stone', cracked: false }],
    ]);
    const result = clearWithTiles(setup.board, setup.tiles, findFullLines(setup.board));
    expect(result.tiles[cellIndex(3, 3)]).toEqual({ kind: 'stone', cracked: true });
  });

  it('gives extra points for the cells it clears', () => {
    const setup = rowSetup(4, 0);
    const board = setup.board.map((value, i) =>
      i === cellIndex(3, 1) || i === cellIndex(5, 1) || i === 63 ? 2 : value,
    );
    const game = gameOn(
      { board, tiles: setup.tiles },
      {
        tray: [{ pieceId: 'single-0', colorIndex: 0, tile: { cell: 0, kind: 'bee' } }, null, null],
      },
    );
    const next = placeFromTray(game, 0, 4, 0);
    expect(next.lastMove?.clearedCells).toHaveLength(10);
    expect(next.score).toBe(1 + 80 + 2 * 10);
  });
});

describe('golden seed', () => {
  it('gives 5 extra seeds when cleared', () => {
    const game = gameOn(rowSetup(2, 7), {
      board: rowSetup(2, 7).board.map((value, i) => (i === 63 ? 1 : value)),
      tray: [
        { pieceId: 'single-0', colorIndex: 0, tile: { cell: 0, kind: 'goldenSeed' } },
        null,
        null,
      ],
    });
    const next = placeFromTray(game, 0, 2, 7);
    expect(next.collected.goldenSeeds).toBe(1);
    expect(next.seeds).toBe(1 + 5);
  });
});

describe('dealing special tiles', () => {
  it('puts tiles on dealt pieces with the given chances', () => {
    let withTile = 0;
    for (let seed = 0; seed < 300; seed++) {
      const game = createGame({ seed, tileChances: { flower: 0.3, goldenSeed: 0, bee: 0 } });
      withTile += game.tray.filter((slot) => slot?.tile?.kind === 'flower').length;
    }
    expect(withTile / 900).toBeGreaterThan(0.22);
    expect(withTile / 900).toBeLessThan(0.38);
  });

  it('puts the tile on one of the piece cells', () => {
    for (let seed = 0; seed < 50; seed++) {
      const game = createGame({ seed, tileChances: { flower: 0.2, goldenSeed: 0.2, bee: 0.2 } });
      for (const slot of game.tray) {
        if (slot?.tile) {
          expect(slot.tile.cell).toBeLessThan(getPiece(slot.pieceId).cells.length);
        }
      }
    }
  });

  it('deals no tiles by default', () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(createGame({ seed }).tray.some((slot) => slot?.tile)).toBe(false);
    }
  });
});

describe('addCollected', () => {
  it('adds every kind', () => {
    const one = { ...NO_COLLECTED, flowers: 2, stones: 1 };
    expect(addCollected(one, { ...NO_COLLECTED, flowers: 1, bees: 3 })).toEqual({
      ...NO_COLLECTED,
      flowers: 3,
      stones: 1,
      bees: 3,
    });
  });
});
