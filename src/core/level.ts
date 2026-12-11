import { BOARD_SIZE, type Board, cellIndex, createBoard } from './board';
import {
  createGame,
  endGame,
  type GameState,
  NO_TILE_CHANCES,
  placeFromTray,
  type TileChances,
  withStatus,
} from './game';
import { COLOR_COUNT } from './pieces';
import { countTiles, createTiles, setTile, type Tile, type TileGrid, type TileKind } from './tiles';

export type GardenId = 'spring' | 'sunflower' | 'moonlit';

/** Goals with a target count, and goals that ask to clear every tile of a kind. */
export type Goal =
  | { readonly type: 'flowers' | 'lines' | 'score'; readonly target: number }
  | { readonly type: 'stones' | 'ice' | 'weeds' };

export type GoalType = Goal['type'];

/**
 * Eight rows of eight characters:
 * `.` empty, `1`–`6` a block of that color, `S` stone, `C` cracked stone, `W` weed,
 * `I` iced block, `F` block with a flower, `B` block with a bee, `G` block with a golden seed.
 */
export type Layout = readonly string[];

export interface LevelDefinition {
  readonly id: number;
  readonly garden: GardenId;
  readonly moves: number;
  readonly goals: readonly Goal[];
  readonly layout: Layout;
  readonly tileChances?: TileChances;
  /** Every tenth level: harder, with a bigger reward. */
  readonly bigBloom?: boolean;
  /** A tile this level shows for the first time, with a short explanation card. */
  readonly introduces?: TileKind;
}

export type LevelResult = 'playing' | 'won' | 'lost';

export interface LevelState {
  readonly level: LevelDefinition;
  readonly game: GameState;
  readonly movesLeft: number;
  readonly extraMovesUsed: boolean;
  readonly result: LevelResult;
}

export interface GoalProgress {
  readonly goal: Goal;
  /** How much is still needed: flowers, lines or points to go, or tiles left on the board. */
  readonly remaining: number;
  readonly done: boolean;
}

export const EXTRA_MOVES = 5;

/** A stable color for blocks drawn as letters, so layouts look varied but never change. */
function layoutColor(row: number, col: number): number {
  return ((row * 3 + col * 5) % COLOR_COUNT) + 1;
}

const LAYOUT_TILES: Record<string, Tile> = {
  S: { kind: 'stone', cracked: false },
  C: { kind: 'stone', cracked: true },
  W: { kind: 'weed' },
  I: { kind: 'ice' },
  F: { kind: 'flower' },
  B: { kind: 'bee' },
  G: { kind: 'goldenSeed' },
};

export function parseLayout(layout: Layout): { board: Board; tiles: TileGrid } {
  if (layout.length !== BOARD_SIZE || layout.some((row) => row.length !== BOARD_SIZE)) {
    throw new Error('A layout needs 8 rows of 8 characters');
  }
  let board: Board = createBoard();
  let tiles: TileGrid = createTiles();
  layout.forEach((line, row) => {
    [...line].forEach((char, col) => {
      const index = cellIndex(row, col);
      const tile = LAYOUT_TILES[char];
      if (tile) {
        ({ board, tiles } = setTile(board, tiles, index, tile, layoutColor(row, col)));
      } else if (/^[1-6]$/.test(char)) {
        const next = [...board];
        next[index] = Number(char);
        board = next;
      } else if (char !== '.') {
        throw new Error(`Unknown layout character: ${char}`);
      }
    });
  });
  return { board, tiles };
}

export function goalProgress(game: GameState, goal: Goal): GoalProgress {
  let remaining: number;
  switch (goal.type) {
    case 'flowers':
      remaining = goal.target - game.collected.flowers;
      break;
    case 'lines':
      remaining = goal.target - game.linesCleared;
      break;
    case 'score':
      remaining = goal.target - game.score;
      break;
    case 'stones':
      remaining = countTiles(game.tiles, 'stone');
      break;
    case 'ice':
      remaining = countTiles(game.tiles, 'ice');
      break;
    case 'weeds':
      remaining = countTiles(game.tiles, 'weed');
      break;
  }
  const clamped = Math.max(0, remaining);
  return { goal, remaining: clamped, done: clamped === 0 };
}

export function allGoalsDone(state: { game: GameState; level: LevelDefinition }): boolean {
  return state.level.goals.every((goal) => goalProgress(state.game, goal).done);
}

function evaluate(state: LevelState): LevelState {
  if (allGoalsDone(state)) {
    return { ...state, result: 'won' };
  }
  if (state.movesLeft <= 0 || state.game.status === 'over') {
    return { ...state, result: 'lost' };
  }
  return { ...state, result: 'playing' };
}

/** `seed` varies per attempt, so trying again deals different pieces. */
export function startLevel(level: LevelDefinition, seed: number): LevelState {
  const game = createGame({
    seed,
    tileChances: level.tileChances ?? NO_TILE_CHANCES,
    start: parseLayout(level.layout),
  });
  return evaluate({
    level,
    game,
    movesLeft: level.moves,
    extraMovesUsed: false,
    result: 'playing',
  });
}

/** Every placed piece is one move. Returns the same state when the move is not allowed. */
export function playLevelMove(state: LevelState, slot: number, row: number, col: number) {
  if (state.result !== 'playing') {
    return state;
  }
  const game = placeFromTray(state.game, slot, row, col);
  if (game === state.game) {
    return state;
  }
  return evaluate({ ...state, game, movesLeft: state.movesLeft - 1 });
}

/** Swaps in a game changed outside a normal move, such as by a power-up, and checks again. */
export function updateLevelGame(state: LevelState, game: GameState): LevelState {
  return evaluate({ ...state, game });
}

/** After losing, the player may once trade a power-up for five more moves. */
export function addExtraMoves(state: LevelState): LevelState {
  if (state.result !== 'lost' || state.extraMovesUsed) {
    return state;
  }
  const game =
    state.game.status === 'over' ? withStatus({ ...state.game, status: 'playing' }) : state.game;
  return evaluate({
    ...state,
    game,
    movesLeft: Math.max(0, state.movesLeft) + EXTRA_MOVES,
    extraMovesUsed: true,
  });
}

/** Gives up a stuck level. */
export function loseLevel(state: LevelState): LevelState {
  return evaluate({ ...state, game: endGame(state.game) });
}

/** 1 star for winning, 2 with a quarter of the moves left, 3 with half of them left. */
export function starsFor(state: LevelState): number {
  if (state.result !== 'won') {
    return 0;
  }
  const share = state.movesLeft / state.level.moves;
  return share >= 0.5 ? 3 : share >= 0.25 ? 2 : 1;
}
