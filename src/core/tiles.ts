import { BOARD_SIZE, type Board, cellIndex, cellsInLines, type Lines } from './board';
import { randomInt, type Rng } from './rng';

/** Board value for a cell taken by a stone or weed: full, but without a block color. */
export const BLOCKED = 7;
export const WEED_GROWTH_MOVES = 4;
export const GOLDEN_SEED_VALUE = 5;

export type PieceTileKind = 'flower' | 'goldenSeed' | 'bee';

export type Tile =
  | { readonly kind: 'flower' }
  | { readonly kind: 'goldenSeed' }
  | { readonly kind: 'bee' }
  | { readonly kind: 'ice' }
  | { readonly kind: 'stone'; readonly cracked: boolean }
  | { readonly kind: 'weed' };

export type TileKind = Tile['kind'];

export const TILE_KINDS: readonly TileKind[] = [
  'flower',
  'stone',
  'ice',
  'weed',
  'bee',
  'goldenSeed',
];

/** One tile per board cell, in the same order as the board. */
export type TileGrid = readonly (Tile | null)[];

export interface Collected {
  readonly flowers: number;
  readonly stones: number;
  readonly ice: number;
  readonly weeds: number;
  readonly goldenSeeds: number;
  readonly bees: number;
}

export type HitOutcome = 'removed' | 'cracked' | 'melted';

export interface TileHit {
  readonly index: number;
  readonly tile: TileKind | null;
  readonly outcome: HitOutcome;
  /** The board value before the hit, so a removed block can still be drawn while it vanishes. */
  readonly value: number;
}

export interface ClearResult {
  readonly board: Board;
  readonly tiles: TileGrid;
  readonly hits: readonly TileHit[];
  /** Cells that were emptied. */
  readonly removed: readonly number[];
  readonly collected: Collected;
}

export const NO_COLLECTED: Collected = {
  flowers: 0,
  stones: 0,
  ice: 0,
  weeds: 0,
  goldenSeeds: 0,
  bees: 0,
};

export function createTiles(): TileGrid {
  return new Array<Tile | null>(BOARD_SIZE * BOARD_SIZE).fill(null);
}

export function addCollected(a: Collected, b: Collected): Collected {
  return {
    flowers: a.flowers + b.flowers,
    stones: a.stones + b.stones,
    ice: a.ice + b.ice,
    weeds: a.weeds + b.weeds,
    goldenSeeds: a.goldenSeeds + b.goldenSeeds,
    bees: a.bees + b.bees,
  };
}

export function countTiles(tiles: TileGrid, kind: TileKind): number {
  return tiles.filter((tile) => tile?.kind === kind).length;
}

export function neighbours(index: number, diagonal: boolean): number[] {
  const row = Math.floor(index / BOARD_SIZE);
  const col = index % BOARD_SIZE;
  const result: number[] = [];
  for (let dRow = -1; dRow <= 1; dRow++) {
    for (let dCol = -1; dCol <= 1; dCol++) {
      const isSelf = dRow === 0 && dCol === 0;
      const isDiagonal = dRow !== 0 && dCol !== 0;
      const r = row + dRow;
      const c = col + dCol;
      if (
        !isSelf &&
        (diagonal || !isDiagonal) &&
        r >= 0 &&
        r < BOARD_SIZE &&
        c >= 0 &&
        c < BOARD_SIZE
      ) {
        result.push(cellIndex(r, c));
      }
    }
  }
  return result;
}

/** The cells a clear touches: the full lines, plus the 8 cells around every bee that is hit. */
export function hitCells(board: Board, tiles: TileGrid, lines: Lines): number[] {
  const hit = new Set(cellsInLines(lines));
  const queue = [...hit];
  while (queue.length > 0) {
    const index = queue.pop() as number;
    if (tiles[index]?.kind !== 'bee') {
      continue;
    }
    for (const near of neighbours(index, true)) {
      if (!hit.has(near) && board[near] !== 0) {
        hit.add(near);
        queue.push(near);
      }
    }
  }
  return [...hit].sort((a, b) => a - b);
}

/** Clears the given cells, cell by cell, following what each tile does when it is hit. */
export function hitTiles(board: Board, tiles: TileGrid, cells: readonly number[]): ClearResult {
  const nextBoard = [...board];
  const nextTiles = [...tiles];
  const hits: TileHit[] = [];
  const removed: number[] = [];
  const collected = { ...NO_COLLECTED };

  for (const index of cells) {
    const value = board[index] ?? 0;
    if (value === 0) {
      continue;
    }
    const tile = tiles[index] ?? null;
    if (tile?.kind === 'stone' && !tile.cracked) {
      nextTiles[index] = { kind: 'stone', cracked: true };
      hits.push({ index, tile: 'stone', outcome: 'cracked', value });
      continue;
    }
    if (tile?.kind === 'ice') {
      nextTiles[index] = null;
      collected.ice += 1;
      hits.push({ index, tile: 'ice', outcome: 'melted', value });
      continue;
    }
    nextBoard[index] = 0;
    nextTiles[index] = null;
    removed.push(index);
    hits.push({ index, tile: tile?.kind ?? null, outcome: 'removed', value });
    switch (tile?.kind) {
      case 'stone':
        collected.stones += 1;
        break;
      case 'weed':
        collected.weeds += 1;
        break;
      case 'flower':
        collected.flowers += 1;
        break;
      case 'goldenSeed':
        collected.goldenSeeds += 1;
        break;
      case 'bee':
        collected.bees += 1;
        break;
    }
  }
  return { board: nextBoard, tiles: nextTiles, hits, removed, collected };
}

export function clearWithTiles(board: Board, tiles: TileGrid, lines: Lines): ClearResult {
  return hitTiles(board, tiles, hitCells(board, tiles, lines));
}

export interface WeedGrowth {
  readonly board: Board;
  readonly tiles: TileGrid;
  readonly grown: number | null;
}

/**
 * One weed spreads to a free cell next to it. Cells in `avoid` (such as buds) stay free.
 * Returns the cell it grew into, or `null` when no weed has room.
 */
export function growWeed(
  rng: Rng,
  board: Board,
  tiles: TileGrid,
  avoid: readonly number[],
): WeedGrowth {
  const options: number[] = [];
  tiles.forEach((tile, index) => {
    if (tile?.kind !== 'weed') {
      return;
    }
    for (const near of neighbours(index, false)) {
      if (board[near] === 0 && !avoid.includes(near) && !options.includes(near)) {
        options.push(near);
      }
    }
  });
  const target = options[randomInt(rng, options.length)];
  if (target === undefined) {
    return { board, tiles, grown: null };
  }
  const nextBoard = [...board];
  const nextTiles = [...tiles];
  nextBoard[target] = BLOCKED;
  nextTiles[target] = { kind: 'weed' };
  return { board: nextBoard, tiles: nextTiles, grown: target };
}

/** Puts a stone, weed or iced block on a board cell, for level start boards and tests. */
export function setTile(
  board: Board,
  tiles: TileGrid,
  index: number,
  tile: Tile,
  colorValue = 1,
): { board: Board; tiles: TileGrid } {
  const nextBoard = [...board];
  const nextTiles = [...tiles];
  nextBoard[index] = tile.kind === 'stone' || tile.kind === 'weed' ? BLOCKED : colorValue;
  nextTiles[index] = tile;
  return { board: nextBoard, tiles: nextTiles };
}
