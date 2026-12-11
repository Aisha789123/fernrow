import type { GardenState as LegacyGarden, SpecialPlant } from './garden';
import { SPECIAL_PLANTS } from './garden';
import { DECORATIONS, type DecorationId, type DecorationStock } from './rewards';

/** The garden as a scene: four zones with spots for plants and decorations. */

export const ZONES = ['frontLawn', 'flowerBeds', 'pond', 'greenhouse'] as const;
export type ZoneId = (typeof ZONES)[number];

export interface ZoneInfo {
  readonly id: ZoneId;
  readonly spots: number;
  /** Seeds to open the zone early; it also opens for free at `stars` Garden Journey stars. */
  readonly seeds: number;
  readonly stars: number;
}

export const ZONE_INFO: readonly ZoneInfo[] = [
  { id: 'frontLawn', spots: 5, seeds: 0, stars: 0 },
  { id: 'flowerBeds', spots: 6, seeds: 120, stars: 15 },
  { id: 'pond', spots: 4, seeds: 300, stars: 40 },
  { id: 'greenhouse', spots: 5, seeds: 600, stars: 85 },
];

export const SPOT_COUNT = ZONE_INFO.reduce((sum, zone) => sum + zone.spots, 0);

export const PLANTS = ['fern', 'tulip', 'sunflower', 'lavender', 'rose', 'smallTree'] as const;
export type PlantId = (typeof PLANTS)[number];

interface PlantInfo {
  readonly cost: number;
  readonly harvest: number;
  readonly beauty: number;
}

export const PLANT_INFO: Record<PlantId, PlantInfo> = {
  fern: { cost: 10, harvest: 5, beauty: 3 },
  tulip: { cost: 12, harvest: 6, beauty: 4 },
  lavender: { cost: 12, harvest: 6, beauty: 4 },
  sunflower: { cost: 15, harvest: 8, beauty: 5 },
  rose: { cost: 18, harvest: 9, beauty: 6 },
  smallTree: { cost: 25, harvest: 12, beauty: 8 },
};

export const DECORATION_INFO: Record<
  DecorationId,
  { readonly cost: number; readonly beauty: number }
> = {
  steppingStones: { cost: 40, beauty: 4 },
  bench: { cost: 60, beauty: 5 },
  lantern: { cost: 70, beauty: 6 },
  stoneHedgehog: { cost: 70, beauty: 6 },
  birdhouse: { cost: 80, beauty: 7 },
  fountain: { cost: 120, beauty: 12 },
};

export const SPECIAL_BEAUTY: Record<SpecialPlant, number> = {
  goldenFern: 15,
  cherryTree: 20,
  moonflower: 25,
  oldOak: 30,
};

const HOUR = 60 * 60 * 1000;

/** Hours after planting at which a plant becomes a sprout, a young plant and fully grown. */
export const GROWTH_HOURS = [1, 8, 24] as const;
export type GrowthStage = 0 | 1 | 2 | 3;

export type PlacedItem =
  | {
      readonly kind: 'plant';
      readonly plant: PlantId;
      readonly plantedAt: number;
      readonly lastHarvest: string | null;
    }
  | { readonly kind: 'decoration'; readonly decoration: DecorationId };

export interface Garden {
  readonly unlocked: readonly ZoneId[];
  /** SPOT_COUNT spots, zone after zone in the order of ZONE_INFO. */
  readonly spots: readonly (PlacedItem | null)[];
  /** Streak plants, which stand in their own place of honour. */
  readonly specials: readonly SpecialPlant[];
}

export function createGarden2(): Garden {
  return {
    unlocked: ['frontLawn'],
    spots: new Array<PlacedItem | null>(SPOT_COUNT).fill(null),
    specials: [],
  };
}

export function zoneOfSpot(spot: number): ZoneId {
  let first = 0;
  for (const zone of ZONE_INFO) {
    if (spot < first + zone.spots) {
      return zone.id;
    }
    first += zone.spots;
  }
  return 'frontLawn';
}

export function spotsOfZone(zone: ZoneId): number[] {
  let first = 0;
  for (const info of ZONE_INFO) {
    if (info.id === zone) {
      return Array.from({ length: info.spots }, (_, i) => first + i);
    }
    first += info.spots;
  }
  return [];
}

function zoneInfo(zone: ZoneId): ZoneInfo {
  return ZONE_INFO.find((info) => info.id === zone) ?? (ZONE_INFO[0] as ZoneInfo);
}

/** Zones open one after another: only the first closed zone can be opened. */
export function nextZoneToOpen(garden: Garden): ZoneId | null {
  return ZONES.find((zone) => !garden.unlocked.includes(zone)) ?? null;
}

/** Opens zones that the player's stars have reached. */
export function openZonesByStars(garden: Garden, stars: number): Garden {
  let next = garden;
  for (
    let zone = nextZoneToOpen(next);
    zone && stars >= zoneInfo(zone).stars;
    zone = nextZoneToOpen(next)
  ) {
    next = { ...next, unlocked: [...next.unlocked, zone] };
  }
  return next;
}

export interface GardenPurchase {
  readonly garden: Garden;
  readonly seeds: number;
}

export function buyZone(garden: Garden, zone: ZoneId, seeds: number): GardenPurchase | null {
  const cost = zoneInfo(zone).seeds;
  if (nextZoneToOpen(garden) !== zone || seeds < cost) {
    return null;
  }
  return { garden: { ...garden, unlocked: [...garden.unlocked, zone] }, seeds: seeds - cost };
}

function spotFree(garden: Garden, spot: number): boolean {
  return (
    spot >= 0 &&
    spot < SPOT_COUNT &&
    garden.spots[spot] === null &&
    garden.unlocked.includes(zoneOfSpot(spot))
  );
}

function withSpot(garden: Garden, spot: number, item: PlacedItem | null): Garden {
  return { ...garden, spots: garden.spots.map((current, i) => (i === spot ? item : current)) };
}

export function plantAt(
  garden: Garden,
  seeds: number,
  spot: number,
  plant: PlantId,
  now: number,
): GardenPurchase | null {
  const cost = PLANT_INFO[plant].cost;
  if (!spotFree(garden, spot) || seeds < cost) {
    return null;
  }
  const item: PlacedItem = { kind: 'plant', plant, plantedAt: now, lastHarvest: null };
  return { garden: withSpot(garden, spot, item), seeds: seeds - cost };
}

export interface DecorationPlacement {
  readonly garden: Garden;
  readonly seeds: number;
  readonly stock: DecorationStock;
}

/** Uses a decoration from a chest when there is one, and otherwise buys it with seeds. */
export function placeDecoration(
  garden: Garden,
  seeds: number,
  stock: DecorationStock,
  spot: number,
  decoration: DecorationId,
): DecorationPlacement | null {
  if (!spotFree(garden, spot)) {
    return null;
  }
  const next = withSpot(garden, spot, { kind: 'decoration', decoration });
  if (stock[decoration] > 0) {
    return { garden: next, seeds, stock: { ...stock, [decoration]: stock[decoration] - 1 } };
  }
  const cost = DECORATION_INFO[decoration].cost;
  return seeds >= cost ? { garden: next, seeds: seeds - cost, stock } : null;
}

/** Clears a spot; a decoration goes back into the stock, a plant is gone. */
export function clearSpot(
  garden: Garden,
  stock: DecorationStock,
  spot: number,
): { garden: Garden; stock: DecorationStock } {
  const item = garden.spots[spot];
  if (!item) {
    return { garden, stock };
  }
  const nextStock =
    item.kind === 'decoration'
      ? { ...stock, [item.decoration]: stock[item.decoration] + 1 }
      : stock;
  return { garden: withSpot(garden, spot, null), stock: nextStock };
}

export function growthStage(plantedAt: number, now: number): GrowthStage {
  const hours = (now - plantedAt) / HOUR;
  if (hours >= GROWTH_HOURS[2]) {
    return 3;
  }
  if (hours >= GROWTH_HOURS[1]) {
    return 2;
  }
  return hours >= GROWTH_HOURS[0] ? 1 : 0;
}

/** Milliseconds until the next growth stage, or 0 when fully grown. */
export function timeToNextStage(plantedAt: number, now: number): number {
  const stage = growthStage(plantedAt, now);
  if (stage === 3) {
    return 0;
  }
  return plantedAt + (GROWTH_HOURS[stage] ?? 0) * HOUR - now;
}

export function canHarvest(item: PlacedItem | null, now: number, today: string): boolean {
  return (
    item?.kind === 'plant' && growthStage(item.plantedAt, now) === 3 && item.lastHarvest !== today
  );
}

/** Harvests every fully grown plant not yet harvested today. */
export function harvestAll(garden: Garden, now: number, today: string): GardenPurchase {
  let seeds = 0;
  const spots = garden.spots.map((item) => {
    if (item?.kind === 'plant' && canHarvest(item, now, today)) {
      seeds += PLANT_INFO[item.plant].harvest;
      return { ...item, lastHarvest: today };
    }
    return item;
  });
  return { garden: { ...garden, spots }, seeds };
}

export function harvestable(garden: Garden, now: number, today: string): number {
  return garden.spots.filter((item) => canHarvest(item, now, today)).length;
}

/** Fully grown plants count in full, growing ones for half; decorations and streak plants in full. */
export function beauty(garden: Garden, now: number): number {
  let total = garden.specials.reduce((sum, special) => sum + SPECIAL_BEAUTY[special], 0);
  for (const item of garden.spots) {
    if (item?.kind === 'plant') {
      const full = PLANT_INFO[item.plant].beauty;
      total += growthStage(item.plantedAt, now) === 3 ? full : Math.floor(full / 2);
    } else if (item?.kind === 'decoration') {
      total += DECORATION_INFO[item.decoration].beauty;
    }
  }
  return total;
}

export const VISITORS = ['butterflies', 'birds', 'hedgehog', 'frog'] as const;
export type Visitor = (typeof VISITORS)[number];

const VISITOR_BEAUTY: Record<Visitor, number> = {
  butterflies: 10,
  birds: 25,
  hedgehog: 40,
  frog: 55,
};

/** Who comes to visit: more beauty brings more visitors; the frog also needs the pond. */
export function visitors(garden: Garden, now: number): Visitor[] {
  const score = beauty(garden, now);
  return VISITORS.filter(
    (visitor) =>
      score >= VISITOR_BEAUTY[visitor] && (visitor !== 'frog' || garden.unlocked.includes('pond')),
  );
}

export interface GardenBonuses {
  /** Extra share of seeds from every game, such as 0.1 for +10%. */
  readonly seedBonus: number;
  /** A free power-up once a day when harvesting. */
  readonly dailyPowerUp: boolean;
}

export const SEED_BONUS_BEAUTY = 30;
export const POWER_UP_BONUS_BEAUTY = 60;

export function bonuses(garden: Garden, now: number): GardenBonuses {
  const score = beauty(garden, now);
  return {
    seedBonus: score >= SEED_BONUS_BEAUTY ? 0.1 : 0,
    dailyPowerUp: score >= POWER_UP_BONUS_BEAUTY,
  };
}

export function addSpecial(garden: Garden, special: SpecialPlant): Garden {
  return garden.specials.includes(special)
    ? garden
    : { ...garden, specials: [...garden.specials, special] };
}

const LEGACY_PLANT: Record<string, PlantId> = {
  fern: 'fern',
  tulip: 'tulip',
  sunflower: 'sunflower',
  lavender: 'lavender',
  tree: 'smallTree',
};

const LEGACY_AGE_HOURS: Record<string, number> = {
  seed: 0,
  sprout: GROWTH_HOURS[0],
  bloom: GROWTH_HOURS[2],
};

/**
 * Brings a version 1 garden over: every plant keeps its kind and how far it had grown, streak
 * plants move to their place of honour, and zones open as needed to make room.
 */
export function migrateLegacyGarden(legacy: LegacyGarden, now: number): Garden {
  let garden = createGarden2();
  const specials = new Set<SpecialPlant>(legacy.extraSpecials);
  for (const plot of legacy.plots) {
    if (!plot) {
      continue;
    }
    if ((SPECIAL_PLANTS as readonly string[]).includes(plot.kind)) {
      specials.add(plot.kind as SpecialPlant);
      continue;
    }
    const plant = LEGACY_PLANT[plot.kind];
    if (!plant) {
      continue;
    }
    let free = garden.spots.findIndex(
      (item, spot) => item === null && garden.unlocked.includes(zoneOfSpot(spot)),
    );
    if (free === -1) {
      const zone = nextZoneToOpen(garden);
      if (!zone) {
        break;
      }
      garden = { ...garden, unlocked: [...garden.unlocked, zone] };
      free = spotsOfZone(zone)[0] ?? -1;
    }
    const age = (LEGACY_AGE_HOURS[plot.stage] ?? 0) * HOUR;
    garden = withSpot(garden, free, {
      kind: 'plant',
      plant,
      plantedAt: now - age,
      lastHarvest: null,
    });
  }
  return { ...garden, specials: SPECIAL_PLANTS.filter((special) => specials.has(special)) };
}

export function isDecoration(value: unknown): value is DecorationId {
  return (DECORATIONS as readonly unknown[]).includes(value);
}
