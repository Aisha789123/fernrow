import { type JourneyProgress, totalStars } from './journey';
import { POWER_UPS, type PowerUp } from './powerups';
import { createRng, randomInt, type Rng } from './rng';

export type ChestType = 'wooden' | 'silver' | 'golden' | 'daily';

export const DECORATIONS = [
  'bench',
  'lantern',
  'birdhouse',
  'fountain',
  'steppingStones',
  'stoneHedgehog',
] as const;
export type DecorationId = (typeof DECORATIONS)[number];

export type Reward =
  | { readonly kind: 'seeds'; readonly amount: number }
  | { readonly kind: 'powerUp'; readonly powerUp: PowerUp; readonly amount: number }
  | { readonly kind: 'decoration'; readonly decoration: DecorationId };

interface ChestTable {
  readonly seeds: readonly [min: number, max: number];
  readonly powerUps: number;
  /** Chance of a garden decoration on top. */
  readonly decoration: number;
}

const CHEST_TABLES: Record<ChestType, ChestTable> = {
  wooden: { seeds: [15, 30], powerUps: 1, decoration: 0.1 },
  daily: { seeds: [25, 45], powerUps: 1, decoration: 0.15 },
  silver: { seeds: [40, 70], powerUps: 2, decoration: 0.35 },
  golden: { seeds: [100, 150], powerUps: 3, decoration: 1 },
};

export const LEVELS_PER_WOODEN_CHEST = 3;
export const STARS_PER_GOLDEN_CHEST = 30;

/** What is inside a chest; the same seed always gives the same contents. */
export function openChest(type: ChestType, seed: number): Reward[] {
  const rng: Rng = createRng(seed);
  const table = CHEST_TABLES[type];
  const [min, max] = table.seeds;
  const rewards: Reward[] = [{ kind: 'seeds', amount: min + randomInt(rng, max - min + 1) }];
  const counts = new Map<PowerUp, number>();
  for (let i = 0; i < table.powerUps; i++) {
    const powerUp = POWER_UPS[randomInt(rng, POWER_UPS.length)] ?? 'shovel';
    counts.set(powerUp, (counts.get(powerUp) ?? 0) + 1);
  }
  for (const [powerUp, amount] of counts) {
    rewards.push({ kind: 'powerUp', powerUp, amount });
  }
  if (rng.next() < table.decoration) {
    const decoration = DECORATIONS[randomInt(rng, DECORATIONS.length)] ?? 'bench';
    rewards.push({ kind: 'decoration', decoration });
  }
  return rewards;
}

/** How many chests of each kind have been opened so far. */
export interface ChestsOpened {
  readonly wooden: number;
  readonly silver: number;
  readonly golden: number;
}

export const NO_CHESTS_OPENED: ChestsOpened = { wooden: 0, silver: 0, golden: 0 };

/**
 * Chests waiting to be opened, worked out from the journey itself: a wooden chest for every
 * three levels won, a silver one for every Big Bloom level won, a golden one for every 30 stars.
 */
export function chestsWaiting(
  progress: JourneyProgress,
  bigBloomLevels: readonly number[],
  opened: ChestsOpened,
): ChestType[] {
  const won = Object.keys(progress.stars).length;
  const bigBloomsWon = bigBloomLevels.filter((id) => (progress.stars[id] ?? 0) > 0).length;
  const golden = Math.floor(totalStars(progress) / STARS_PER_GOLDEN_CHEST) - opened.golden;
  const silver = bigBloomsWon - opened.silver;
  const wooden = Math.floor(won / LEVELS_PER_WOODEN_CHEST) - opened.wooden;
  return [
    ...new Array<ChestType>(Math.max(0, golden)).fill('golden'),
    ...new Array<ChestType>(Math.max(0, silver)).fill('silver'),
    ...new Array<ChestType>(Math.max(0, wooden)).fill('wooden'),
  ];
}

/** Stars toward the next golden chest, for the bar on the start screen. */
export function goldenChestProgress(progress: JourneyProgress): number {
  return totalStars(progress) % STARS_PER_GOLDEN_CHEST;
}

export const PLAYER_TITLES = [
  'seedling',
  'sprout',
  'gardener',
  'headGardener',
  'masterGardener',
] as const;
export type PlayerTitle = (typeof PLAYER_TITLES)[number];

/** Total XP needed to reach a player level: 100 for level 2, then each step 50 more. */
export function xpForLevel(level: number): number {
  const steps = level - 1;
  return steps * 100 + (steps * (steps - 1) * 50) / 2;
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) {
    level++;
  }
  return level;
}

export function titleFor(level: number): PlayerTitle {
  if (level >= 35) {
    return 'masterGardener';
  }
  if (level >= 20) {
    return 'headGardener';
  }
  if (level >= 10) {
    return 'gardener';
  }
  return level >= 5 ? 'sprout' : 'seedling';
}

export function xpForLevelWin(stars: number, bigBloom: boolean): number {
  return (40 + stars * 10) * (bigBloom ? 2 : 1);
}

/** Classic games give XP for the score, so even a short game counts a little. */
export function xpForClassic(score: number): number {
  return Math.min(80, 10 + Math.floor(score / 100));
}

export const XP_PER_MISSION = 30;

/** Reaching a new player level gives seeds and a power-up that rotates through the tools. */
export function levelUpRewards(level: number): Reward[] {
  return [
    { kind: 'seeds', amount: 20 + level * 5 },
    { kind: 'powerUp', powerUp: POWER_UPS[level % POWER_UPS.length] ?? 'shovel', amount: 1 },
  ];
}

export interface XpGain {
  readonly xp: number;
  readonly levelBefore: number;
  readonly levelAfter: number;
  /** Rewards for every player level passed, in order. */
  readonly rewards: readonly Reward[];
}

export function addXp(xp: number, gained: number): XpGain {
  const levelBefore = levelForXp(xp);
  const total = xp + Math.max(0, gained);
  const levelAfter = levelForXp(total);
  const rewards: Reward[] = [];
  for (let level = levelBefore + 1; level <= levelAfter; level++) {
    rewards.push(...levelUpRewards(level));
  }
  return { xp: total, levelBefore, levelAfter, rewards };
}

export type DecorationStock = Readonly<Record<DecorationId, number>>;

export function createDecorationStock(): DecorationStock {
  return Object.fromEntries(DECORATIONS.map((id) => [id, 0])) as Record<DecorationId, number>;
}

export interface Wallet {
  readonly seeds: number;
  readonly inventory: Readonly<Record<PowerUp, number>>;
  readonly decorations: DecorationStock;
}

export function applyRewards<T extends Wallet>(wallet: T, rewards: readonly Reward[]): T {
  let { seeds, inventory, decorations } = wallet;
  for (const reward of rewards) {
    switch (reward.kind) {
      case 'seeds':
        seeds += reward.amount;
        break;
      case 'powerUp':
        inventory = { ...inventory, [reward.powerUp]: inventory[reward.powerUp] + reward.amount };
        break;
      case 'decoration':
        decorations = { ...decorations, [reward.decoration]: decorations[reward.decoration] + 1 };
        break;
    }
  }
  return { ...wallet, seeds, inventory, decorations };
}
