import { playStar } from '../audio';
import { seedsEarned } from '../core/game';
import { markIntroSeen, recordStars, winReward } from '../core/journey';
import { addExtraMoves, goalProgress, type LevelState, startLevel, starsFor } from '../core/level';
import { mostPlentiful } from '../core/powerups';
import { xpForLevelWin } from '../core/rewards';
import { t } from '../i18n';
import { GARDENS, getLevel, LEVELS } from '../levels';
import { applyTheme, themeForGarden } from '../theme';
import { GameSession } from '../ui/gameSession';
import {
  createJourneyScreen,
  showLevelLost,
  showLevelStart,
  showLevelWon,
  showTileIntro,
} from '../ui/journeyView';
import { createGameScreen, type GameScreen, hideOverlay, POWER_NAME } from '../ui/screens';
import { celebrationButtons, grantXp, handleMove } from './celebrations';
import {
  currentTheme,
  getSave,
  nav,
  overlayHost,
  powerUpAccess,
  randomSeed,
  reducedMotion,
  setActive,
  show,
  trackMission,
  updateSave,
  vibrate,
} from './context';
import { showGameMenu } from './gameFlow';
import { withGardenBonus } from './gardenFlow';

/** The Garden Journey: the map, a level's cards, playing it, and its result. */
export function showJourney(): void {
  show(
    createJourneyScreen({
      progress: getSave().journey,
      levels: LEVELS,
      gardens: GARDENS,
      back: () => nav.start(),
      openLevel: (id) => openLevel(overlayHost(), id),
    }),
  );
}

/** Shows the explanation card for a new tile first, then the start card of the level. */
export function openLevel(overlay: HTMLElement, id: number): void {
  const level = getLevel(id);
  if (!level) {
    return;
  }
  const startCard = () =>
    showLevelStart(
      overlay,
      level,
      getSave().inventory,
      () => nav.level(id),
      () => hideOverlay(overlay),
    );
  const intro = level.introduces;
  if (intro && !getSave().journey.introsSeen.includes(intro)) {
    showTileIntro(overlay, intro, () => {
      updateSave({ journey: markIntroSeen(getSave().journey, intro) });
      startCard();
    });
    return;
  }
  startCard();
}

export function playLevel(id: number): void {
  const level = getLevel(id);
  if (!level) {
    return;
  }
  const screen = createGameScreen('level');
  show(screen.root);
  const gardenTheme = () => themeForGarden(currentTheme(), level.garden);
  applyTheme(gardenTheme());
  const levelState = startLevel(level, randomSeed());
  const save = getSave();
  const current = new GameSession(screen, {
    state: levelState.game,
    level: levelState,
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    powerUps: powerUpAccess,
    appearance: () => ({ theme: gardenTheme(), patterns: getSave().settings.colorblind }),
    reducedMotion,
    onMove: handleMove,
    vibrate,
    onOver: () => undefined,
    onLevelEnd: (result) => finishLevel(screen, current, result),
  });
  setActive(current, () => {
    applyTheme(gardenTheme());
    current.requestRender();
  });
  screen.menuButton.addEventListener('click', () => showGameMenu(screen, current));
}

function finishLevel(screen: GameScreen, current: GameSession, result: LevelState): void {
  if (result.result === 'won') {
    showWin(screen, result);
  } else {
    showLoss(screen, current, result);
  }
}

function showWin(screen: GameScreen, result: LevelState): void {
  const { level } = result;
  const stars = starsFor(result);
  const bigBloom = Boolean(level.bigBloom);
  const seeds = winReward(stars, bigBloom) + withGardenBonus(seedsEarned(result.game));
  const save = getSave();
  updateSave({ journey: recordStars(save.journey, level.id, stars), seeds: save.seeds + seeds });
  trackMission({ kind: 'levelsWon' });
  const xp = xpForLevelWin(stars, bigBloom);
  const gain = grantXp(xp);
  const next = getLevel(level.id + 1);
  const render = (levelUpSeen: boolean, animate: boolean): void =>
    showLevelWon(
      screen.overlay,
      {
        level,
        stars,
        seeds,
        xp,
        animate,
        extraButtons: celebrationButtons(screen.overlay, gain, levelUpSeen, true, (seen) =>
          render(seen, false),
        ),
        reducedMotion: reducedMotion(),
        playStar,
      },
      next ? () => openLevel(screen.overlay, next.id) : null,
      () => nav.journey(),
    );
  render(false, true);
}

function showLoss(screen: GameScreen, current: GameSession, result: LevelState): void {
  const { level } = result;
  const outOfMoves = result.movesLeft <= 0;
  const tradeIn = mostPlentiful(getSave().inventory);
  const keepSeeds = () =>
    updateSave({ seeds: getSave().seeds + withGardenBonus(seedsEarned(result.game)) });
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
      keepSeeds();
      nav.level(level.id);
    },
    () => {
      keepSeeds();
      nav.journey();
    },
    extraMoves,
  );
}
