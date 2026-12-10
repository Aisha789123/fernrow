import { createGame, type GameState, seedsEarned } from './core/game';
import { detectLanguage, formatNumber, setLanguage, t } from './i18n';
import { applyTheme, LIGHT_THEME } from './theme';
import { GameSession } from './ui/gameSession';
import { createGameScreen, hideOverlay, showOverlay } from './ui/screens';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let bestScore = 0;
let seeds = 0;
let session: GameSession | null = null;

function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

function startFreePlay(root: HTMLElement): void {
  session?.destroy();
  const screen = createGameScreen();
  root.replaceChildren(screen.root);
  session = new GameSession(screen, {
    state: createGame({ seed: randomSeed() }),
    bestScore,
    savedSeeds: seeds,
    appearance: () => ({ theme: LIGHT_THEME, patterns: false }),
    reducedMotion: () => reducedMotionQuery.matches,
    onOver: (state) => showGameOver(root, screen.overlay, state),
  });
}

function showGameOver(root: HTMLElement, overlay: HTMLElement, state: GameState): void {
  const isNewBest = state.score > bestScore;
  const earned = seedsEarned(state);
  bestScore = Math.max(bestScore, state.score);
  seeds += earned;
  showOverlay(overlay, {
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
          hideOverlay(overlay);
          startFreePlay(root);
        },
      },
    ],
  });
}

const root = document.getElementById('app');
if (root) {
  setLanguage(detectLanguage(navigator.languages));
  applyTheme(LIGHT_THEME);
  startFreePlay(root);
}
