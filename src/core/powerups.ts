import { BOARD_SIZE, cellIndex } from './board';
import { dealFresh, type GameState, withStatus } from './game';
import { createRng } from './rng';
import { SEEDS_PER_BLOOM } from './scoring';
import { addCollected, GOLDEN_SEED_VALUE, NO_COLLECTED, type TileHit } from './tiles';

export type PowerUp = 'shovel' | 'rake' | 'sunbeam' | 'replant';

export const POWER_UPS: readonly PowerUp[] = ['shovel', 'rake', 'sunbeam', 'replant'];

export type Inventory = Readonly<Record<PowerUp, number>>;

export const STARTING_POWER_UPS = 2;

export function createInventory(): Inventory {
  return {
    shovel: STARTING_POWER_UPS,
    rake: STARTING_POWER_UPS,
    sunbeam: STARTING_POWER_UPS,
    replant: STARTING_POWER_UPS,
  };
}

export function hasAnyPowerUp(inventory: Inventory): boolean {
  return POWER_UPS.some((kind) => inventory[kind] > 0);
}

/** Returns `null` when there is none left to use. */
export function usePowerUp(inventory: Inventory, kind: PowerUp): Inventory | null {
  return inventory[kind] > 0 ? { ...inventory, [kind]: inventory[kind] - 1 } : null;
}

export function addPowerUp(inventory: Inventory, kind: PowerUp, count: number): Inventory {
  return { ...inventory, [kind]: inventory[kind] + count };
}

/** The power-up the player has most of, used when one has to be traded in. */
export function mostPlentiful(inventory: Inventory): PowerUp | null {
  let best: PowerUp | null = null;
  for (const kind of POWER_UPS) {
    if (inventory[kind] > 0 && (best === null || inventory[kind] > inventory[best])) {
      best = kind;
    }
  }
  return best;
}

/**
 * Takes cells out of the board completely, whatever is on them: a tool digs a stone out at once
 * instead of cracking it. What it removes still counts toward level goals.
 */
function removeCells(state: GameState, cells: readonly number[]): GameState {
  const board = [...state.board];
  const tiles = [...state.tiles];
  const hits: TileHit[] = [];
  const collected = { ...NO_COLLECTED };
  let seeds = 0;
  for (const index of cells) {
    const value = board[index] ?? 0;
    if (value === 0) {
      continue;
    }
    const tile = tiles[index] ?? null;
    switch (tile?.kind) {
      case 'stone':
        collected.stones += 1;
        break;
      case 'ice':
        collected.ice += 1;
        break;
      case 'weed':
        collected.weeds += 1;
        break;
      case 'flower':
        collected.flowers += 1;
        break;
      case 'bee':
        collected.bees += 1;
        break;
      case 'goldenSeed':
        collected.goldenSeeds += 1;
        seeds += GOLDEN_SEED_VALUE;
        break;
    }
    board[index] = 0;
    tiles[index] = null;
    hits.push({ index, tile: tile?.kind ?? null, outcome: 'removed', value });
  }
  if (hits.length === 0) {
    return state;
  }
  const removed = hits.map((hit) => hit.index);
  const bloomedBuds = state.buds.filter((bud) => removed.includes(bud));
  seeds += bloomedBuds.length * SEEDS_PER_BLOOM;
  return withStatus({
    ...state,
    board,
    tiles,
    buds: state.buds.filter((bud) => !removed.includes(bud)),
    seeds: state.seeds + seeds,
    collected: addCollected(state.collected, collected),
    lastMove: {
      placedCells: [],
      lines: { rows: [], cols: [] },
      clearedCells: removed,
      hits,
      bloomedBuds,
      collected,
      grownWeed: null,
      points: 0,
      linePoints: 0,
      perfectClear: false,
      seedsGained: seeds,
      combo: state.combo,
      newTray: false,
      milestones: 0,
      zenSweep: [],
    },
  });
}

/** Shovel: digs out one cell. Returns the same state when the cell is empty. */
export function useShovel(state: GameState, index: number): GameState {
  return removeCells(state, [index]);
}

export type RakeLine = { readonly row: number } | { readonly col: number };

/** Rake: clears a whole row or column. */
export function useRake(state: GameState, line: RakeLine): GameState {
  const cells = Array.from({ length: BOARD_SIZE }, (_, i) =>
    'row' in line ? cellIndex(line.row, i) : cellIndex(i, line.col),
  );
  return removeCells(state, cells);
}

/** Sunbeam: shrinks one piece in the tray to a single cell, keeping its color and tile. */
export function useSunbeam(state: GameState, slot: number): GameState {
  const piece = state.tray[slot];
  if (!piece || piece.pieceId === 'single-0') {
    return state;
  }
  const single = {
    pieceId: 'single-0',
    colorIndex: piece.colorIndex,
    ...(piece.tile ? { tile: { cell: 0, kind: piece.tile.kind } } : {}),
  };
  const tray = state.tray.map((current, i) => (i === slot ? single : current));
  return withStatus({ ...state, tray, lastMove: null });
}

/** Replant: three new pieces in the tray. */
export function useReplant(state: GameState): GameState {
  const rng = createRng(state.rngState);
  const tray = dealFresh(rng, state);
  return withStatus({ ...state, tray, rngState: rng.state, lastMove: null });
}
