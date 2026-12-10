import { createDailyGame, dailyResultFrom, isFirstResultOfDay } from './core/daily';
import { toLocalDateString } from './core/dates';
import { createGame, type GameState, seedsEarned } from './core/game';
import { completeDaily, grantWeeklyCan, visibleStreak } from './core/streak';
import { detectLanguage, formatNumber, getLanguage, setLanguage, streakText, t } from './i18n';
import { loadSave, type SaveData, writeSave } from './storage';
import { applyTheme, resolveTheme, type Theme } from './theme';
import { GameSession } from './ui/gameSession';
import {
  button,
  createGameScreen,
  createStartScreen,
  el,
  type GameScreen,
  hideOverlay,
  showOverlay,
} from './ui/screens';
import { formatShareText, shareText } from './ui/share';

type GameMode = { kind: 'free' } | { kind: 'daily'; date: string };

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

let save: SaveData = loadSave();
let session: GameSession | null = null;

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
  root.replaceChildren(screen);
  window.scrollTo(0, 0);
}

function showStart(root: HTMLElement): void {
  updateSave({ streak: grantWeeklyCan(save.streak, today()) });
  show(
    root,
    createStartScreen(
      {
        streak: visibleStreak(save.streak, today()),
        cans: save.streak.cans,
        dailyDone: save.daily?.date === today(),
      },
      {
        freePlay: () => startGame(root, { kind: 'free' }),
        daily: () => startGame(root, { kind: 'daily', date: today() }),
        garden: () => showGarden(root),
      },
    ),
  );
}

function showGarden(root: HTMLElement): void {
  show(
    root,
    el('main', { class: 'screen garden-screen' }, [
      el('h1', {}, [t('gardenTitle')]),
      el('p', {}, [`${t('seeds')}: ${formatNumber(save.seeds)}`]),
      button(t('back'), () => showStart(root)),
    ]),
  );
}

function startGame(root: HTMLElement, mode: GameMode): void {
  const screen = createGameScreen();
  show(root, screen.root);
  const current = new GameSession(screen, {
    state: mode.kind === 'daily' ? createDailyGame(mode.date) : createGame({ seed: randomSeed() }),
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    appearance: () => ({ theme: currentTheme(), patterns: save.settings.colorblind }),
    reducedMotion: () => reducedMotionQuery.matches,
    onOver: (state) => finishGame(root, screen, mode, state),
  });
  session = current;
  screen.menuButton.addEventListener('click', () => showGameMenu(screen, current));
}

function showGameMenu(screen: GameScreen, current: GameSession): void {
  if (current.getState().status === 'over') {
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
  const isNewBest = state.score > save.bestScore && state.score > 0;
  const earned = seedsEarned(state);
  updateSave({ bestScore: Math.max(save.bestScore, state.score), seeds: save.seeds + earned });
  const seedsLine = t('seedsGained', { seeds: earned });
  const toMenu = { label: t('toMenu'), onClick: () => showStart(root) };

  if (mode.kind === 'free') {
    showOverlay(screen.overlay, {
      title: t('gameOver'),
      highlight: formatNumber(state.score),
      lines: [...(isNewBest ? [t('newBest')] : []), seedsLine],
      buttons: [
        { label: t('playAgain'), primary: true, onClick: () => startGame(root, mode) },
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
  setLanguage(save.settings.language ?? detectLanguage(navigator.languages));
  applyTheme(currentTheme());
  showStart(root);
}
