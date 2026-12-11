import {
  BOARD_SIZE,
  type Board,
  canPlace,
  cellIndex,
  findFullLines,
  lineCount,
  place,
} from './board';
import type { TrayPiece } from './game';
import { type GoalType, type LevelState, playLevelMove } from './level';
import { getPiece, type Piece } from './pieces';
import { clearWithTiles, type TileGrid } from './tiles';

/**
 * A simple greedy player used to check that levels can be won. It tries every spot for every
 * piece and picks the one that helps the goals most, without looking further ahead.
 */

export interface BotMove {
  readonly slot: number;
  readonly row: number;
  readonly col: number;
}

/** Empty cells boxed in on all four sides: they will be hard to fill later. */
function holes(board: Board): number {
  let count = 0;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[cellIndex(row, col)] !== 0) {
        continue;
      }
      const closed = [
        [row - 1, col],
        [row + 1, col],
        [row, col - 1],
        [row, col + 1],
      ].every(
        ([r, c]) =>
          r === undefined ||
          c === undefined ||
          r < 0 ||
          r >= BOARD_SIZE ||
          c < 0 ||
          c >= BOARD_SIZE ||
          board[cellIndex(r, c)] !== 0,
      );
      if (closed) {
        count++;
      }
    }
  }
  return count;
}

/** Edges between a filled and an empty cell: a ragged board leaves awkward gaps. */
function roughness(board: Board): number {
  let edges = 0;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const filled = board[cellIndex(row, col)] !== 0;
      if (col + 1 < BOARD_SIZE && filled !== (board[cellIndex(row, col + 1)] !== 0)) {
        edges++;
      }
      if (row + 1 < BOARD_SIZE && filled !== (board[cellIndex(row + 1, col)] !== 0)) {
        edges++;
      }
    }
  }
  return edges;
}

/** Big shapes that should keep fitting somewhere, with how much it matters if they do not. */
const ROOM_CHECKS: readonly [Piece, number][] = [
  [getPiece('square3-0'), 40],
  [getPiece('line5-0'), 20],
  [getPiece('line5-1'), 20],
  [getPiece('square2-0'), 15],
];

function roomLeft(board: Board): number {
  let rating = 0;
  for (const [piece, weight] of ROOM_CHECKS) {
    let fits = false;
    for (let row = 0; row < BOARD_SIZE && !fits; row++) {
      for (let col = 0; col < BOARD_SIZE && !fits; col++) {
        fits = canPlace(board, piece, row, col);
      }
    }
    rating += fits ? weight : 0;
  }
  return rating;
}

function rateMove(
  board: Board,
  tiles: TileGrid,
  trayPiece: TrayPiece,
  row: number,
  col: number,
  goals: ReadonlySet<GoalType>,
): number {
  const piece = getPiece(trayPiece.pieceId);
  const placed = place(board, piece, row, col, trayPiece.colorIndex);
  const placedTiles = [...tiles];
  if (trayPiece.tile) {
    const [dRow, dCol] = piece.cells[trayPiece.tile.cell] ?? [0, 0];
    placedTiles[cellIndex(row + dRow, col + dCol)] = { kind: trayPiece.tile.kind };
  }
  const lines = findFullLines(placed);
  const lineTotal = lineCount(lines);
  const clear = lineTotal > 0 ? clearWithTiles(placed, placedTiles, lines) : null;
  const after = clear?.board ?? placed;
  let rating = lineTotal * (goals.has('lines') ? 160 : 100);
  if (clear) {
    const stoneHits = clear.hits.filter((hit) => hit.tile === 'stone').length;
    rating += clear.collected.flowers * (goals.has('flowers') ? 220 : 20);
    rating += stoneHits * (goals.has('stones') ? 160 : 20);
    rating += clear.collected.ice * (goals.has('ice') ? 160 : 20);
    rating += clear.collected.weeds * (goals.has('weeds') ? 220 : 30);
    rating += goals.has('score') ? lineTotal * lineTotal * 40 : 0;
  }
  rating -= holes(after) * 20;
  rating -= roughness(after) * 2;
  rating -= after.filter((value) => value !== 0).length;
  rating += roomLeft(after);
  return rating + row * 0.1;
}

export function chooseMove(state: LevelState): BotMove | null {
  const { board, tiles, tray } = state.game;
  const goals = new Set(state.level.goals.map((goal) => goal.type));
  let best: BotMove | null = null;
  let bestRating = -Infinity;
  tray.forEach((trayPiece, slot) => {
    if (!trayPiece) {
      return;
    }
    const piece = getPiece(trayPiece.pieceId);
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (!canPlace(board, piece, row, col)) {
          continue;
        }
        const rating = rateMove(board, tiles, trayPiece, row, col, goals);
        if (rating > bestRating) {
          bestRating = rating;
          best = { slot, row, col };
        }
      }
    }
  });
  return best;
}

/** Plays a whole level greedily and returns how it ended. */
export function playWithBot(start: LevelState): LevelState {
  let state = start;
  while (state.result === 'playing') {
    const move = chooseMove(state);
    if (!move) {
      return { ...state, result: 'lost' };
    }
    state = playLevelMove(state, move.slot, move.row, move.col);
  }
  return state;
}
