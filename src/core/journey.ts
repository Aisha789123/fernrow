import type { TileKind } from './tiles';

export interface JourneyProgress {
  /** Best stars earned per level id; a level with stars has been won. */
  readonly stars: Readonly<Record<number, number>>;
  /** Tiles whose explanation card the player has already seen. */
  readonly introsSeen: readonly TileKind[];
}

export interface GardenGate {
  readonly firstLevel: number;
  readonly lastLevel: number;
  readonly starsToOpen: number;
}

export function createJourney(): JourneyProgress {
  return { stars: {}, introsSeen: [] };
}

export function totalStars(progress: JourneyProgress): number {
  return Object.values(progress.stars).reduce((sum, stars) => sum + stars, 0);
}

export function isWon(progress: JourneyProgress, levelId: number): boolean {
  return (progress.stars[levelId] ?? 0) > 0;
}

export function gardenOpen(gate: GardenGate, progress: JourneyProgress): boolean {
  return totalStars(progress) >= gate.starsToOpen;
}

/** A level can be played when the one before it is won and its garden is open. */
export function isUnlocked(
  levelId: number,
  progress: JourneyProgress,
  gates: readonly GardenGate[],
): boolean {
  const gate = gates.find((item) => levelId >= item.firstLevel && levelId <= item.lastLevel);
  if (!gate || !gardenOpen(gate, progress)) {
    return false;
  }
  return levelId === 1 || isWon(progress, levelId - 1);
}

/** The first level that is not yet won, which the map and start screen point to. */
export function nextLevel(progress: JourneyProgress, lastLevel: number): number {
  for (let id = 1; id <= lastLevel; id++) {
    if (!isWon(progress, id)) {
      return id;
    }
  }
  return lastLevel;
}

/** Keeps the best result; playing a level again never lowers its stars. */
export function recordStars(
  progress: JourneyProgress,
  levelId: number,
  stars: number,
): JourneyProgress {
  const best = Math.max(progress.stars[levelId] ?? 0, stars);
  return { ...progress, stars: { ...progress.stars, [levelId]: best } };
}

export function markIntroSeen(progress: JourneyProgress, tile: TileKind): JourneyProgress {
  return progress.introsSeen.includes(tile)
    ? progress
    : { ...progress, introsSeen: [...progress.introsSeen, tile] };
}

/** Seeds for winning a level: more for more stars, double for a Big Bloom level. */
export function winReward(stars: number, bigBloom: boolean): number {
  const base = 10 + stars * 5;
  return bigBloom ? base * 2 : base;
}
