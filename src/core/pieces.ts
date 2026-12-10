export type Cell = readonly [row: number, col: number];

export interface Piece {
  readonly id: string;
  readonly cells: readonly Cell[];
  readonly weight: number;
}

export const COLOR_COUNT = 6;

/** Shifts cells so the smallest row and column are 0, and sorts them in reading order. */
export function normalize(cells: readonly Cell[]): Cell[] {
  const minRow = Math.min(...cells.map(([row]) => row));
  const minCol = Math.min(...cells.map(([, col]) => col));
  return cells
    .map(([row, col]): Cell => [row - minRow, col - minCol])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** Rotates a quarter turn clockwise. */
export function rotate(cells: readonly Cell[]): Cell[] {
  return normalize(cells.map(([row, col]): Cell => [col, -row]));
}

export function mirror(cells: readonly Cell[]): Cell[] {
  return normalize(cells.map(([row, col]): Cell => [row, -col]));
}

/** Returns the shape and its next `count - 1` quarter turns. */
export function rotations(cells: readonly Cell[], count: number): Cell[][] {
  const result: Cell[][] = [normalize(cells)];
  for (let i = 1; i < count; i++) {
    const previous = result[i - 1] as Cell[];
    result.push(rotate(previous));
  }
  return result;
}

export function pieceSize(piece: Piece): { rows: number; cols: number } {
  return {
    rows: Math.max(...piece.cells.map(([row]) => row)) + 1,
    cols: Math.max(...piece.cells.map(([, col]) => col)) + 1,
  };
}

function line(length: number): Cell[] {
  return Array.from({ length }, (_, col): Cell => [0, col]);
}

function square(side: number): Cell[] {
  return Array.from({ length: side * side }, (_, i): Cell => [Math.floor(i / side), i % side]);
}

function variants(name: string, shapes: Cell[][], weight: number): Piece[] {
  return shapes.map((cells, i) => ({ id: `${name}-${i}`, cells, weight }));
}

const SMALL_CORNER: Cell[] = [
  [0, 0],
  [1, 0],
  [1, 1],
];
const L_SHAPE: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
];
const T_SHAPE: Cell[] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 1],
];
const S_SHAPE: Cell[] = [
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 1],
];
const BIG_CORNER: Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
];

// S and Z only have two distinct orientations each, so a half turn would repeat a shape.
export const PIECES: readonly Piece[] = [
  ...variants('single', [line(1)], 2),
  ...variants('line2', rotations(line(2), 2), 3),
  ...variants('line3', rotations(line(3), 2), 3),
  ...variants('line4', rotations(line(4), 2), 2),
  ...variants('line5', rotations(line(5), 2), 1),
  ...variants('square2', [square(2)], 3),
  ...variants('square3', [square(3)], 1),
  ...variants('corner3', rotations(SMALL_CORNER, 4), 2),
  ...variants('l', rotations(L_SHAPE, 4), 1),
  ...variants('j', rotations(mirror(L_SHAPE), 4), 1),
  ...variants('t', rotations(T_SHAPE, 4), 1),
  ...variants('s', rotations(S_SHAPE, 2), 1),
  ...variants('z', rotations(mirror(S_SHAPE), 2), 1),
  ...variants('corner5', rotations(BIG_CORNER, 4), 1),
];

export function getPiece(id: string): Piece {
  const piece = PIECES.find((candidate) => candidate.id === id);
  if (!piece) {
    throw new Error(`Unknown piece: ${id}`);
  }
  return piece;
}
