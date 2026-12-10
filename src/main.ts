import { createGame } from './core/game';
import { detectLanguage, setLanguage } from './i18n';
import { applyTheme, LIGHT_THEME } from './theme';
import { GameRenderer } from './ui/render';
import { createGameScreen } from './ui/screens';

function start(root: HTMLElement): void {
  setLanguage(detectLanguage(navigator.languages));
  applyTheme(LIGHT_THEME);

  const state = createGame({ seed: Math.floor(Math.random() * 2 ** 32) });
  const screen = createGameScreen();
  root.replaceChildren(screen.root);
  const renderer = new GameRenderer(screen.canvas);

  const draw = () => {
    renderer.resize(screen.boardArea.clientWidth);
    renderer.draw(
      {
        state,
        theme: LIGHT_THEME,
        patterns: false,
        drag: null,
        returning: null,
        pickingReplant: false,
      },
      performance.now(),
    );
    screen.setStats({ score: state.score, best: 0, seeds: state.seeds });
  };
  window.addEventListener('resize', draw);
  draw();
}

const root = document.getElementById('app');
if (root) {
  start(root);
}
