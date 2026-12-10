import { describe, expect, it } from 'vitest';
import { canPlace, cellIndex, createBoard, type Board } from '../src/core/board';
import {
  anyPieceFits,
  canPlaceFromTray,
  createGame,
  endGame,
  type GameState,
  placeFromTray,
  replant,
  seedsEarned,
  trayPieces,
  TRAY_SIZE,
} from '../src/core/game';
import { getPiece } from '../src/core/pieces';

function boardWithFreeCells(free: [number, number][]): Board {
  const freeIndexes = free.map(([row, col]) => cellIndex(row, col));
  return createBoard().map((_, i) => (freeIndexes.includes(i) ? 0 : 1));
}

function gameWith(overrides: Partial<GameState>): GameState {
  return { ...createGame({ seed: 1 }), ...overrides };
}

function firstFreeSpot(state: GameState, slot: number): [number, number] {
  const trayPiece = state.tray[slot];
  if (!trayPiece) {
    throw new Error('Empty slot');
  }
  const piece = getPiece(trayPiece.pieceId);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (canPlace(state.board, piece, row, col)) {
        return [row, col];
      }
    }
  }
  throw new Error('No room');
}

function playTurns(seed: number, turns: number): GameState {
  let state = createGame({ seed });
  for (let i = 0; i < turns && state.status === 'playing'; i++) {
    const slot = state.tray.findIndex(
      (current, index) => current !== null && anyFitsInSlot(state, index),
    );
    const [row, col] = firstFreeSpot(state, slot);
    state = placeFromTray(state, slot, row, col);
  }
  return state;
}

function anyFitsInSlot(state: GameState, slot: number): boolean {
  try {
    firstFreeSpot(state, slot);
    return true;
  } catch {
    return false;
  }
}

describe('createGame', () => {
  it('starts with an empty board and a full tray', () => {
    const game = createGame({ seed: 123 });
    expect(game.board.every((value) => value === 0)).toBe(true);
    expect(game.tray).toHaveLength(TRAY_SIZE);
    expect(game.tray.every((slot) => slot !== null)).toBe(true);
    expect(game.status).toBe('playing');
    expect(game.score).toBe(0);
    expect(game.replantUsed).toBe(false);
  });

  it('deals the same pieces for the same seed', () => {
    expect(createGame({ seed: 2026 }).tray).toEqual(createGame({ seed: 2026 }).tray);
  });

  it('deals different pieces for different seeds', () => {
    const trays = new Set([1, 2, 3, 4, 5].map((seed) => JSON.stringify(createGame({ seed }).tray)));
    expect(trays.size).toBeGreaterThan(1);
  });

  it('uses color numbers 0 to 5', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const slot of createGame({ seed }).tray) {
        expect(slot?.colorIndex).toBeGreaterThanOrEqual(0);
        expect(slot?.colorIndex).toBeLessThan(6);
      }
    }
  });
});

describe('placeFromTray', () => {
  it('places the piece and empties its slot', () => {
    const game = createGame({ seed: 5 });
    const next = placeFromTray(game, 0, 0, 0);
    expect(next.tray[0]).toBeNull();
    expect(next.piecesPlaced).toBe(1);
    expect(next.board.some((value) => value !== 0)).toBe(true);
  });

  it('ignores a move that does not fit', () => {
    const game = createGame({ seed: 5 });
    expect(placeFromTray(game, 0, 7, 7 + 5)).toBe(game);
  });

  it('ignores an empty slot', () => {
    const game = placeFromTray(createGame({ seed: 5 }), 0, 0, 0);
    expect(placeFromTray(game, 0, 4, 4)).toBe(game);
  });

  it('deals three new pieces after the third is placed', () => {
    const state = playTurns(8, 3);
    expect(state.piecesPlaced).toBe(3);
    expect(state.tray.every((slot) => slot !== null)).toBe(true);
  });

  it('plays the same game twice with the same seed', () => {
    expect(playTurns(77, 12)).toEqual(playTurns(77, 12));
  });

  it('clears a full row after placing', () => {
    const board = boardWithFreeCells([
      [0, 0],
      [5, 5],
    ]).map((value, i) => (i >= 8 ? 0 : value));
    const game = gameWith({
      board,
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, null, null],
    });
    const next = placeFromTray(game, 0, 0, 0);
    expect(next.board.every((value) => value === 0)).toBe(true);
  });
});

describe('game over', () => {
  // Every row and column keeps open cells and no two open cells touch, so only a single fits.
  const almostFull: Board = createBoard().map((_, i) =>
    (Math.floor(i / 8) + (i % 8)) % 3 === 0 ? 0 : 1,
  );

  it('is stuck, not over, while replanting is still possible', () => {
    const game = gameWith({
      board: almostFull,
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, { pieceId: 'square3-0', colorIndex: 1 }, null],
    });
    const next = placeFromTray(game, 0, 0, 0);
    expect(anyPieceFits(next)).toBe(false);
    expect(next.status).toBe('stuck');
  });

  it('is over when nothing fits and replanting was used', () => {
    const game = gameWith({
      board: almostFull,
      replantUsed: true,
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, { pieceId: 'square3-0', colorIndex: 1 }, null],
    });
    expect(placeFromTray(game, 0, 0, 0).status).toBe('over');
  });

  it('keeps playing while one piece still fits', () => {
    const game = gameWith({
      board: almostFull,
      tray: [
        { pieceId: 'single-0', colorIndex: 0 },
        { pieceId: 'single-0', colorIndex: 1 },
        { pieceId: 'square3-0', colorIndex: 1 },
      ],
    });
    expect(placeFromTray(game, 0, 0, 0).status).toBe('playing');
  });

  it('ends a game with a piece limit', () => {
    let game = createGame({ seed: 3, pieceLimit: 5 });
    for (let i = 0; i < 5; i++) {
      expect(game.status).toBe('playing');
      const slot = game.tray.findIndex((current) => current !== null);
      const [row, col] = firstFreeSpot(game, slot);
      game = placeFromTray(game, slot, row, col);
    }
    expect(game.status).toBe('over');
    expect(playTurns(3, 5).status).toBe('playing');
  });

  it('refuses moves once the game is over', () => {
    const over = endGame(createGame({ seed: 4 }));
    expect(over.status).toBe('over');
    expect(canPlaceFromTray(over, 0, 0, 0)).toBe(false);
    expect(placeFromTray(over, 0, 0, 0)).toBe(over);
  });
});

describe('replant', () => {
  it('swaps one piece and can only be used once', () => {
    const game = createGame({ seed: 10 });
    const once = replant(game, 1);
    expect(once.replantUsed).toBe(true);
    expect(once.tray[0]).toEqual(game.tray[0]);
    expect(once.tray[2]).toEqual(game.tray[2]);
    expect(once.rngState).not.toBe(game.rngState);
    expect(replant(once, 1)).toBe(once);
  });

  it('can rescue a stuck game', () => {
    const game = gameWith({
      board: boardWithFreeCells([[2, 2]]),
      status: 'stuck',
      tray: [{ pieceId: 'square3-0', colorIndex: 0 }, null, null],
    });
    let rescued: GameState | null = null;
    for (let seed = 0; seed < 200 && !rescued; seed++) {
      const result = replant({ ...game, rngState: seed }, 0);
      if (result.tray[0]?.pieceId === 'single-0') {
        rescued = result;
      }
    }
    expect(rescued?.status).toBe('playing');
  });

  it('ends the game when the new piece does not fit either', () => {
    const game = gameWith({
      board: boardWithFreeCells([]),
      status: 'stuck',
      tray: [{ pieceId: 'square3-0', colorIndex: 0 }, null, null],
    });
    expect(replant(game, 0).status).toBe('over');
  });

  it('ignores an empty slot', () => {
    const game = gameWith({ tray: [null, { pieceId: 'single-0', colorIndex: 0 }, null] });
    expect(replant(game, 0)).toBe(game);
  });
});

describe('trayPieces', () => {
  it('lists only the slots that still have a piece', () => {
    const game = gameWith({
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, null, { pieceId: 't-0', colorIndex: 2 }],
    });
    expect(trayPieces(game).map((piece) => piece.id)).toEqual(['single-0', 't-0']);
  });
});

/** One full-but-one row, plus a lone block in the corner so clearing the row is not a perfect clear. */
function rowAlmostFull(row: number, openCol: number): Board {
  return createBoard().map((_, i) =>
    (Math.floor(i / 8) === row && i % 8 !== openCol) || i === 63 ? 1 : 0,
  );
}

const singleTray = [
  { pieceId: 'single-0', colorIndex: 0 },
  { pieceId: 'single-0', colorIndex: 1 },
  { pieceId: 'single-0', colorIndex: 2 },
];

describe('scoring in a game', () => {
  it('gives one point per placed cell', () => {
    const game = gameWith({
      tray: [{ pieceId: 'square2-0', colorIndex: 0 }, null, null],
      buds: [],
    });
    const next = placeFromTray(game, 0, 4, 4);
    expect(next.score - game.score).toBe(4);
  });

  it('gives 81 points and a seed for a single that finishes a row', () => {
    const game = gameWith({ board: rowAlmostFull(2, 5), tray: singleTray, buds: [] });
    const next = placeFromTray(game, 0, 2, 5);
    expect(next.score).toBe(81);
    expect(next.seeds).toBe(1);
    expect(next.combo).toBe(1);
    expect(next.linesCleared).toBe(1);
    expect(next.lastMove?.clearedCells).toHaveLength(8);
    expect(next.lastMove?.lines).toEqual({ rows: [2], cols: [] });
  });

  it('gives 301 points for a row and a column at once', () => {
    const board = createBoard().map((_, i) =>
      ((Math.floor(i / 8) === 0 || i % 8 === 0) && i !== 0) || i === 63 ? 1 : 0,
    );
    const game = gameWith({ board, tray: singleTray, buds: [] });
    const next = placeFromTray(game, 0, 0, 0);
    expect(next.score).toBe(301);
    expect(next.seeds).toBe(2);
  });

  it('builds a combo over moves and resets it after three empty moves', () => {
    let game = gameWith({ board: rowAlmostFull(0, 0), tray: singleTray, buds: [] });
    game = placeFromTray(game, 0, 0, 0);
    game = { ...game, board: rowAlmostFull(1, 0) };
    game = placeFromTray(game, 1, 1, 0);
    expect(game.combo).toBe(2);
    expect(game.score).toBe(81 + 121);

    game = placeFromTray(game, 2, 5, 5);
    expect(game.combo).toBe(2);
    game = { ...game, tray: singleTray };
    game = placeFromTray(game, 0, 6, 6);
    game = placeFromTray(game, 1, 7, 5);
    expect(game.combo).toBe(0);
  });
});

describe('perfect clear', () => {
  it('gives 500 extra points when the whole board is empty after a clear', () => {
    const board = createBoard().map((_, i) => (Math.floor(i / 8) === 4 && i % 8 !== 2 ? 1 : 0));
    const game = gameWith({ board, tray: singleTray, buds: [] });
    const next = placeFromTray(game, 0, 4, 2);
    expect(next.lastMove?.perfectClear).toBe(true);
    expect(next.score).toBe(1 + 80 + 500);
    expect(next.lastMove?.linePoints).toBe(580);
  });

  it('does not count a move without a clear on an empty board', () => {
    const next = placeFromTray(gameWith({ tray: singleTray, buds: [] }), 0, 0, 0);
    expect(next.lastMove?.perfectClear).toBe(false);
  });
});

describe('buds', () => {
  it('blooms when its cell is cleared and gives two extra seeds', () => {
    const budCell = cellIndex(3, 4);
    const game = gameWith({ board: rowAlmostFull(3, 0), tray: singleTray, buds: [budCell] });
    const next = placeFromTray(game, 0, 3, 0);
    expect(next.buds).toEqual([]);
    expect(next.lastMove?.bloomedBuds).toEqual([budCell]);
    expect(next.seeds).toBe(1 + 2);
  });

  it('stays when a piece is placed on top of it', () => {
    const budCell = cellIndex(5, 5);
    const game = gameWith({ tray: singleTray, buds: [budCell] });
    const next = placeFromTray(game, 0, 5, 5);
    expect(next.buds).toEqual([budCell]);
  });

  it('appears on about one in five deals', () => {
    let withBud = 0;
    for (let seed = 0; seed < 1000; seed++) {
      withBud += createGame({ seed }).buds.length;
    }
    expect(withBud / 1000).toBeGreaterThan(0.15);
    expect(withBud / 1000).toBeLessThan(0.25);
  });

  it('only appears on an empty cell and never more than two at once', () => {
    for (let seed = 0; seed < 100; seed++) {
      let state = createGame({ seed });
      for (let turn = 0; turn < 30 && state.status === 'playing'; turn++) {
        const before = state.buds;
        const slot = state.tray.findIndex(
          (current, index) => current !== null && anyFitsInSlot(state, index),
        );
        const [row, col] = firstFreeSpot(state, slot);
        state = placeFromTray(state, slot, row, col);
        expect(state.buds.length).toBeLessThanOrEqual(2);
        for (const bud of state.buds.filter((cell) => !before.includes(cell))) {
          expect(state.board[bud]).toBe(0);
        }
      }
    }
  });

  it('is the same for everyone with the same seed', () => {
    expect(playTurns(2026, 15).buds).toEqual(playTurns(2026, 15).buds);
  });
});

describe('seedsEarned', () => {
  it('adds one seed per 500 points once the game is over', () => {
    const game = gameWith({ score: 1240, seeds: 9 });
    expect(seedsEarned(game)).toBe(9);
    expect(seedsEarned(endGame(game))).toBe(11);
  });
});
