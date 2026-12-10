import { createGame, type GameState, seedsEarned } from './core/game';
import { detectLanguage, formatNumber, setLanguage, t } from './i18n';
import { loadSave, type SaveData, writeSave } from './storage';
import { applyTheme, resolveTheme, type Theme } from './theme';
import { GameSession } from './ui/gameSession';
import { createGameScreen, type GameScreen, hideOverlay, showOverlay } from './ui/screens';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

let save: SaveData = loadSave();
let session: GameSession | null = null;

function updateSave(change: Partial<SaveData>): void {
  save = { ...save, ...change };
  writeSave(save);
}

function currentTheme(): Theme {
  return resolveTheme(save.settings.theme, darkQuery.matches);
}

function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

function startFreePlay(root: HTMLElement): void {
  session?.destroy();
  const screen = createGameScreen();
  root.replaceChildren(screen.root);
  const current = new GameSession(screen, {
    state: createGame({ seed: randomSeed() }),
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    appearance: () => ({ theme: currentTheme(), patterns: save.settings.colorblind }),
    reducedMotion: () => reducedMotionQuery.matches,
    onOver: (state) => showGameOver(root, screen, state),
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

function showGameOver(root: HTMLElement, screen: GameScreen, state: GameState): void {
  const isNewBest = state.score > save.bestScore;
  const earned = seedsEarned(state);
  updateSave({ bestScore: Math.max(save.bestScore, state.score), seeds: save.seeds + earned });
  showOverlay(screen.overlay, {
    title: t('gameOver'),
    highlight: formatNumber(state.score),
    lines: [
      ...(isNewBest && state.score > 0 ? [t('newBest')] : []),
      t('seedsGained', { seeds: earned }),
    ],
    buttons: [
      {
        label: t('playAgain'),
        primary: true,
        onClick: () => {
          hideOverlay(screen.overlay);
          startFreePlay(root);
        },
      },
    ],
  });
}

const root = document.getElementById('app');
if (root) {
  setLanguage(save.settings.language ?? detectLanguage(navigator.languages));
  applyTheme(currentTheme());
  startFreePlay(root);
}
