import { describe, expect, it } from 'vitest';
import { BLOCKED } from '../src/core/tiles';
import { cellIndex } from '../src/core/board';
import { endGame, type TrayPiece } from '../src/core/game';
import {
  addExtraMoves,
  type Goal,
  goalProgress,
  type LevelDefinition,
  type LevelState,
  loseLevel,
  parseLayout,
  playLevelMove,
  starsFor,
  startLevel,
  updateLevelGame,
} from '../src/core/level';

const EMPTY = [
  '........',
  '........',
  '........',
  '........',
  '........',
  '........',
  '........',
  '........',
];

function level(overrides: Partial<LevelDefinition>): LevelDefinition {
  return { id: 1, garden: 'spring', moves: 10, goals: [], layout: EMPTY, ...overrides };
}

const singles: TrayPiece[] = [
  { pieceId: 'single-0', colorIndex: 0 },
  { pieceId: 'single-0', colorIndex: 1 },
  { pieceId: 'single-0', colorIndex: 2 },
];

/** Starts a level and hands it three singles, so moves are fully under control. */
function start(definition: LevelDefinition): LevelState {
  const state = startLevel(definition, 1);
  return { ...state, game: { ...state.game, tray: singles, buds: [] } };
}

function firstGoal(state: LevelState): Goal {
  const goal = state.level.goals[0];
  if (!goal) {
    throw new Error('Level has no goals');
  }
  return goal;
}

/** Plays a single at (row, col), topping the tray up with singles first. */
function move(state: LevelState, row: number, col: number): LevelState {
  return playLevelMove({ ...state, game: { ...state.game, tray: singles } }, 0, row, col);
}

describe('parseLayout', () => {
  it('reads blocks, stones, weeds and block tiles', () => {
    const { board, tiles } = parseLayout([
      '1.......',
      '.S......',
      '..C.....',
      '...W....',
      '....I...',
      '.....F..',
      '......B.',
      '.......G',
    ]);
    expect(board[0]).toBe(1);
    expect(board[cellIndex(1, 1)]).toBe(BLOCKED);
    expect(tiles[cellIndex(1, 1)]).toEqual({ kind: 'stone', cracked: false });
    expect(tiles[cellIndex(2, 2)]).toEqual({ kind: 'stone', cracked: true });
    expect(tiles[cellIndex(3, 3)]).toEqual({ kind: 'weed' });
    expect(tiles[cellIndex(4, 4)]).toEqual({ kind: 'ice' });
    expect(board[cellIndex(4, 4)]).toBeGreaterThan(0);
    expect(board[cellIndex(4, 4)]).toBeLessThan(BLOCKED);
    expect(tiles[cellIndex(5, 5)]).toEqual({ kind: 'flower' });
    expect(tiles[cellIndex(6, 6)]).toEqual({ kind: 'bee' });
    expect(tiles[cellIndex(7, 7)]).toEqual({ kind: 'goldenSeed' });
    expect(board.filter((value) => value !== 0)).toHaveLength(8);
  });

  it('refuses a layout of the wrong size or with unknown characters', () => {
    expect(() => parseLayout(['........'])).toThrow();
    expect(() => parseLayout([...EMPTY.slice(1), '...x....'])).toThrow();
  });
});

describe('goals', () => {
  it('counts down flowers', () => {
    const state = start(
      level({ goals: [{ type: 'flowers', target: 2 }], layout: ['FFFFFFF.', ...EMPTY.slice(1)] }),
    );
    expect(goalProgress(state.game, firstGoal(state)).remaining).toBe(2);
    const next = move(state, 0, 7);
    expect(next.game.collected.flowers).toBe(7);
    expect(next.result).toBe('won');
  });

  it('wants every stone broken, which takes two clears', () => {
    let state = start(
      level({ goals: [{ type: 'stones' }], layout: ['SSSSSSS.', ...EMPTY.slice(1)] }),
    );
    state = move(state, 0, 7);
    expect(goalProgress(state.game, { type: 'stones' }).remaining).toBe(7);
    expect(state.result).toBe('playing');
    state = move(state, 0, 7);
    expect(goalProgress(state.game, { type: 'stones' }).remaining).toBe(0);
    expect(state.result).toBe('won');
  });

  it('wants all ice melted', () => {
    const state = start(
      level({ goals: [{ type: 'ice' }], layout: ['IIIIIII.', ...EMPTY.slice(1)] }),
    );
    expect(goalProgress(state.game, { type: 'ice' }).remaining).toBe(7);
    expect(move(state, 0, 7).result).toBe('won');
  });

  it('wants all weeds gone', () => {
    const state = start(
      level({ goals: [{ type: 'weeds' }], layout: ['WWW1111.', ...EMPTY.slice(1)] }),
    );
    expect(goalProgress(state.game, { type: 'weeds' }).remaining).toBe(3);
    expect(move(state, 0, 7).result).toBe('won');
  });

  it('counts lines', () => {
    let state = start(
      level({
        goals: [{ type: 'lines', target: 2 }],
        layout: ['1111111.', '2222222.', ...EMPTY.slice(2)],
      }),
    );
    state = move(state, 0, 7);
    expect(goalProgress(state.game, firstGoal(state)).remaining).toBe(1);
    expect(state.result).toBe('playing');
    state = move(state, 1, 7);
    expect(state.result).toBe('won');
  });

  it('counts points for a score goal', () => {
    const state = start(
      level({ goals: [{ type: 'score', target: 50 }], layout: ['1111111.', ...EMPTY.slice(1)] }),
    );
    expect(goalProgress(state.game, firstGoal(state)).remaining).toBe(50);
    expect(move(state, 0, 7).result).toBe('won');
  });

  it('needs every goal for a win', () => {
    const state = start(
      level({
        goals: [{ type: 'lines', target: 1 }, { type: 'stones' }],
        layout: ['1111111.', '.......S', ...EMPTY.slice(2)],
      }),
    );
    expect(move(state, 0, 7).result).toBe('playing');
  });
});

describe('losing', () => {
  it('is lost when the moves run out', () => {
    let state = start(level({ moves: 2, goals: [{ type: 'lines', target: 5 }] }));
    state = move(state, 0, 0);
    expect(state.movesLeft).toBe(1);
    state = move(state, 5, 5);
    expect(state.movesLeft).toBe(0);
    expect(state.result).toBe('lost');
  });

  it('ignores moves once the level is over', () => {
    let state = start(level({ moves: 1, goals: [{ type: 'lines', target: 5 }] }));
    state = move(state, 0, 0);
    expect(playLevelMove(state, 1, 4, 4)).toBe(state);
  });

  it('is lost when the game ends because nothing fits', () => {
    const state = start(level({ goals: [{ type: 'lines', target: 5 }] }));
    expect(updateLevelGame(state, endGame(state.game)).result).toBe('lost');
    expect(loseLevel(state).result).toBe('lost');
  });

  it('gives five extra moves once', () => {
    let state = start(level({ moves: 1, goals: [{ type: 'lines', target: 5 }] }));
    state = move(state, 0, 0);
    const extra = addExtraMoves(state);
    expect(extra.result).toBe('playing');
    expect(extra.movesLeft).toBe(5);
    expect(extra.extraMovesUsed).toBe(true);
    const lostAgain = { ...extra, movesLeft: 0, result: 'lost' as const };
    expect(addExtraMoves(lostAgain)).toBe(lostAgain);
  });

  it('gives no extra moves while still playing', () => {
    const state = start(level({ goals: [{ type: 'lines', target: 5 }] }));
    expect(addExtraMoves(state)).toBe(state);
  });
});

describe('starsFor', () => {
  const won = (movesLeft: number, moves = 20): LevelState => ({
    ...start(level({ moves })),
    movesLeft,
    result: 'won',
  });

  it('gives 1 star for a plain win', () => {
    expect(starsFor(won(0))).toBe(1);
    expect(starsFor(won(4))).toBe(1);
  });

  it('gives 2 stars with at least a quarter of the moves left', () => {
    expect(starsFor(won(5))).toBe(2);
    expect(starsFor(won(9))).toBe(2);
  });

  it('gives 3 stars with at least half the moves left', () => {
    expect(starsFor(won(10))).toBe(3);
    expect(starsFor(won(20))).toBe(3);
  });

  it('gives no stars without a win', () => {
    expect(starsFor({ ...won(10), result: 'lost' })).toBe(0);
  });
});

describe('startLevel', () => {
  it('deals other pieces for another attempt', () => {
    const definition = level({ goals: [{ type: 'lines', target: 1 }] });
    const trays = new Set(
      [1, 2, 3, 4].map((seed) => JSON.stringify(startLevel(definition, seed).game.tray)),
    );
    expect(trays.size).toBeGreaterThan(1);
  });

  it('starts from the layout', () => {
    const state = startLevel(level({ layout: ['S.......', ...EMPTY.slice(1)] }), 1);
    expect(state.game.board[0]).toBe(BLOCKED);
    expect(state.movesLeft).toBe(10);
  });
});
