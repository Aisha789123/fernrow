import { createRng, hashString, randomInt } from './rng';

export type MissionKind =
  'lines' | 'combo' | 'flowers' | 'levelsWon' | 'powerUps' | 'classicScore' | 'pieces' | 'daily';

export interface Mission {
  readonly kind: MissionKind;
  readonly target: number;
  readonly seeds: number;
}

/** Things that happen while playing; each one may move a mission forward. */
export type MissionEvent =
  | { readonly kind: 'lines'; readonly count: number }
  | { readonly kind: 'combo'; readonly value: number }
  | { readonly kind: 'flowers'; readonly count: number }
  | { readonly kind: 'levelsWon' }
  | { readonly kind: 'powerUps' }
  | { readonly kind: 'classicScore'; readonly score: number }
  | { readonly kind: 'pieces'; readonly count: number }
  | { readonly kind: 'daily' };

const MISSION_POOL: readonly Mission[] = [
  { kind: 'lines', target: 15, seeds: 20 },
  { kind: 'combo', target: 3, seeds: 25 },
  { kind: 'flowers', target: 10, seeds: 25 },
  { kind: 'levelsWon', target: 2, seeds: 30 },
  { kind: 'powerUps', target: 1, seeds: 15 },
  { kind: 'classicScore', target: 1500, seeds: 30 },
  { kind: 'pieces', target: 40, seeds: 20 },
  { kind: 'daily', target: 1, seeds: 20 },
];

export const MISSIONS_PER_DAY = 3;

export interface MissionState {
  readonly date: string | null;
  readonly progress: readonly number[];
  readonly claimed: readonly boolean[];
  readonly chestClaimed: boolean;
}

export function createMissionState(): MissionState {
  return { date: null, progress: [0, 0, 0], claimed: [false, false, false], chestClaimed: false };
}

/** The same three missions for everyone on a given day. */
export function missionsForDate(date: string): Mission[] {
  const rng = createRng(hashString(`fernrow-missions-${date}`));
  const pool = [...MISSION_POOL];
  const chosen: Mission[] = [];
  while (chosen.length < MISSIONS_PER_DAY) {
    const [mission] = pool.splice(randomInt(rng, pool.length), 1);
    if (mission) {
      chosen.push(mission);
    }
  }
  return chosen;
}

/** Starts the day's missions afresh once the date changes. */
export function missionsToday(state: MissionState, date: string): MissionState {
  return state.date === date ? state : { ...createMissionState(), date };
}

/** Counts that build up, such as lines, add together; best-of goals, such as a combo, keep the highest. */
function advance(mission: Mission, current: number, event: MissionEvent): number {
  if (mission.kind !== event.kind) {
    return current;
  }
  switch (event.kind) {
    case 'combo':
      return Math.max(current, event.value);
    case 'classicScore':
      return Math.max(current, event.score);
    case 'lines':
    case 'flowers':
    case 'pieces':
      return current + event.count;
    default:
      return current + 1;
  }
}

export function recordEvent(state: MissionState, date: string, event: MissionEvent): MissionState {
  const today = missionsToday(state, date);
  const missions = missionsForDate(date);
  const progress = missions.map((mission, i) =>
    Math.min(mission.target, advance(mission, today.progress[i] ?? 0, event)),
  );
  return { ...today, progress };
}

export function isComplete(state: MissionState, date: string, index: number): boolean {
  const mission = missionsForDate(date)[index];
  return (
    mission !== undefined && state.date === date && (state.progress[index] ?? 0) >= mission.target
  );
}

/** Returns the seeds for a finished mission, or `null` when it cannot be claimed (yet). */
export function claimMission(
  state: MissionState,
  date: string,
  index: number,
): { state: MissionState; seeds: number } | null {
  const mission = missionsForDate(date)[index];
  if (!mission || !isComplete(state, date, index) || state.claimed[index]) {
    return null;
  }
  const claimed = state.claimed.map((value, i) => (i === index ? true : value));
  return { state: { ...state, claimed }, seeds: mission.seeds };
}

/** With all three missions claimed, the daily chest can be opened once. */
export function dailyChestReady(state: MissionState, date: string): boolean {
  return state.date === date && !state.chestClaimed && state.claimed.every(Boolean);
}

/** Missions finished but not yet claimed, plus a ready chest, for the badge on the start screen. */
export function missionsToCollect(state: MissionState, date: string): number {
  const ready = missionsForDate(date).filter(
    (_, i) => isComplete(state, date, i) && !state.claimed[i],
  ).length;
  return ready + (dailyChestReady(state, date) ? 1 : 0);
}
