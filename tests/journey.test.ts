import { describe, expect, it } from 'vitest';
import {
  createJourney,
  gardenOpen,
  isUnlocked,
  isWon,
  type JourneyProgress,
  markIntroSeen,
  nextLevel,
  recordStars,
  totalStars,
  winReward,
} from '../src/core/journey';

const gates = [
  { firstLevel: 1, lastLevel: 20, starsToOpen: 0 },
  { firstLevel: 21, lastLevel: 40, starsToOpen: 40 },
  { firstLevel: 41, lastLevel: 60, starsToOpen: 85 },
];

function wonUpTo(last: number, stars: number): JourneyProgress {
  let progress = createJourney();
  for (let id = 1; id <= last; id++) {
    progress = recordStars(progress, id, stars);
  }
  return progress;
}

describe('recordStars', () => {
  it('keeps the best result', () => {
    let progress = recordStars(createJourney(), 3, 2);
    progress = recordStars(progress, 3, 1);
    expect(progress.stars[3]).toBe(2);
    progress = recordStars(progress, 3, 3);
    expect(progress.stars[3]).toBe(3);
  });

  it('counts a level as won once it has stars', () => {
    expect(isWon(createJourney(), 1)).toBe(false);
    expect(isWon(recordStars(createJourney(), 1, 1), 1)).toBe(true);
  });
});

describe('totalStars', () => {
  it('adds up the stars of every level', () => {
    expect(totalStars(createJourney())).toBe(0);
    expect(totalStars(wonUpTo(5, 3))).toBe(15);
  });
});

describe('isUnlocked', () => {
  it('opens level 1 straight away', () => {
    expect(isUnlocked(1, createJourney(), gates)).toBe(true);
    expect(isUnlocked(2, createJourney(), gates)).toBe(false);
  });

  it('opens a level once the one before is won', () => {
    expect(isUnlocked(4, wonUpTo(3, 1), gates)).toBe(true);
    expect(isUnlocked(5, wonUpTo(3, 1), gates)).toBe(false);
  });

  it('needs 40 stars for the second garden', () => {
    expect(isUnlocked(21, wonUpTo(20, 1), gates)).toBe(false);
    expect(isUnlocked(21, wonUpTo(20, 2), gates)).toBe(true);
    expect(gardenOpen({ firstLevel: 21, lastLevel: 40, starsToOpen: 40 }, wonUpTo(20, 2))).toBe(
      true,
    );
  });

  it('needs 85 stars for the third garden', () => {
    expect(isUnlocked(41, wonUpTo(40, 2), gates)).toBe(false);
    expect(isUnlocked(41, wonUpTo(40, 3), gates)).toBe(true);
  });

  it('does not open levels outside the journey', () => {
    expect(isUnlocked(61, wonUpTo(60, 3), gates)).toBe(false);
  });
});

describe('nextLevel', () => {
  it('points to the first level not won yet', () => {
    expect(nextLevel(createJourney(), 60)).toBe(1);
    expect(nextLevel(wonUpTo(11, 2), 60)).toBe(12);
  });

  it('stays on the last level when everything is won', () => {
    expect(nextLevel(wonUpTo(60, 3), 60)).toBe(60);
  });
});

describe('markIntroSeen', () => {
  it('remembers each tile once', () => {
    let progress = markIntroSeen(createJourney(), 'stone');
    progress = markIntroSeen(progress, 'stone');
    expect(progress.introsSeen).toEqual(['stone']);
  });
});

describe('winReward', () => {
  it('gives more seeds for more stars and doubles on Big Bloom levels', () => {
    expect(winReward(1, false)).toBe(15);
    expect(winReward(3, false)).toBe(25);
    expect(winReward(3, true)).toBe(50);
  });
});
