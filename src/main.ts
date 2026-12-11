import { Capacitor } from '@capacitor/core';
import {
  playComboChime,
  playFanfare,
  playLineChime,
  playPlop,
  playStar,
  setSoundEnabled,
} from './audio';
import { lineCount } from './core/board';
import { createDailyGame, dailyResultFrom, isFirstResultOfDay } from './core/daily';
import { toLocalDateString } from './core/dates';
import { createGame, type GameState, seedsEarned } from './core/game';
import { addSpecialPlant, grow, plant, type Purchase, SPECIAL_FOR_MILESTONE } from './core/garden';
import { markIntroSeen, nextLevel, recordStars, winReward } from './core/journey';
import { addExtraMoves, goalProgress, type LevelState, startLevel, starsFor } from './core/level';
import { mostPlentiful, type PowerUp, usePowerUp } from './core/powerups';
import { completeDaily, grantWeeklyCan, visibleStreak } from './core/streak';
import {
  formatNumber,
  getLanguage,
  type Language,
  LANGUAGES,
  setLanguage,
  streakText,
  t,
  translate,
} from './i18n';
import { loadSave, type SaveData, type Settings, writeSave } from './storage';
import { GARDENS, getLevel, LEVELS } from './levels';
import { applyTheme, resolveTheme, type Theme, type ThemeSetting, themeForGarden } from './theme';
import { GameSession, type PowerUpAccess } from './ui/gameSession';
import {
  createGameScreen,
  createSettingsScreen,
  createStartScreen,
  type GameScreen,
  hideOverlay,
  POWER_NAME,
  progressBar,
  showOverlay,
} from './ui/screens';
import { createGardenScreen, plantName } from './ui/gardenView';
import {
  createJourneyScreen,
  showLevelLost,
  showLevelStart,
  showLevelWon,
  showTileIntro,
} from './ui/journeyView';
import { formatShareText, shareText } from './ui/share';

type GameMode = { kind: 'free' } | { kind: 'daily'; date: string };

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

let save: SaveData = loadSave();
let session: GameSession | null = null;
/** Redraws the canvas of the current screen, for example when the system theme changes. */
let redraw: () => void = () => undefined;

function updateSave(change: Partial<SaveData>): void {
  save = { ...save, ...change };
  writeSave(save);
}

function today(): string {
  return toLocalDateString(new Date());
}

function currentTheme(): Theme {
  return resolveTheme(save.settings.theme, darkQuery.matches);
}

function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

function show(root: HTMLElement, screen: HTMLElement): void {
  session?.destroy();
  session = null;
  redraw = () => undefined;
  applyTheme(currentTheme());
  root.replaceChildren(screen);
  window.scrollTo(0, 0);
}

function showStart(root: HTMLElement): void {
  updateSave({ streak: grantWeeklyCan(save.streak, today()) });
  show(
    root,
    createStartScreen(
      {
        journeyLevel: nextLevel(save.journey, LEVELS.length),
        streak: visibleStreak(save.streak, today()),
        cans: save.streak.cans,
        dailyDone: save.daily?.date === today(),
      },
      {
        journey: () => showJourney(root),
        freePlay: () => startGame(root, { kind: 'free' }),
        daily: () => startGame(root, { kind: 'daily', date: today() }),
        garden: () => showGarden(root),
        settings: () => showSettings(root),
      },
    ),
  );
}

function showGarden(root: HTMLElement): void {
  const screen = createGardenScreen({
    garden: save.garden,
    seeds: save.seeds,
    theme: currentTheme,
    plant: (index, kind) => applyPurchase(plant(save.garden, save.seeds, index, kind)),
    grow: (index) => applyPurchase(grow(save.garden, save.seeds, index)),
    back: () => showStart(root),
  });
  const applyPurchase = (purchase: Purchase | null) => {
    if (purchase) {
      updateSave({ garden: purchase.garden, seeds: purchase.seeds });
      screen.update(save.garden, save.seeds);
    }
  };
  show(root, screen.root);
  redraw = () => screen.update(save.garden, save.seeds);
  redraw();
}

function showJourney(root: HTMLElement): void {
  const screen = createJourneyScreen({
    progress: save.journey,
    levels: LEVELS,
    gardens: GARDENS,
    back: () => showStart(root),
    openLevel: (id) => openLevel(root, overlayHost(root), id),
  });
  show(root, screen);
}

/** The overlay of the current screen, or a fresh one for screens without their own. */
function overlayHost(root: HTMLElement): HTMLElement {
  const existing = root.querySelector<HTMLElement>(':scope > * > .overlay');
  if (existing) {
    return existing;
  }
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.hidden = true;
  root.firstElementChild?.append(overlay);
  return overlay;
}

/** Shows the explanation card for a new tile first, then the start card of the level. */
function openLevel(root: HTMLElement, overlay: HTMLElement, id: number): void {
  const level = getLevel(id);
  if (!level) {
    return;
  }
  const close = () => hideOverlay(overlay);
  const startCard = () =>
    showLevelStart(overlay, level, save.inventory, () => playLevel(root, id), close);
  const intro = level.introduces;
  if (intro && !save.journey.introsSeen.includes(intro)) {
    showTileIntro(overlay, intro, () => {
      updateSave({ journey: markIntroSeen(save.journey, intro) });
      startCard();
    });
    return;
  }
  startCard();
}

function playLevel(root: HTMLElement, id: number): void {
  const level = getLevel(id);
  if (!level) {
    return;
  }
  const screen = createGameScreen('level');
  show(root, screen.root);
  const gardenTheme = () => themeForGarden(currentTheme(), level.garden);
  applyTheme(gardenTheme());
  const levelState = startLevel(level, randomSeed());
  const current = new GameSession(screen, {
    state: levelState.game,
    level: levelState,
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    powerUps: powerUpAccess,
    appearance: () => ({ theme: gardenTheme(), patterns: save.settings.colorblind }),
    reducedMotion: () => reducedMotionQuery.matches,
    onMove: playMoveSounds,
    vibrate,
    onOver: () => undefined,
    onLevelEnd: (result) => finishLevel(root, screen, current, result),
  });
  session = current;
  redraw = () => {
    applyTheme(gardenTheme());
    current.requestRender();
  };
  screen.menuButton.addEventListener('click', () => showGameMenu(screen, current));
}

function finishLevel(
  root: HTMLElement,
  screen: GameScreen,
  current: GameSession,
  result: LevelState,
): void {
  const { level } = result;
  const toMap = () => showJourney(root);
  const retry = () => playLevel(root, level.id);
  if (result.result === 'won') {
    const stars = starsFor(result);
    const seeds = winReward(stars, Boolean(level.bigBloom)) + seedsEarned(result.game);
    updateSave({ journey: recordStars(save.journey, level.id, stars), seeds: save.seeds + seeds });
    const next = getLevel(level.id + 1);
    showLevelWon(
      screen.overlay,
      { level, stars, seeds, reducedMotion: reducedMotionQuery.matches, playStar },
      next ? () => openLevel(root, screen.overlay, next.id) : null,
      toMap,
    );
    return;
  }
  const outOfMoves = result.movesLeft <= 0;
  const tradeIn = mostPlentiful(save.inventory);
  const extraMoves =
    outOfMoves && !result.extraMovesUsed && tradeIn
      ? [
          {
            label: t('extraMoves', { tool: t(POWER_NAME[tradeIn]) }),
            onClick: () => {
              if (powerUpAccess.spend(tradeIn)) {
                current.continueLevel(addExtraMoves(result));
              }
            },
          },
        ]
      : [];
  showLevelLost(
    screen.overlay,
    level,
    level.goals.map((goal) => goalProgress(result.game, goal)),
    outOfMoves,
    () => {
      updateSave({ seeds: save.seeds + seedsEarned(result.game) });
      retry();
    },
    () => {
      updateSave({ seeds: save.seeds + seedsEarned(result.game) });
      toMap();
    },
    extraMoves,
  );
}

const powerUpAccess: PowerUpAccess = {
  inventory: () => save.inventory,
  spend: (kind: PowerUp) => {
    const inventory = usePowerUp(save.inventory, kind);
    if (inventory) {
      updateSave({ inventory });
    }
    return inventory !== null;
  },
};

function vibrate(pattern: number | number[]): void {
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
  }
}

function applySettings(): void {
  setLanguage(save.settings.language);
  setSoundEnabled(save.settings.sound);
  applyTheme(currentTheme());
}

function showSettings(root: HTMLElement): void {
  const change = (settings: Partial<Settings>) => {
    updateSave({ settings: { ...save.settings, ...settings } });
    applySettings();
    showSettings(root);
  };
  const onOff = [
    { value: 'on', label: t('on') },
    { value: 'off', label: t('off') },
  ];
  const language = getLanguage();
  show(
    root,
    createSettingsScreen(
      [
        {
          label: t('sound'),
          options: onOff,
          current: save.settings.sound ? 'on' : 'off',
          onChange: (value) => change({ sound: value === 'on' }),
        },
        {
          label: t('theme'),
          options: [
            { value: 'light', label: t('themeLight') },
            { value: 'dark', label: t('themeDark') },
            { value: 'auto', label: t('themeAuto') },
          ],
          current: save.settings.theme,
          onChange: (value) => change({ theme: value as ThemeSetting }),
        },
        {
          label: t('colorblind'),
          options: onOff,
          current: save.settings.colorblind ? 'on' : 'off',
          onChange: (value) => change({ colorblind: value === 'on' }),
        },
        {
          label: t('language'),
          options: LANGUAGES.map((value) => ({
            value,
            label: translate(value, 'languageName'),
          })),
          current: language,
          onChange: (value) => change({ language: value as Language }),
        },
      ],
      () => showStart(root),
    ),
  );
  root.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function playMoveSounds(state: GameState): void {
  const move = state.lastMove;
  if (!move) {
    return;
  }
  playPlop();
  if (move.perfectClear) {
    playFanfare();
  }
  const lines = lineCount(move.lines);
  if (lines > 0) {
    playLineChime(lines);
    if (move.combo >= 2) {
      playComboChime(move.combo);
    }
  }
}

function startGame(root: HTMLElement, mode: GameMode): void {
  const screen = createGameScreen();
  show(root, screen.root);
  const current = new GameSession(screen, {
    state: mode.kind === 'daily' ? createDailyGame(mode.date) : createGame({ seed: randomSeed() }),
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    powerUps: mode.kind === 'daily' ? undefined : powerUpAccess,
    appearance: () => ({ theme: currentTheme(), patterns: save.settings.colorblind }),
    reducedMotion: () => reducedMotionQuery.matches,
    onMove: playMoveSounds,
    vibrate,
    onOver: (state) => finishGame(root, screen, mode, state),
  });
  session = current;
  redraw = () => current.requestRender();
  screen.menuButton.addEventListener('click', () => showGameMenu(screen, current));
}

function showGameMenu(screen: GameScreen, current: GameSession): void {
  if (current.isFinished()) {
    return;
  }
  const close = () => hideOverlay(screen.overlay);
  showOverlay(screen.overlay, {
    title: t('menu'),
    buttons: [
      { label: t('resume'), primary: true, onClick: close },
      {
        label: t('endGame'),
        onClick: () => {
          close();
          current.finish();
        },
      },
    ],
  });
}

function finishGame(root: HTMLElement, screen: GameScreen, mode: GameMode, state: GameState) {
  const previousBest = save.bestScore;
  const isNewBest = state.score > previousBest && state.score > 0;
  const earned = seedsEarned(state);
  updateSave({ bestScore: Math.max(save.bestScore, state.score), seeds: save.seeds + earned });
  const seedsLine = t('seedsGained', { seeds: earned });
  const toMenu = { label: t('toMenu'), onClick: () => showStart(root) };

  if (mode.kind === 'free') {
    const missing = previousBest - state.score;
    const bestLine = isNewBest
      ? t('newBest')
      : missing > 0 && missing <= previousBest * 0.25
        ? t('soClose', { points: formatNumber(missing) })
        : missing > 0
          ? t('toYourBest', { points: formatNumber(missing) })
          : null;
    showOverlay(screen.overlay, {
      title: t('gameOver'),
      highlight: formatNumber(state.score),
      lines: [...(bestLine ? [bestLine] : []), seedsLine],
      extra:
        !isNewBest && previousBest > 0
          ? progressBar(state.score, previousBest, t('best'))
          : undefined,
      buttons: [
        { label: t('playAgain'), primary: true, big: true, onClick: () => startGame(root, mode) },
        toMenu,
      ],
    });
    return;
  }

  const lines: string[] = [];
  if (isFirstResultOfDay(save.daily, mode.date)) {
    const completion = completeDaily(save.streak, mode.date);
    updateSave({ streak: completion.streak, daily: dailyResultFrom(state, mode.date) });
    if (completion.usedCan) {
      lines.push(t('canUsed'));
    }
    if (completion.milestone) {
      const special = SPECIAL_FOR_MILESTONE[completion.milestone];
      updateSave({ garden: addSpecialPlant(save.garden, special) });
      lines.push(t('newSpecialPlant', { plant: plantName(special) }));
    }
  } else {
    lines.push(t('dailyAlreadyPlayed'));
  }
  const result = save.daily ?? dailyResultFrom(state, mode.date);
  const streakDays = save.streak.current;

  showOverlay(screen.overlay, {
    title: t('dailyResultTitle'),
    highlight: formatNumber(state.score),
    lines: [
      t('pointsAndLines', { score: formatNumber(state.score), lines: state.linesCleared }),
      streakText(streakDays),
      seedsLine,
      ...lines,
    ],
    buttons: [
      {
        label: t('share'),
        primary: true,
        onClick: (shareButton) => {
          void shareText(formatShareText(result, streakDays, getLanguage())).then((outcome) => {
            if (outcome !== 'shared') {
              shareButton.textContent = outcome === 'copied' ? t('copied') : t('shareFailed');
            }
          });
        },
      },
      toMenu,
    ],
  });
}

const root = document.getElementById('app');
if (root) {
  applySettings();
  darkQuery.addEventListener('change', () => {
    applyTheme(currentTheme());
    redraw();
  });
  showStart(root);
}

// The app version already has every file on the device, so only the website needs a service worker.
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
