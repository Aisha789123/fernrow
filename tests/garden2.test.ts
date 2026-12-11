import { describe, expect, it } from 'vitest';
import {
  addSpecial,
  beauty,
  bonuses,
  buyZone,
  canHarvest,
  clearSpot,
  createGarden2,
  type Garden,
  type PlantId,
  growthStage,
  harvestable,
  harvestAll,
  migrateLegacyGarden,
  nextZoneToOpen,
  openZonesByStars,
  placeDecoration,
  plantAt,
  SPOT_COUNT,
  spotsOfZone,
  timeToNextStage,
  visitors,
  zoneOfSpot,
} from '../src/core/garden2';
import { createDecorationStock } from '../src/core/rewards';

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 11, 12);

function planted(garden: Garden, spot: number, hoursAgo: number, plant: PlantId = 'tulip'): Garden {
  return plantAt(garden, 999, spot, plant, NOW - hoursAgo * HOUR)?.garden ?? garden;
}

describe('zones', () => {
  it('has 20 spots in four zones, with the lawn open from the start', () => {
    const garden = createGarden2();
    expect(SPOT_COUNT).toBe(20);
    expect(garden.unlocked).toEqual(['frontLawn']);
    expect(zoneOfSpot(0)).toBe('frontLawn');
    expect(zoneOfSpot(5)).toBe('flowerBeds');
    expect(zoneOfSpot(19)).toBe('greenhouse');
    expect(spotsOfZone('pond')).toEqual([11, 12, 13, 14]);
  });

  it('opens zones one by one with seeds', () => {
    const garden = createGarden2();
    expect(buyZone(garden, 'pond', 999)).toBeNull();
    const beds = buyZone(garden, 'flowerBeds', 130);
    expect(beds?.seeds).toBe(10);
    expect(beds && nextZoneToOpen(beds.garden)).toBe('pond');
    expect(buyZone(garden, 'flowerBeds', 100)).toBeNull();
  });

  it('opens zones for free with enough stars', () => {
    expect(openZonesByStars(createGarden2(), 14).unlocked).toEqual(['frontLawn']);
    expect(openZonesByStars(createGarden2(), 45).unlocked).toEqual([
      'frontLawn',
      'flowerBeds',
      'pond',
    ]);
    expect(openZonesByStars(createGarden2(), 90).unlocked).toHaveLength(4);
  });
});

describe('planting', () => {
  it('costs seeds and needs a free spot in an open zone', () => {
    const result = plantAt(createGarden2(), 20, 0, 'tulip', NOW);
    expect(result?.seeds).toBe(8);
    expect(result?.garden.spots[0]).toMatchObject({ kind: 'plant', plant: 'tulip' });
    expect(result && plantAt(result.garden, 20, 0, 'fern', NOW)).toBeNull();
    expect(plantAt(createGarden2(), 20, 6, 'fern', NOW)).toBeNull();
    expect(plantAt(createGarden2(), 5, 1, 'fern', NOW)).toBeNull();
  });
});

describe('growing', () => {
  it('grows after 1, 8 and 24 hours', () => {
    expect(growthStage(NOW, NOW)).toBe(0);
    expect(growthStage(NOW - 1 * HOUR, NOW)).toBe(1);
    expect(growthStage(NOW - 8 * HOUR, NOW)).toBe(2);
    expect(growthStage(NOW - 23.9 * HOUR, NOW)).toBe(2);
    expect(growthStage(NOW - 24 * HOUR, NOW)).toBe(3);
  });

  it('knows how long until the next stage', () => {
    expect(timeToNextStage(NOW, NOW)).toBe(HOUR);
    expect(timeToNextStage(NOW - 2 * HOUR, NOW)).toBe(6 * HOUR);
    expect(timeToNextStage(NOW - 30 * HOUR, NOW)).toBe(0);
  });
});

describe('harvesting', () => {
  it('harvests grown plants once a day', () => {
    let garden = planted(createGarden2(), 0, 30);
    garden = planted(garden, 1, 30, 'smallTree');
    garden = planted(garden, 2, 2);
    expect(harvestable(garden, NOW, '2026-12-11')).toBe(2);
    const first = harvestAll(garden, NOW, '2026-12-11');
    expect(first.seeds).toBe(6 + 12);
    expect(harvestAll(first.garden, NOW, '2026-12-11').seeds).toBe(0);
    expect(canHarvest(first.garden.spots[0] ?? null, NOW, '2026-12-12')).toBe(true);
  });

  it('can harvest again on the next local day', () => {
    const garden = harvestAll(planted(createGarden2(), 0, 30), NOW, '2026-12-31').garden;
    expect(harvestAll(garden, NOW + HOUR, '2027-01-01').seeds).toBe(6);
  });
});

describe('decorations', () => {
  it('uses a decoration from the stock first, and buys one otherwise', () => {
    const stock = { ...createDecorationStock(), bench: 1 };
    const fromStock = placeDecoration(createGarden2(), 10, stock, 0, 'bench');
    expect(fromStock?.seeds).toBe(10);
    expect(fromStock?.stock.bench).toBe(0);
    const bought = placeDecoration(createGarden2(), 100, createDecorationStock(), 0, 'bench');
    expect(bought?.seeds).toBe(40);
    expect(placeDecoration(createGarden2(), 10, createDecorationStock(), 0, 'fountain')).toBeNull();
  });

  it('puts a decoration back into the stock when cleared', () => {
    const placed = placeDecoration(
      createGarden2(),
      0,
      { ...createDecorationStock(), lantern: 1 },
      2,
      'lantern',
    );
    const cleared = placed && clearSpot(placed.garden, placed.stock, 2);
    expect(cleared?.garden.spots[2]).toBeNull();
    expect(cleared?.stock.lantern).toBe(1);
  });
});

describe('beauty, visitors and bonuses', () => {
  it('counts grown plants in full and growing ones for half', () => {
    expect(beauty(planted(createGarden2(), 0, 30), NOW)).toBe(4);
    expect(beauty(planted(createGarden2(), 0, 2), NOW)).toBe(2);
  });

  it('counts decorations and streak plants', () => {
    const placed = placeDecoration(createGarden2(), 200, createDecorationStock(), 0, 'fountain');
    const garden = addSpecial(placed?.garden ?? createGarden2(), 'oldOak');
    expect(beauty(garden, NOW)).toBe(12 + 30);
  });

  it('brings visitors as the garden gets prettier', () => {
    let garden = addSpecial(createGarden2(), 'goldenFern');
    expect(visitors(garden, NOW)).toEqual(['butterflies']);
    garden = addSpecial(addSpecial(garden, 'cherryTree'), 'moonflower');
    expect(visitors(garden, NOW)).toEqual(['butterflies', 'birds', 'hedgehog']);
    expect(visitors({ ...garden, unlocked: ['frontLawn', 'flowerBeds', 'pond'] }, NOW)).toContain(
      'frog',
    );
  });

  it('gives a seed bonus at 30 beauty and a daily power-up at 60', () => {
    expect(bonuses(createGarden2(), NOW)).toEqual({ seedBonus: 0, dailyPowerUp: false });
    const pretty = addSpecial(addSpecial(createGarden2(), 'goldenFern'), 'cherryTree');
    expect(bonuses(pretty, NOW).seedBonus).toBe(0.1);
    expect(bonuses(addSpecial(pretty, 'oldOak'), NOW).dailyPowerUp).toBe(true);
  });

  it('adds each streak plant once', () => {
    const once = addSpecial(createGarden2(), 'oldOak');
    expect(addSpecial(once, 'oldOak')).toBe(once);
  });
});

describe('migrateLegacyGarden', () => {
  it('keeps every plant, its growth and the streak plants', () => {
    const legacy = {
      plots: [
        { kind: 'tulip', stage: 'bloom' },
        { kind: 'tree', stage: 'sprout' },
        { kind: 'goldenFern', stage: 'bloom' },
        { kind: 'fern', stage: 'seed' },
        ...new Array(8).fill(null),
      ],
      extraSpecials: ['oldOak'],
    } as const;
    const garden = migrateLegacyGarden(legacy as never, NOW);
    const plants = garden.spots.filter((item) => item?.kind === 'plant');
    expect(plants).toHaveLength(3);
    expect(garden.spots[0]).toMatchObject({ plant: 'tulip' });
    expect(growthStage((garden.spots[0] as { plantedAt: number }).plantedAt, NOW)).toBe(3);
    expect(garden.spots[1]).toMatchObject({ plant: 'smallTree' });
    expect(growthStage((garden.spots[1] as { plantedAt: number }).plantedAt, NOW)).toBe(1);
    expect(garden.specials).toEqual(['goldenFern', 'oldOak']);
  });

  it('opens more zones when the old garden had more plants than the lawn holds', () => {
    const legacy = {
      plots: new Array(12).fill({ kind: 'fern', stage: 'bloom' }),
      extraSpecials: [],
    };
    const garden = migrateLegacyGarden(legacy as never, NOW);
    expect(garden.spots.filter(Boolean)).toHaveLength(12);
    expect(garden.unlocked).toEqual(['frontLawn', 'flowerBeds', 'pond']);
  });
});
