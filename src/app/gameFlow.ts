import { createDailyGame, dailyResultFrom, isFirstResultOfDay } from '../core/daily';
import { createGame, type GameState, seedsEarned } from '../core/game';
import { SPECIAL_FOR_MILESTONE } from '../core/garden';
import { addSpecial } from '../core/garden2';
import { type XpGain, xpForClassic } from '../core/rewards';
import { CLASSIC_MILESTONE } from '../core/scoring';
import { startMusic, stopMusic } from '../audio';
import { completeDaily } from '../core/streak';
import { formatNumber, getLanguage, streakText, t } from '../i18n';
import { plantName } from '../ui/gardenView';
import { GameSession } from '../ui/gameSession';
import {
  createGameScreen,
  type GameScreen,
  hideOverlay,
  type PanelButton,
  progressBar,
  showOverlay,
} from '../ui/screens';
import { formatShareText, shareText } from '../ui/share';
import { celebrationButtons, grantXp, handleMove } from './celebrations';
import { withGardenBonus } from './gardenFlow';
import {
  currentTheme,
  type GameMode,
  getSave,
  addStats,
  nav,
  onLeave,
  powerUpAccess,
  randomSeed,
  reducedMotion,
  setActive,
  show,
  trackMission,
  updateSave,
  vibrate,
} from './context';

/** Classic and the Daily Puzzle: one endless board, a score and a result screen. */
export function startGame(mode: GameMode): void {
  const save = getSave();
  const screen = createGameScreen(mode.kind === 'zen' ? 'zen' : 'score');
  show(screen.root);
  addStats({ gamesPlayed: 1 });
  if (mode.kind === 'zen') {
    startMusic();
    onLeave(stopMusic);
  }
  const current = new GameSession(screen, {
    state: createModeGame(mode),
    bestScore: save.bestScore,
    savedSeeds: save.seeds,
    powerUps: mode.kind === 'daily' ? undefined : powerUpAccess,
    appearance: () => ({ theme: currentTheme(), patterns: getSave().settings.colorblind }),
    reducedMotion,
    onMove: handleMove,
    vibrate,
    onOver: (state) => finishGame(screen, mode, state),
  });
  setActive(current, () => current.requestRender());
  screen.menuButton.addEventListener('click', () => showGameMenu(screen, current));
}

/** Classic sprinkles a few special tiles into its pieces and rewards every 1,000 points. */
const CLASSIC_TILES = { flower: 0.05, goldenSeed: 0.04, bee: 0 };

function createModeGame(mode: GameMode): GameState {
  switch (mode.kind) {
    case 'daily':
      return createDailyGame(mode.date);
    case 'zen':
      return createGame({ seed: randomSeed(), zen: true });
    case 'free':
      return createGame({
        seed: randomSeed(),
        tileChances: CLASSIC_TILES,
        milestoneStep: CLASSIC_MILESTONE,
      });
  }
}

export function showGameMenu(screen: GameScreen, current: GameSession): void {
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

interface ClassicResult {
  readonly state: GameState;
  readonly previousBest: number;
  readonly isNewBest: boolean;
  readonly seedsLine: string;
  readonly xp: number;
  readonly gain: XpGain;
}

function finishGame(screen: GameScreen, mode: GameMode, state: GameState): void {
  const save = getSave();
  const previousBest = save.bestScore;
  const counts = mode.kind !== 'zen';
  const isNewBest = counts && state.score > previousBest && state.score > 0;
  const earned = withGardenBonus(seedsEarned(state));
  updateSave({
    bestScore: counts ? Math.max(previousBest, state.score) : previousBest,
    seeds: save.seeds + earned,
  });
  const seedsLine = t('seedsGained', { seeds: earned });
  if (mode.kind !== 'zen') {
    trackMission(
      mode.kind === 'free' ? { kind: 'classicScore', score: state.score } : { kind: 'daily' },
    );
  }
  const xp = xpForClassic(state.score);
  const gain = grantXp(xp);
  if (mode.kind === 'zen') {
    showZenResult(screen, seedsLine, xp, gain, false);
  } else if (mode.kind === 'free') {
    showClassicResult(screen, mode, { state, previousBest, isNewBest, seedsLine, xp, gain }, false);
  } else {
    showDailyResult(screen, mode.date, state, [seedsLine, t('xpGained', { xp })], gain);
  }
}

function showZenResult(
  screen: GameScreen,
  seedsLine: string,
  xp: number,
  gain: XpGain,
  levelUpSeen: boolean,
): void {
  showOverlay(screen.overlay, {
    title: t('zenDone'),
    lines: [seedsLine, t('xpGained', { xp })],
    buttons: [
      ...celebrationButtons(screen.overlay, gain, levelUpSeen, false, (seen) =>
        showZenResult(screen, seedsLine, xp, gain, seen),
      ),
      { label: t('playAgain'), primary: true, big: true, onClick: () => nav.game({ kind: 'zen' }) },
      { label: t('toMenu'), onClick: () => nav.start() },
    ],
  });
}

function bestScoreLine(result: ClassicResult): string | null {
  if (result.isNewBest) {
    return t('newBest');
  }
  const missing = result.previousBest - result.state.score;
  if (missing <= 0) {
    return null;
  }
  return missing <= result.previousBest * 0.25
    ? t('soClose', { points: formatNumber(missing) })
    : t('toYourBest', { points: formatNumber(missing) });
}

function showClassicResult(
  screen: GameScreen,
  mode: GameMode,
  result: ClassicResult,
  levelUpSeen: boolean,
): void {
  const { state, previousBest, isNewBest } = result;
  const bestLine = bestScoreLine(result);
  showOverlay(screen.overlay, {
    title: t('gameOver'),
    highlight: formatNumber(state.score),
    lines: [...(bestLine ? [bestLine] : []), result.seedsLine, t('xpGained', { xp: result.xp })],
    extra:
      !isNewBest && previousBest > 0
        ? progressBar(state.score, previousBest, t('best'))
        : undefined,
    buttons: [
      ...celebrationButtons(screen.overlay, result.gain, levelUpSeen, false, (seen) =>
        showClassicResult(screen, mode, result, seen),
      ),
      { label: t('playAgain'), primary: true, big: true, onClick: () => nav.game(mode) },
      { label: t('toMenu'), onClick: () => nav.start() },
    ],
  });
}

function recordDaily(date: string, state: GameState): string[] {
  const save = getSave();
  if (!isFirstResultOfDay(save.daily, date)) {
    return [t('dailyAlreadyPlayed')];
  }
  const lines: string[] = [];
  const completion = completeDaily(save.streak, date);
  updateSave({ streak: completion.streak, daily: dailyResultFrom(state, date) });
  if (completion.usedCan) {
    lines.push(t('canUsed'));
  }
  if (completion.milestone) {
    const special = SPECIAL_FOR_MILESTONE[completion.milestone];
    updateSave({ garden: addSpecial(getSave().garden, special) });
    lines.push(t('newSpecialPlant', { plant: plantName(special) }));
  }
  return lines;
}

function showDailyResult(
  screen: GameScreen,
  date: string,
  state: GameState,
  rewardLines: readonly string[],
  gain: XpGain,
): void {
  const notes = recordDaily(date, state);
  const save = getSave();
  const result = save.daily ?? dailyResultFrom(state, date);
  const streakDays = save.streak.current;
  const share: PanelButton = {
    label: t('share'),
    primary: true,
    onClick: (shareButton) => {
      void shareText(formatShareText(result, streakDays, getLanguage())).then((outcome) => {
        if (outcome !== 'shared') {
          shareButton.textContent = outcome === 'copied' ? t('copied') : t('shareFailed');
        }
      });
    },
  };
  const render = (levelUpSeen: boolean): void =>
    showOverlay(screen.overlay, {
      title: t('dailyResultTitle'),
      highlight: formatNumber(state.score),
      lines: [
        t('pointsAndLines', { score: formatNumber(state.score), lines: state.linesCleared }),
        streakText(streakDays),
        ...rewardLines,
        ...notes,
      ],
      buttons: [
        ...celebrationButtons(screen.overlay, gain, levelUpSeen, false, render),
        share,
        { label: t('toMenu'), onClick: () => nav.start() },
      ],
    });
  render(false);
}
