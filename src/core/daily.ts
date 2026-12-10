import { createGame, type GameState } from './game';
import { hashString } from './rng';

export const DAILY_PIECE_LIMIT = 45;

export interface DailyResult {
  readonly date: string;
  readonly score: number;
  readonly lines: number;
}

export function dailySeed(date: string): number {
  return hashString(`fernrow-${date}`);
}

export function createDailyGame(date: string): GameState {
  return createGame({ seed: dailySeed(date), pieceLimit: DAILY_PIECE_LIMIT, smartDealing: false });
}

/** Only the first finished daily puzzle of a day counts; later games are just for fun. */
export function isFirstResultOfDay(previous: DailyResult | null, date: string): boolean {
  return previous?.date !== date;
}

export function dailyResultFrom(state: GameState, date: string): DailyResult {
  return { date, score: state.score, lines: state.linesCleared };
}
