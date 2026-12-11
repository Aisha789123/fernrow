import { describe, expect, it } from 'vitest';
import { type Board, createBoard } from '../src/core/board';
import { createGame, type GameState, placeFromTray, type TrayPiece } from '../src/core/game';
import { createTiles } from '../src/core/tiles';

const singles: TrayPiece[] = [
  { pieceId: 'single-0', colorIndex: 0 },
  { pieceId: 'single-0', colorIndex: 1 },
  { pieceId: 'single-0', colorIndex: 2 },
];

function withBoard(state: GameState, board: Board): GameState {
  return { ...state, board, tiles: createTiles(), tray: singles, buds: [] };
}

describe('Classic score milestones', () => {
  it('gives 5 seeds for every 1,000 points passed', () => {
    const game = {
      ...createGame({ seed: 1, milestoneStep: 1000 }),
      score: 990,
      tray: singles,
      buds: [],
    };
    const board = createBoard().map((_, i) => ((i < 8 && i !== 3) || i === 63 ? 1 : 0));
    const next = placeFromTray(withBoard({ ...game, score: 990 }, board), 0, 0, 3);
    expect(next.lastMove?.milestones).toBe(1);
    expect(next.seeds).toBe(1 + 5);
  });

  it('gives nothing when milestones are off', () => {
    const game = { ...createGame({ seed: 1 }), score: 999, tray: singles, buds: [] };
    expect(placeFromTray(game, 0, 5, 5).lastMove?.milestones).toBe(0);
  });
});

describe('Zen', () => {
  /** Only single cells fit: every row and column has gaps but no two gaps touch. */
  const crowded = createBoard().map((_, i) => ((Math.floor(i / 8) + (i % 8)) % 3 === 0 ? 0 : 1));

  it('never ends: a stuck board is swept instead', () => {
    const zen = withBoard(createGame({ seed: 4, zen: true }), crowded);
    const stuckTray: GameState = {
      ...zen,
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, { pieceId: 'square3-0', colorIndex: 1 }, null],
    };
    const next = placeFromTray(stuckTray, 0, 0, 0);
    expect(next.status).toBe('playing');
    expect(next.lastMove?.zenSweep.length).toBeGreaterThanOrEqual(16);
    expect(next.board.filter((value) => value === 0).length).toBeGreaterThan(
      crowded.filter((value) => value === 0).length,
    );
  });

  it('gets stuck like normal outside Zen', () => {
    const plain = withBoard(createGame({ seed: 4 }), crowded);
    const stuckTray: GameState = {
      ...plain,
      tray: [{ pieceId: 'single-0', colorIndex: 0 }, { pieceId: 'square3-0', colorIndex: 1 }, null],
    };
    expect(placeFromTray(stuckTray, 0, 0, 0).status).toBe('stuck');
  });

  it('leaves the board alone while pieces still fit', () => {
    const zen = withBoard(createGame({ seed: 4, zen: true }), createBoard());
    const next = placeFromTray(zen, 0, 0, 0);
    expect(next.lastMove?.zenSweep).toEqual([]);
  });
});
