import { toLocalDateString } from '../core/dates';
import { recordStats, type Stats } from '../core/achievements';
import { type MissionEvent, recordEvent } from '../core/missions';
import { type PowerUp, usePowerUp } from '../core/powerups';
import { loadSave, type SaveData, writeSave } from '../storage';
import { applyTheme, resolveTheme, type Theme } from '../theme';
import type { GameSession, PowerUpAccess } from '../ui/gameSession';

/** Shared app state: the save, the active screen and small helpers every flow needs. */

export type GameMode =
  | { readonly kind: 'free' }
  | { readonly kind: 'zen' }
  | { readonly kind: 'daily'; readonly date: string };

/** Moves between screens; `main.ts` fills these in, so flows can reach each other. */
export interface Navigation {
  start(): void;
  journey(): void;
  level(id: number): void;
  game(mode: GameMode): void;
  garden(): void;
  settings(): void;
}

export const nav: Navigation = {
  start: () => undefined,
  journey: () => undefined,
  level: () => undefined,
  game: () => undefined,
  garden: () => undefined,
  settings: () => undefined,
};

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
export const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

let save: SaveData = loadSave();
let session: GameSession | null = null;
let redraw: () => void = () => undefined;
let root: HTMLElement | null = null;
/** Run when the current screen is replaced, for example to stop its music. */
let leaveScreen: () => void = () => undefined;

export function onLeave(cleanup: () => void): void {
  leaveScreen = cleanup;
}

export function setRoot(element: HTMLElement): void {
  root = element;
}

export function getSave(): SaveData {
  return save;
}

export function updateSave(change: Partial<SaveData>): void {
  save = { ...save, ...change };
  writeSave(save);
}

export function today(): string {
  return toLocalDateString(new Date());
}

export function currentTheme(): Theme {
  return resolveTheme(save.settings.theme, darkQuery.matches);
}

export function reducedMotion(): boolean {
  return reducedMotionQuery.matches;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
  }
}

/** Replaces the current screen, closing any game that was running on it. */
export function show(screen: HTMLElement): void {
  session?.destroy();
  session = null;
  leaveScreen();
  leaveScreen = () => undefined;
  redraw = () => undefined;
  applyTheme(currentTheme());
  root?.replaceChildren(screen);
  window.scrollTo(0, 0);
}

/** Registers the game running on the current screen and how to redraw it. */
export function setActive(active: GameSession | null, redrawScreen: () => void): void {
  session = active;
  redraw = redrawScreen;
}

export function redrawActive(): void {
  redraw();
}

/** The overlay of the current screen, or a fresh one for screens without their own. */
export function overlayHost(): HTMLElement {
  const existing = root?.querySelector<HTMLElement>(':scope > * > .overlay');
  if (existing) {
    return existing;
  }
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.hidden = true;
  root?.firstElementChild?.append(overlay);
  return overlay;
}

/** Run after statistics change, so achievements can be checked; `main.ts` sets it. */
let statsChanged: () => void = () => undefined;

export function onStatsChanged(listener: () => void): void {
  statsChanged = listener;
}

export function addStats(change: Partial<Stats>): void {
  updateSave({ stats: recordStats(save.stats, change) });
  statsChanged();
}

/** Moves today's missions forward with something that happened while playing. */
export function trackMission(event: MissionEvent): void {
  updateSave({ missions: recordEvent(save.missions, today(), event) });
}

export const powerUpAccess: PowerUpAccess = {
  inventory: () => save.inventory,
  spend: (kind: PowerUp) => {
    const inventory = usePowerUp(save.inventory, kind);
    if (inventory) {
      updateSave({ inventory });
      trackMission({ kind: 'powerUps' });
      addStats({ powerUpsUsed: 1 });
    }
    return inventory !== null;
  },
};
