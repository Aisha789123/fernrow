import {
  type Board,
  canPlace,
  cellIndex,
  cellsInLines,
  clearLines,
  createBoard,
  findFullLines,
  fitsAnywhere,
  lineCount,
  type Lines,
  place,
} from './board';
import { dealPieces } from './dealer';
import { COLOR_COUNT, getPiece, type Piece } from './pieces';
import { createRng, randomInt, type Rng } from './rng';
import {
  endBonusSeeds,
  linePoints,
  nextCombo,
  PERFECT_CLEAR_BONUS,
  placementPoints,
  SEEDS_PER_BLOOM,
  SEEDS_PER_LINE,
} from './scoring';

export const TRAY_SIZE = 3;
export const BUD_CHANCE = 0.2;
export const MAX_BUDS = 2;

export interface TrayPiece {
  readonly pieceId: string;
  readonly colorIndex: number;
}

/**
 * `stuck` means no piece fits but the player can still replant once.
 */
export type GameStatus = 'playing' | 'stuck' | 'over';

/** What happened during the last move, so the screen can animate it. */
export interface MoveSummary {
  readonly placedCells: readonly number[];
  readonly lines: Lines;
  readonly clearedCells: readonly number[];
  readonly bloomedBuds: readonly number[];
  readonly points: number;
  /** The part of `points` that came from cleared lines, shown floating over the board. */
  readonly linePoints: number;
  readonly perfectClear: boolean;
  readonly seedsGained: number;
  readonly combo: number;
  /** A fresh set of three pieces was dealt after this move. */
  readonly newTray: boolean;
}

export interface GameState {
  readonly board: Board;
  /** Always TRAY_SIZE slots; `null` is a slot whose piece has been placed. */
  readonly tray: readonly (TrayPiece | null)[];
  readonly score: number;
  readonly combo: number;
  readonly movesWithoutClear: number;
  /** Seeds earned during play; the end bonus is added by `seedsEarned`. */
  readonly seeds: number;
  /** Board cell indexes that hold a bud. */
  readonly buds: readonly number[];
  readonly linesCleared: number;
  readonly replantUsed: boolean;
  readonly piecesPlaced: number;
  /** The game ends after this many pieces; `null` means no limit. */
  readonly pieceLimit: number | null;
  /** Lean the dealt pieces toward ones that fit; off for the daily puzzle, which must be equal. */
  readonly smartDealing: boolean;
  readonly rngState: number;
  readonly status: GameStatus;
  readonly lastMove: MoveSummary | null;
}

export interface GameOptions {
  readonly seed: number;
  readonly pieceLimit?: number | null;
  readonly smartDealing?: boolean;
}

function deal(rng: Rng, board: Board, count: number, smart: boolean): TrayPiece[] {
  return dealPieces(rng, board, count, smart).map((piece) => ({
    pieceId: piece.id,
    colorIndex: randomInt(rng, COLOR_COUNT),
  }));
}

/** Rolled once every time a new tray is dealt. */
function maybeAddBud(rng: Rng, board: Board, buds: readonly number[]): number[] {
  const roll = rng.next();
  if (buds.length >= MAX_BUDS || roll >= BUD_CHANCE) {
    return [...buds];
  }
  const freeCells = board.flatMap((value, i) => (value === 0 && !buds.includes(i) ? [i] : []));
  const cell = freeCells[randomInt(rng, freeCells.length)];
  return cell === undefined ? [...buds] : [...buds, cell];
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

export function createGame({
  seed,
  pieceLimit = null,
  smartDealing = true,
}: GameOptions): GameState {
  const rng = createRng(seed);
  const board = createBoard();
  const tray = deal(rng, board, TRAY_SIZE, smartDealing);
  const buds = maybeAddBud(rng, board, []);
  return withStatus({
    board,
    tray,
    score: 0,
    combo: 0,
    movesWithoutClear: 0,
    seeds: 0,
    buds,
    linesCleared: 0,
    replantUsed: false,
    piecesPlaced: 0,
    pieceLimit,
    smartDealing,
    rngState: rng.state,
    status: 'playing',
    lastMove: null,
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
  const lines = findFullLines(placed);
  const clearedCells = cellsInLines(lines);
  const lineTotal = lineCount(lines);
  const board = clearLines(placed, lines);

  const combo = nextCombo(state, lineTotal);
  const perfectClear = lineTotal > 0 && board.every((value) => value === 0);
  const clearPoints =
    linePoints(clearedCells.length, lineTotal, combo.combo) +
    (perfectClear ? PERFECT_CLEAR_BONUS : 0);
  const points = placementPoints(piece.cells.length) + clearPoints;
  const bloomedBuds = state.buds.filter((cell) => clearedCells.includes(cell));
  let buds = state.buds.filter((cell) => !clearedCells.includes(cell));
  const seedsGained = lineTotal * SEEDS_PER_LINE + bloomedBuds.length * SEEDS_PER_BLOOM;

  const rng = createRng(state.rngState);
  let tray = state.tray.map((current, i) => (i === slot ? null : current));
  const newTray = tray.every((current) => current === null);
  if (newTray) {
    tray = deal(rng, board, TRAY_SIZE, state.smartDealing);
    buds = maybeAddBud(rng, board, buds);
  }

  return withStatus({
    ...state,
    board,
    tray,
    score: state.score + points,
    combo: combo.combo,
    movesWithoutClear: combo.movesWithoutClear,
    seeds: state.seeds + seedsGained,
    buds,
    linesCleared: state.linesCleared + lineTotal,
    piecesPlaced: state.piecesPlaced + 1,
    rngState: rng.state,
    lastMove: {
      placedCells: piece.cells.map(([dRow, dCol]) => cellIndex(row + dRow, col + dCol)),
      lines,
      clearedCells,
      bloomedBuds,
      points,
      linePoints: clearPoints,
      perfectClear,
      seedsGained,
      combo: combo.combo,
      newTray,
    },
  });
}

/** Swaps one tray piece for a new random one; allowed once per game. */
export function replant(state: GameState, slot: number): GameState {
  if (state.replantUsed || state.status === 'over' || !state.tray[slot]) {
    return state;
  }
  const rng = createRng(state.rngState);
  const [fresh] = deal(rng, state.board, 1, state.smartDealing);
  const tray = state.tray.map((current, i) => (i === slot ? (fresh ?? current) : current));
  return withStatus({ ...state, tray, replantUsed: true, rngState: rng.state, lastMove: null });
}

/** Ends a game the player no longer wants to continue, for example when stuck. */
export function endGame(state: GameState): GameState {
  return { ...state, status: 'over' };
}

/** All seeds this game gives, including the end bonus once the game is over. */
export function seedsEarned(state: GameState): number {
  return state.seeds + (state.status === 'over' ? endBonusSeeds(state.score) : 0);
}
