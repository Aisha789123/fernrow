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
import {
  createGameScreen,
  type GameScreen,
  hideOverlay,
  type PanelButton,
  POWER_NAME,
} from '../ui/screens';
import { celebrationButtons, grantXp, handleMove, openNextChest } from './celebrations';
import {
  addStats,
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

export function playLevel(id: number, tutorial = false): void {
  const level = getLevel(id);
  if (!level) {
    return;
  }
  const screen = createGameScreen('level');
  show(screen.root);
  addStats({ gamesPlayed: 1 });
  const gardenTheme = () => themeForGarden(currentTheme(), level.garden);
  applyTheme(gardenTheme());
  const levelState = startLevel(level, randomSeed());
  const hand = tutorial ? tutorialHand(screen.boardArea) : null;
  const save = getSave();
  const current = new GameSession(screen, {
    state: levelState.game,
    level: levelState,
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    powerUps: powerUpAccess,
    appearance: () => ({ theme: gardenTheme(), patterns: getSave().settings.colorblind }),
    reducedMotion,
    onMove: (state) => {
      handleMove(state);
      if (hand?.isConnected && state.lastMove?.placedCells.length) {
        hand.remove();
        updateSave({ tutorialDone: true });
      }
    },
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

/** An animated hand that drags from the tray to the board until the first piece is placed. */
function tutorialHand(boardArea: HTMLElement): HTMLElement {
  const hand = document.createElement('div');
  hand.className = 'tutorial';
  hand.innerHTML = `<span class="tutorial-hand" aria-hidden="true">${HAND_ICON}</span><p class="tutorial-hint">${t('tutorialHint')}</p>`;
  boardArea.append(hand);
  return hand;
}

const HAND_ICON =
  '<svg viewBox="0 0 48 48" width="56" height="56"><path d="M18 26V9a4 4 0 0 1 8 0v12l3-1a4 4 0 0 1 4 1l1 1 3-1a4 4 0 0 1 5 3v7c0 7-5 13-12 13h-3c-4 0-7-2-9-5l-6-9a4 4 0 0 1 6-5z" fill="#FFE3C7" stroke="#8C5A32" stroke-width="2.4" stroke-linejoin="round"/></svg>';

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
        extraButtons: [
          ...welcomeGift(screen.overlay, () => render(levelUpSeen, false)),
          ...celebrationButtons(screen.overlay, gain, levelUpSeen, true, (seen) =>
            render(seen, false),
          ),
        ],
        reducedMotion: reducedMotion(),
        playStar,
      },
      next ? () => openLevel(screen.overlay, next.id) : null,
      () => nav.journey(),
    );
  render(false, true);
}

/** A wooden chest as a welcome, once, after the very first level is won. */
function welcomeGift(overlay: HTMLElement, again: () => void): PanelButton[] {
  if (getSave().welcomeGiftOpened) {
    return [];
  }
  return [
    {
      label: t('welcomeGift'),
      primary: true,
      onClick: () => {
        updateSave({ welcomeGiftOpened: true });
        openNextChest(overlay, again, 'wooden');
      },
    },
  ];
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
