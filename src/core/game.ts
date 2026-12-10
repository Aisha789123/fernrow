import {
  type Board,
  canPlace,
  clearLines,
  createBoard,
  findFullLines,
  fitsAnywhere,
  place,
} from './board';
import { COLOR_COUNT, getPiece, type Piece, PIECES } from './pieces';
import { createRng, pickWeighted, randomInt, type Rng } from './rng';

export const TRAY_SIZE = 3;

export interface TrayPiece {
  readonly pieceId: string;
  readonly colorIndex: number;
}

/**
 * `stuck` means no piece fits but the player can still replant once.
 */
export type GameStatus = 'playing' | 'stuck' | 'over';

export interface GameState {
  readonly board: Board;
  /** Always TRAY_SIZE slots; `null` is a slot whose piece has been placed. */
  readonly tray: readonly (TrayPiece | null)[];
  readonly score: number;
  readonly replantUsed: boolean;
  readonly piecesPlaced: number;
  /** The game ends after this many pieces; `null` means no limit. */
  readonly pieceLimit: number | null;
  readonly rngState: number;
  readonly status: GameStatus;
}

export interface GameOptions {
  readonly seed: number;
  readonly pieceLimit?: number | null;
}

function dealPiece(rng: Rng): TrayPiece {
  return {
    pieceId: pickWeighted(rng, PIECES).id,
    colorIndex: randomInt(rng, COLOR_COUNT),
  };
}

function dealTray(rng: Rng): TrayPiece[] {
  return Array.from({ length: TRAY_SIZE }, () => dealPiece(rng));
}

export function trayPieces(state: GameState): Piece[] {
  return state.tray.flatMap((slot) => (slot ? [getPiece(slot.pieceId)] : []));
}

export function anyPieceFits(state: GameState): boolean {
  return trayPieces(state).some((piece) => fitsAnywhere(state.board, piece));
}

function withStatus(state: GameState): GameState {
  if (state.pieceLimit !== null && state.piecesPlaced >= state.pieceLimit) {
    return { ...state, status: 'over' };
  }
  if (anyPieceFits(state)) {
    return { ...state, status: 'playing' };
  }
  return { ...state, status: state.replantUsed ? 'over' : 'stuck' };
}

export function createGame({ seed, pieceLimit = null }: GameOptions): GameState {
  const rng = createRng(seed);
  const tray = dealTray(rng);
  return withStatus({
    board: createBoard(),
    tray,
    score: 0,
    replantUsed: false,
    piecesPlaced: 0,
    pieceLimit,
    rngState: rng.state,
    status: 'playing',
  });
}

export function canPlaceFromTray(
  state: GameState,
  slot: number,
  row: number,
  col: number,
): boolean {
  const trayPiece = state.tray[slot];
  if (state.status !== 'playing' || !trayPiece) {
    return false;
  }
  return canPlace(state.board, getPiece(trayPiece.pieceId), row, col);
}

/** Returns the same state when the move is not allowed. */
export function placeFromTray(state: GameState, slot: number, row: number, col: number): GameState {
  const trayPiece = state.tray[slot];
  if (!trayPiece || !canPlaceFromTray(state, slot, row, col)) {
    return state;
  }
  const piece = getPiece(trayPiece.pieceId);
  const placed = place(state.board, piece, row, col, trayPiece.colorIndex);
  const board = clearLines(placed, findFullLines(placed));

  const rng = createRng(state.rngState);
  let tray = state.tray.map((current, i) => (i === slot ? null : current));
  if (tray.every((current) => current === null)) {
    tray = dealTray(rng);
  }

  return withStatus({
    ...state,
    board,
    tray,
    piecesPlaced: state.piecesPlaced + 1,
    rngState: rng.state,
  });
}

/** Swaps one tray piece for a new random one; allowed once per game. */
export function replant(state: GameState, slot: number): GameState {
  if (state.replantUsed || state.status === 'over' || !state.tray[slot]) {
    return state;
  }
  const rng = createRng(state.rngState);
  const tray = state.tray.map((current, i) => (i === slot ? dealPiece(rng) : current));
  return withStatus({ ...state, tray, replantUsed: true, rngState: rng.state });
}

/** Ends a game the player no longer wants to continue, for example when stuck. */
export function endGame(state: GameState): GameState {
  return { ...state, status: 'over' };
}
