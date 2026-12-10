import { BOARD_SIZE, type Board, canPlace, cellIndex } from './board';
import { type Piece, PIECES } from './pieces';
import { pickWeighted, type Rng } from './rng';

interface LineCounts {
  readonly rows: readonly number[];
  readonly cols: readonly number[];
}

function countFilled(board: Board): LineCounts {
  const rows = new Array<number>(BOARD_SIZE).fill(0);
  const cols = new Array<number>(BOARD_SIZE).fill(0);
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[cellIndex(row, col)] !== 0) {
        rows[row] = (rows[row] ?? 0) + 1;
        cols[col] = (cols[col] ?? 0) + 1;
      }
    }
  }
  return { rows, cols };
}

export function fillRatio(board: Board): number {
  return board.filter((value) => value !== 0).length / board.length;
}

function placementCompletesLine(piece: Piece, row: number, col: number, counts: LineCounts) {
  const addedRows = new Map<number, number>();
  const addedCols = new Map<number, number>();
  for (const [dRow, dCol] of piece.cells) {
    addedRows.set(row + dRow, (addedRows.get(row + dRow) ?? 0) + 1);
    addedCols.set(col + dCol, (addedCols.get(col + dCol) ?? 0) + 1);
  }
  for (const [r, added] of addedRows) {
    if ((counts.rows[r] ?? 0) + added === BOARD_SIZE) {
      return true;
    }
  }
  for (const [c, added] of addedCols) {
    if ((counts.cols[c] ?? 0) + added === BOARD_SIZE) {
      return true;
    }
  }
  return false;
}

export interface PieceOutlook {
  readonly fits: boolean;
  readonly completesLine: boolean;
}

/** Whether a piece fits anywhere, and whether some spot would finish a row or column. */
export function pieceOutlook(board: Board, piece: Piece): PieceOutlook {
  const counts = countFilled(board);
  let fits = false;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (canPlace(board, piece, row, col)) {
        fits = true;
        if (placementCompletesLine(piece, row, col, counts)) {
          return { fits, completesLine: true };
        }
      }
    }
  }
  return { fits, completesLine: false };
}

interface WeightedPiece {
  readonly piece: Piece;
  readonly weight: number;
  readonly fits: boolean;
}

/**
 * The fuller the board, the more the weights lean toward pieces that fit and pieces that can
 * finish a line, so a crowded board still feels fair instead of hopeless.
 */
export function smartWeights(board: Board): WeightedPiece[] {
  const fill = fillRatio(board);
  return PIECES.map((piece) => {
    const outlook = pieceOutlook(board, piece);
    let factor = outlook.fits ? 1 + fill * 1.5 : Math.max(0.15, 1 - fill * 1.2);
    if (outlook.completesLine) {
      factor *= 1 + fill * 3;
    }
    return { piece, weight: piece.weight * factor, fits: outlook.fits };
  });
}

/**
 * Picks `count` pieces. With `smart`, the weights follow the board and at least one picked piece
 * fits whenever any piece could.
 */
export function dealPieces(rng: Rng, board: Board, count: number, smart: boolean): Piece[] {
  if (!smart) {
    return Array.from({ length: count }, () => pickWeighted(rng, PIECES));
  }
  const weighted = smartWeights(board);
  const picks = Array.from({ length: count }, () => pickWeighted(rng, weighted));
  const fitting = weighted.filter((item) => item.fits);
  if (!picks.some((item) => item.fits) && fitting.length > 0) {
    const slot = Math.floor(rng.next() * count);
    picks[slot] = pickWeighted(rng, fitting);
  }
  return picks.map((item) => item.piece);
}
