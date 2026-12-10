import { describe, expect, it } from 'vitest';
import {
  BOARD_SIZE,
  type Board,
  canPlace,
  cellIndex,
  cellsInLines,
  clearLines,
  createBoard,
  findFullLines,
  fitsAnywhere,
  lineCount,
  place,
} from '../src/core/board';
import { getPiece } from '../src/core/pieces';

const single = getPiece('single-0');
const square2 = getPiece('square2-0');
const square3 = getPiece('square3-0');
const line5Across = getPiece('line5-0');

function fillRow(board: Board, row: number, except: number[] = []): Board {
  return board.map((value, i) =>
    Math.floor(i / BOARD_SIZE) === row && !except.includes(i % BOARD_SIZE) ? 1 : value,
  );
}

function fillCol(board: Board, col: number, except: number[] = []): Board {
  return board.map((value, i) =>
    i % BOARD_SIZE === col && !except.includes(Math.floor(i / BOARD_SIZE)) ? 1 : value,
  );
}

function fillAllExcept(free: [number, number][]): Board {
  const freeIndexes = free.map(([row, col]) => cellIndex(row, col));
  return createBoard().map((_, i) => (freeIndexes.includes(i) ? 0 : 1));
}

describe('createBoard', () => {
  it('makes 64 empty cells', () => {
    const board = createBoard();
    expect(board).toHaveLength(64);
    expect(board.every((value) => value === 0)).toBe(true);
  });
});

describe('cellIndex', () => {
  it('counts in reading order', () => {
    expect(cellIndex(0, 0)).toBe(0);
    expect(cellIndex(0, 7)).toBe(7);
    expect(cellIndex(1, 0)).toBe(8);
    expect(cellIndex(7, 7)).toBe(63);
  });
});

describe('canPlace', () => {
  it('allows a piece on an empty board', () => {
    expect(canPlace(createBoard(), square2, 0, 0)).toBe(true);
    expect(canPlace(createBoard(), square2, 6, 6)).toBe(true);
  });

  it('refuses a piece that sticks out at the edge', () => {
    expect(canPlace(createBoard(), square2, 7, 0)).toBe(false);
    expect(canPlace(createBoard(), square2, 0, 7)).toBe(false);
    expect(canPlace(createBoard(), line5Across, 0, 4)).toBe(false);
    expect(canPlace(createBoard(), single, -1, 0)).toBe(false);
  });

  it('refuses a piece that overlaps a filled cell', () => {
    const board = place(createBoard(), single, 3, 3, 0);
    expect(canPlace(board, square2, 2, 2)).toBe(false);
    expect(canPlace(board, square2, 3, 4)).toBe(true);
  });

  it('only looks at the cells of the piece, not its bounding box', () => {
    const corner = getPiece('corner3-0');
    const board = place(createBoard(), single, 0, 1, 0);
    expect(corner.cells).not.toContainEqual([0, 1]);
    expect(canPlace(board, corner, 0, 0)).toBe(true);
  });
});

describe('place', () => {
  it('fills the cells with the color number plus one', () => {
    const board = place(createBoard(), square2, 1, 2, 4);
    expect(board[cellIndex(1, 2)]).toBe(5);
    expect(board[cellIndex(1, 3)]).toBe(5);
    expect(board[cellIndex(2, 2)]).toBe(5);
    expect(board[cellIndex(2, 3)]).toBe(5);
    expect(board.filter((value) => value !== 0)).toHaveLength(4);
  });

  it('does not change the original board', () => {
    const board = createBoard();
    place(board, square2, 0, 0, 0);
    expect(board.every((value) => value === 0)).toBe(true);
  });

  it('throws when the piece does not fit', () => {
    expect(() => place(createBoard(), square3, 6, 6, 0)).toThrow();
  });
});

describe('findFullLines', () => {
  it('finds nothing on an empty board', () => {
    expect(findFullLines(createBoard())).toEqual({ rows: [], cols: [] });
  });

  it('finds a full row', () => {
    expect(findFullLines(fillRow(createBoard(), 4))).toEqual({ rows: [4], cols: [] });
  });

  it('finds a full column', () => {
    expect(findFullLines(fillCol(createBoard(), 2))).toEqual({ rows: [], cols: [2] });
  });

  it('finds a row and a column at the same time', () => {
    const board = fillCol(fillRow(createBoard(), 0), 7);
    expect(findFullLines(board)).toEqual({ rows: [0], cols: [7] });
  });

  it('ignores an almost full row', () => {
    expect(findFullLines(fillRow(createBoard(), 4, [5]))).toEqual({ rows: [], cols: [] });
  });

  it('notices a line completed by placing a piece', () => {
    const board = place(fillRow(createBoard(), 3, [3, 4]), getPiece('line2-0'), 3, 3, 0);
    expect(findFullLines(board).rows).toEqual([3]);
  });
});

describe('clearLines', () => {
  it('empties a full row and keeps the rest', () => {
    const board = place(fillRow(createBoard(), 2), single, 5, 5, 2);
    const cleared = clearLines(board, findFullLines(board));
    expect(cleared.filter((value) => value !== 0)).toHaveLength(1);
    expect(cleared[cellIndex(5, 5)]).toBe(3);
  });

  it('clears a row and a column together, 15 cells in total', () => {
    const board = fillCol(fillRow(createBoard(), 6), 1);
    expect(board.filter((value) => value !== 0)).toHaveLength(15);
    const cleared = clearLines(board, findFullLines(board));
    expect(cleared.every((value) => value === 0)).toBe(true);
  });

  it('does not change the original board', () => {
    const board = fillRow(createBoard(), 0);
    clearLines(board, { rows: [0], cols: [] });
    expect(board.filter((value) => value !== 0)).toHaveLength(8);
  });
});

describe('fitsAnywhere', () => {
  it('finds room on an empty board', () => {
    expect(fitsAnywhere(createBoard(), square3)).toBe(true);
  });

  it('finds the one spot that is still free', () => {
    const board = fillAllExcept([
      [6, 6],
      [6, 7],
      [7, 6],
      [7, 7],
    ]);
    expect(fitsAnywhere(board, square2)).toBe(true);
    expect(fitsAnywhere(board, square3)).toBe(false);
  });

  it('says no when the free cells have the wrong shape', () => {
    const board = fillAllExcept([
      [0, 0],
      [2, 2],
      [4, 4],
    ]);
    expect(fitsAnywhere(board, single)).toBe(true);
    expect(fitsAnywhere(board, getPiece('line2-0'))).toBe(false);
  });

  it('says no on a full board', () => {
    expect(fitsAnywhere(fillAllExcept([]), single)).toBe(false);
  });
});

describe('lineCount', () => {
  it('adds rows and columns', () => {
    expect(lineCount({ rows: [1, 2], cols: [5] })).toBe(3);
    expect(lineCount({ rows: [], cols: [] })).toBe(0);
  });
});

describe('cellsInLines', () => {
  it('lists the 8 cells of a row', () => {
    expect(cellsInLines({ rows: [1], cols: [] })).toEqual([8, 9, 10, 11, 12, 13, 14, 15]);
  });

  it('counts the crossing of a row and a column once', () => {
    expect(cellsInLines({ rows: [0], cols: [0] })).toHaveLength(15);
    expect(cellsInLines({ rows: [0, 1], cols: [] })).toHaveLength(16);
  });
});
