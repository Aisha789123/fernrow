import {
  BOARD_SIZE,
  type Board,
  canPlace,
  cellIndex,
  cellsInLines,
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
  scoreMilestones,
  SEEDS_PER_MILESTONE,
  SEEDS_PER_BLOOM,
  SEEDS_PER_LINE,
} from './scoring';
import {
  addCollected,
  type ClearResult,
  clearWithTiles,
  type Collected,
  createTiles,
  GOLDEN_SEED_VALUE,
  growWeed,
  NO_COLLECTED,
  type PieceTileKind,
  type TileGrid,
  type TileHit,
  WEED_GROWTH_MOVES,
} from './tiles';

export const TRAY_SIZE = 3;
export const BUD_CHANCE = 0.2;
export const MAX_BUDS = 2;
/** Extra points for every cell a bee clears outside the full lines. */
export const BEE_CELL_POINTS = 10;

export interface PieceTile {
  /** Which of the piece's cells carries the tile. */
  readonly cell: number;
  readonly kind: PieceTileKind;
}

export interface TrayPiece {
  readonly pieceId: string;
  readonly colorIndex: number;
  readonly tile?: PieceTile;
}

/** Chance per dealt piece that it carries each kind of special tile. */
export type TileChances = Readonly<Record<PieceTileKind, number>>;

export const NO_TILE_CHANCES: TileChances = { flower: 0, goldenSeed: 0, bee: 0 };

/** `stuck` means no piece fits; a power-up may still rescue the game. */
export type GameStatus = 'playing' | 'stuck' | 'over';

/** What happened during the last move, so the screen can animate it. */
export interface MoveSummary {
  readonly placedCells: readonly number[];
  readonly lines: Lines;
  /** Cells that were emptied, including those a bee cleared. */
  readonly clearedCells: readonly number[];
  readonly hits: readonly TileHit[];
  readonly bloomedBuds: readonly number[];
  readonly collected: Collected;
  readonly grownWeed: number | null;
  readonly points: number;
  /** The part of `points` that came from clearing, shown floating over the board. */
  readonly linePoints: number;
  readonly perfectClear: boolean;
  readonly seedsGained: number;
  readonly combo: number;
  /** A fresh set of three pieces was dealt after this move. */
  readonly newTray: boolean;
  /** Score milestones passed by this move, each worth a few seeds. */
  readonly milestones: number;
  /** In Zen, what was swept off the board because nothing fitted any more. */
  readonly zenSweep: readonly TileHit[];
}

export interface GameState {
  readonly board: Board;
  readonly tiles: TileGrid;
  /** Always TRAY_SIZE slots; `null` is a slot whose piece has been placed. */
  readonly tray: readonly (TrayPiece | null)[];
  readonly score: number;
  readonly combo: number;
  readonly movesWithoutClear: number;
  /** Moves since the last clear, for weed growth; it resets when a weed grows. */
  readonly weedTimer: number;
  /** Seeds earned during play; the end bonus is added by `seedsEarned`. */
  readonly seeds: number;
  /** Board cell indexes that hold a bud. */
  readonly buds: readonly number[];
  readonly linesCleared: number;
  readonly collected: Collected;
  readonly piecesPlaced: number;
  /** The game ends after this many pieces; `null` means no limit. */
  readonly pieceLimit: number | null;
  /** Lean the dealt pieces toward ones that fit; off for the daily puzzle, which must be equal. */
  readonly smartDealing: boolean;
  readonly tileChances: TileChances;
  /** Every this many points gives a few seeds; `null` turns it off. */
  readonly milestoneStep: number | null;
  /** Zen: no game over; a stuck board is swept clear instead. */
  readonly zen: boolean;
  readonly rngState: number;
  readonly status: GameStatus;
  readonly lastMove: MoveSummary | null;
}

export interface GameOptions {
  readonly seed: number;
  readonly pieceLimit?: number | null;
  readonly smartDealing?: boolean;
  readonly tileChances?: TileChances;
  readonly milestoneStep?: number | null;
  readonly zen?: boolean;
  /** A board to start from, such as a level layout with stones and ice. */
  readonly start?: { readonly board: Board; readonly tiles: TileGrid };
}

function rollTile(rng: Rng, piece: Piece, chances: TileChances): PieceTile | undefined {
  const total = chances.flower + chances.goldenSeed + chances.bee;
  if (total <= 0) {
    return undefined;
  }
  const roll = rng.next();
  const kind: PieceTileKind | null =
    roll < chances.flower
      ? 'flower'
      : roll < chances.flower + chances.goldenSeed
        ? 'goldenSeed'
        : roll < total
          ? 'bee'
          : null;
  return kind ? { cell: randomInt(rng, piece.cells.length), kind } : undefined;
}

function deal(
  rng: Rng,
  board: Board,
  count: number,
  smart: boolean,
  chances: TileChances,
): TrayPiece[] {
  return dealPieces(rng, board, count, smart).map((piece) => {
    const colorIndex = randomInt(rng, COLOR_COUNT);
    const tile = rollTile(rng, piece, chances);
    return tile ? { pieceId: piece.id, colorIndex, tile } : { pieceId: piece.id, colorIndex };
  });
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

/** Works out whether the game can go on, after any change to the board or tray. */
export function withStatus(state: GameState): GameState {
  if (state.pieceLimit !== null && state.piecesPlaced >= state.pieceLimit) {
    return { ...state, status: 'over' };
  }
  if (anyPieceFits(state)) {
    return { ...state, status: 'playing' };
  }
  return { ...state, status: 'stuck' };
}

export function createGame({
  seed,
  pieceLimit = null,
  smartDealing = true,
  tileChances = NO_TILE_CHANCES,
  milestoneStep = null,
  zen = false,
  start,
}: GameOptions): GameState {
  const rng = createRng(seed);
  const board = start ? [...start.board] : createBoard();
  const tiles = start ? [...start.tiles] : createTiles();
  const tray = deal(rng, board, TRAY_SIZE, smartDealing, tileChances);
  const buds = maybeAddBud(rng, board, []);
  return withStatus({
    board,
    tiles,
    tray,
    score: 0,
    combo: 0,
    movesWithoutClear: 0,
    weedTimer: 0,
    seeds: 0,
    buds,
    linesCleared: 0,
    collected: NO_COLLECTED,
    piecesPlaced: 0,
    pieceLimit,
    smartDealing,
    tileChances,
    milestoneStep,
    zen,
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

function noClear(board: Board, tiles: TileGrid): ClearResult {
  return { board, tiles, hits: [], removed: [], collected: NO_COLLECTED };
}

/** Returns the same state when the move is not allowed. */
export function placeFromTray(state: GameState, slot: number, row: number, col: number): GameState {
  const trayPiece = state.tray[slot];
  if (!trayPiece || !canPlaceFromTray(state, slot, row, col)) {
    return state;
  }
  const piece = getPiece(trayPiece.pieceId);
  const placedCells = piece.cells.map(([dRow, dCol]) => cellIndex(row + dRow, col + dCol));
  const placed = place(state.board, piece, row, col, trayPiece.colorIndex);
  const placedTiles = [...state.tiles];
  if (trayPiece.tile) {
    const target = placedCells[trayPiece.tile.cell];
    if (target !== undefined) {
      placedTiles[target] = { kind: trayPiece.tile.kind };
    }
  }

  const lines = findFullLines(placed);
  const lineTotal = lineCount(lines);
  const clear =
    lineTotal > 0 ? clearWithTiles(placed, placedTiles, lines) : noClear(placed, placedTiles);
  const lineCells = cellsInLines(lines);
  const beeCells = clear.removed.filter((index) => !lineCells.includes(index)).length;

  const combo = nextCombo(state, lineTotal);
  const perfectClear = lineTotal > 0 && clear.board.every((value) => value === 0);
  const clearPoints =
    linePoints(lineCells.length, lineTotal, combo.combo) +
    beeCells * BEE_CELL_POINTS +
    (perfectClear ? PERFECT_CLEAR_BONUS : 0);
  const points = placementPoints(piece.cells.length) + clearPoints;

  const bloomedBuds = state.buds.filter((cell) => clear.removed.includes(cell));
  let buds = state.buds.filter((cell) => !clear.removed.includes(cell));
  const milestones = scoreMilestones(state.score, state.score + points, state.milestoneStep);
  const seedsGained =
    milestones * SEEDS_PER_MILESTONE +
    lineTotal * SEEDS_PER_LINE +
    bloomedBuds.length * SEEDS_PER_BLOOM +
    clear.collected.goldenSeeds * GOLDEN_SEED_VALUE;

  const rng = createRng(state.rngState);
  let board = clear.board;
  let tiles = clear.tiles;
  let weedTimer = lineTotal > 0 ? 0 : state.weedTimer + 1;
  let grownWeed: number | null = null;
  if (weedTimer >= WEED_GROWTH_MOVES) {
    const growth = growWeed(rng, board, tiles, buds);
    board = growth.board;
    tiles = growth.tiles;
    grownWeed = growth.grown;
    weedTimer = 0;
  }

  let tray = state.tray.map((current, i) => (i === slot ? null : current));
  const newTray = tray.every((current) => current === null);
  if (newTray) {
    tray = deal(rng, board, TRAY_SIZE, state.smartDealing, state.tileChances);
    buds = maybeAddBud(rng, board, buds);
  }

  return sweepIfStuck({
    ...state,
    board,
    tiles,
    tray,
    score: state.score + points,
    combo: combo.combo,
    movesWithoutClear: combo.movesWithoutClear,
    weedTimer,
    seeds: state.seeds + seedsGained,
    buds,
    linesCleared: state.linesCleared + lineTotal,
    collected: addCollected(state.collected, clear.collected),
    piecesPlaced: state.piecesPlaced + 1,
    rngState: rng.state,
    lastMove: {
      placedCells,
      lines,
      clearedCells: clear.removed,
      hits: clear.hits,
      bloomedBuds,
      collected: clear.collected,
      grownWeed,
      points,
      linePoints: clearPoints,
      perfectClear,
      seedsGained,
      combo: combo.combo,
      newTray,
      milestones,
      zenSweep: [],
    },
  });
}

/** Three new pieces for the tray, dealt the way this game deals. */
export function dealFresh(rng: Rng, state: GameState): TrayPiece[] {
  return deal(rng, state.board, TRAY_SIZE, state.smartDealing, state.tileChances);
}

/**
 * Zen keeps going forever: when nothing fits, the half of the board with the most blocks is
 * swept away, and more if needed, so a piece fits again.
 */
export function sweepIfStuck(next: GameState): GameState {
  const checked = withStatus(next);
  if (!checked.zen || checked.status !== 'stuck') {
    return checked;
  }
  const board = [...checked.board];
  const tiles = [...checked.tiles];
  const swept: TileHit[] = [];
  const lines = [
    ...Array.from({ length: BOARD_SIZE }, (_, row) => ({ row })),
    ...Array.from({ length: BOARD_SIZE }, (_, col) => ({ col })),
  ];
  const cellsOf = (line: { row?: number; col?: number }) =>
    Array.from({ length: BOARD_SIZE }, (_, i) =>
      line.row !== undefined ? cellIndex(line.row, i) : cellIndex(i, line.col ?? 0),
    );
  const filled = (cells: number[]) => cells.filter((index) => board[index] !== 0).length;
  const byFullness = lines.map(cellsOf).sort((a, b) => filled(b) - filled(a));
  for (const cells of byFullness) {
    for (const index of cells) {
      const value = board[index] ?? 0;
      if (value !== 0) {
        swept.push({ index, tile: tiles[index]?.kind ?? null, outcome: 'removed', value });
        board[index] = 0;
        tiles[index] = null;
      }
    }
    const status = withStatus({ ...checked, board, tiles }).status;
    if (swept.length >= (BOARD_SIZE * BOARD_SIZE) / 4 && status === 'playing') {
      break;
    }
  }
  const lastMove = checked.lastMove ? { ...checked.lastMove, zenSweep: swept } : null;
  return withStatus({ ...checked, board, tiles, lastMove });
}

/** Ends a game the player no longer wants to continue, for example when stuck. */
export function endGame(state: GameState): GameState {
  return { ...state, status: 'over' };
}

/** All seeds this game gives, including the end bonus once the game is over. */
export function seedsEarned(state: GameState): number {
  return state.seeds + (state.status === 'over' ? endBonusSeeds(state.score) : 0);
}
