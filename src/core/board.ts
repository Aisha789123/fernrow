import type { Piece } from './pieces';

export const BOARD_SIZE = 8;

/** 64 cells in reading order: 0 is empty, 1 to 6 is a color. */
export type Board = readonly number[];

export interface Lines {
  readonly rows: readonly number[];
  readonly cols: readonly number[];
}

export function createBoard(): Board {
  return new Array<number>(BOARD_SIZE * BOARD_SIZE).fill(0);
}

export function cellIndex(row: number, col: number): number {
  return row * BOARD_SIZE + col;
}

function isInside(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

/** `row` and `col` are where the top-left corner of the piece lands. */
export function canPlace(board: Board, piece: Piece, row: number, col: number): boolean {
  return piece.cells.every(([dRow, dCol]) => {
    const r = row + dRow;
    const c = col + dCol;
    return isInside(r, c) && board[cellIndex(r, c)] === 0;
  });
}

/** `colorIndex` is 0 to 5; it is stored as 1 to 6 because 0 marks an empty cell. */
export function place(
  board: Board,
  piece: Piece,
  row: number,
  col: number,
  colorIndex: number,
): Board {
  if (!canPlace(board, piece, row, col)) {
    throw new Error(`Piece ${piece.id} does not fit at ${row},${col}`);
  }
  const next = [...board];
  for (const [dRow, dCol] of piece.cells) {
    next[cellIndex(row + dRow, col + dCol)] = colorIndex + 1;
  }
  return next;
}

function range(length: number): number[] {
  return Array.from({ length }, (_, i) => i);
}

export function findFullLines(board: Board): Lines {
  const isFilled = (row: number, col: number) => board[cellIndex(row, col)] !== 0;
  return {
    rows: range(BOARD_SIZE).filter((row) => range(BOARD_SIZE).every((col) => isFilled(row, col))),
    cols: range(BOARD_SIZE).filter((col) => range(BOARD_SIZE).every((row) => isFilled(row, col))),
  };
}

export function clearLines(board: Board, lines: Lines): Board {
  return board.map((value, i) => {
    const row = Math.floor(i / BOARD_SIZE);
    const col = i % BOARD_SIZE;
    return lines.rows.includes(row) || lines.cols.includes(col) ? 0 : value;
  });
}

export function fitsAnywhere(board: Board, piece: Piece): boolean {
  return range(BOARD_SIZE).some((row) =>
    range(BOARD_SIZE).some((col) => canPlace(board, piece, row, col)),
  );
}

export function lineCount(lines: Lines): number {
  return lines.rows.length + lines.cols.length;
}

/** The cells a clear removes; a cell where a row and column cross is counted once. */
export function cellsInLines(lines: Lines): number[] {
  return range(BOARD_SIZE * BOARD_SIZE).filter(
    (i) => lines.rows.includes(Math.floor(i / BOARD_SIZE)) || lines.cols.includes(i % BOARD_SIZE),
  );
}
