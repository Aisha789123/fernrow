import { describe, expect, it } from 'vitest';
import { toLocalDateString } from '../src/core/dates';
import {
  claimMission,
  createMissionState,
  dailyChestReady,
  isComplete,
  type MissionEvent,
  missionsForDate,
  missionsToCollect,
  missionsToday,
  recordEvent,
} from '../src/core/missions';

const DAY = '2026-12-11';

/** An event that finishes the given mission in one go. */
function finishing(kind: string, target: number): MissionEvent {
  switch (kind) {
    case 'combo':
      return { kind: 'combo', value: target };
    case 'classicScore':
      return { kind: 'classicScore', score: target };
    case 'lines':
    case 'flowers':
    case 'pieces':
      return { kind, count: target } as MissionEvent;
    default:
      return { kind } as MissionEvent;
  }
}

function completeAll(date: string) {
  let state = createMissionState();
  for (const mission of missionsForDate(date)) {
    for (
      let i = 0;
      i < (['levelsWon', 'powerUps', 'daily'].includes(mission.kind) ? mission.target : 1);
      i++
    ) {
      state = recordEvent(state, date, finishing(mission.kind, mission.target));
    }
  }
  return state;
}

describe('missionsForDate', () => {
  it('picks three different missions', () => {
    const missions = missionsForDate(DAY);
    expect(missions).toHaveLength(3);
    expect(new Set(missions.map((m) => m.kind)).size).toBe(3);
  });

  it('gives everyone the same missions on the same day', () => {
    expect(missionsForDate(DAY)).toEqual(missionsForDate(DAY));
  });

  it('changes the missions from day to day', () => {
    const days = ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'];
    const sets = new Set(
      days.map((day) =>
        missionsForDate(day)
          .map((m) => m.kind)
          .join(),
      ),
    );
    expect(sets.size).toBeGreaterThan(1);
  });
});

describe('recordEvent', () => {
  it('adds up counts and keeps the best combo', () => {
    let state = createMissionState();
    const missions = missionsForDate(DAY);
    for (const mission of missions) {
      if (mission.kind === 'combo') {
        state = recordEvent(state, DAY, { kind: 'combo', value: 2 });
        state = recordEvent(state, DAY, { kind: 'combo', value: 1 });
        expect(state.progress[missions.indexOf(mission)]).toBe(2);
      }
      if (mission.kind === 'lines') {
        state = recordEvent(state, DAY, { kind: 'lines', count: 4 });
        state = recordEvent(state, DAY, { kind: 'lines', count: 3 });
        expect(state.progress[missions.indexOf(mission)]).toBe(7);
      }
    }
  });

  it('never goes past the target', () => {
    const [first] = missionsForDate(DAY);
    const state = recordEvent(createMissionState(), DAY, finishing(first?.kind ?? 'lines', 99999));
    expect(state.progress[0]).toBeLessThanOrEqual(first?.target ?? 0);
  });

  it('ignores events for missions that are not today', () => {
    const kinds = missionsForDate(DAY).map((m) => m.kind);
    const other = (
      ['lines', 'combo', 'flowers', 'levelsWon', 'powerUps', 'pieces', 'daily'] as const
    ).find((kind) => !kinds.includes(kind));
    const state = recordEvent(createMissionState(), DAY, finishing(other ?? 'daily', 5));
    expect(state.progress).toEqual([0, 0, 0]);
  });
});

describe('new day', () => {
  it('starts over at local midnight', () => {
    const done = completeAll('2026-12-11');
    expect(missionsToday(done, '2026-12-12')).toEqual({
      ...createMissionState(),
      date: '2026-12-12',
    });
  });

  it('keeps the same day across the change to summer time', () => {
    const date = toLocalDateString(new Date('2026-03-29T00:30:00Z'));
    const later = toLocalDateString(new Date('2026-03-29T21:30:00Z'));
    expect(date).toBe(later);
    const state = recordEvent(createMissionState(), date, { kind: 'pieces', count: 5 });
    expect(missionsToday(state, later)).toBe(state);
  });

  it('starts over across the end of a month and a year', () => {
    expect(missionsToday(completeAll('2026-12-31'), '2027-01-01').progress).toEqual([0, 0, 0]);
    expect(missionsToday(completeAll('2026-11-30'), '2026-12-01').claimed).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe('claiming', () => {
  it('pays out a finished mission once', () => {
    const state = completeAll(DAY);
    expect(isComplete(state, DAY, 0)).toBe(true);
    const claim = claimMission(state, DAY, 0);
    expect(claim?.seeds).toBe(missionsForDate(DAY)[0]?.seeds);
    expect(claim && claimMission(claim.state, DAY, 0)).toBeNull();
  });

  it('refuses an unfinished mission', () => {
    expect(claimMission(createMissionState(), DAY, 0)).toBeNull();
  });

  it('readies the daily chest once all three are claimed', () => {
    let state = completeAll(DAY);
    expect(missionsToCollect(state, DAY)).toBe(3);
    for (let i = 0; i < 3; i++) {
      expect(dailyChestReady(state, DAY)).toBe(false);
      state = claimMission(state, DAY, i)?.state ?? state;
    }
    expect(dailyChestReady(state, DAY)).toBe(true);
    expect(missionsToCollect(state, DAY)).toBe(1);
    expect(dailyChestReady({ ...state, chestClaimed: true }, DAY)).toBe(false);
  });
});
