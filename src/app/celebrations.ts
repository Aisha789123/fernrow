import { playChest, playComboChime, playFanfare, playLineChime, playPlop } from '../audio';
import { lineCount } from '../core/board';
import type { GameState } from '../core/game';
import {
  addXp,
  applyRewards,
  chestsWaiting,
  type ChestType,
  openChest,
  titleFor,
  type XpGain,
} from '../core/rewards';
import { t } from '../i18n';
import { LEVELS } from '../levels';
import { showChest, showLevelUp } from '../ui/chestView';
import type { PanelButton } from '../ui/screens';
import { addStats, getSave, randomSeed, trackMission, updateSave } from './context';

const BIG_BLOOM_LEVELS = LEVELS.filter((level) => level.bigBloom).map((level) => level.id);

export function waitingChests(): ChestType[] {
  const save = getSave();
  return chestsWaiting(save.journey, BIG_BLOOM_LEVELS, save.chestsOpened);
}

/**
 * Opens the first chest earned on the Garden Journey, or a gift chest of the given kind (from the
 * calendar or the missions), which does not count against the journey's chests.
 */
export function openNextChest(overlay: HTMLElement, done: () => void, gift?: ChestType): void {
  const chest = gift ?? waitingChests()[0];
  if (!chest) {
    done();
    return;
  }
  const rewards = openChest(chest, randomSeed());
  const save = getSave();
  const opened =
    gift || chest === 'daily'
      ? save.chestsOpened
      : { ...save.chestsOpened, [chest]: save.chestsOpened[chest] + 1 };
  updateSave({ ...applyRewards(save, rewards), chestsOpened: opened });
  addStats({ chestsOpened: 1 });
  showChest(overlay, chest, rewards, playChest, done);
}

/** Adds XP and the rewards of any player level reached. */
export function grantXp(amount: number): XpGain {
  const save = getSave();
  const gain = addXp(save.xp, amount);
  updateSave({ ...applyRewards(save, gain.rewards), xp: gain.xp });
  return gain;
}

/**
 * Extra buttons on a result screen for celebrations not yet seen. Each one opens its own panel
 * and then calls `again` so the result screen comes back without that button.
 */
export function celebrationButtons(
  overlay: HTMLElement,
  gain: XpGain | null,
  levelUpSeen: boolean,
  includeChests: boolean,
  again: (levelUpSeen: boolean) => void,
): PanelButton[] {
  const buttons: PanelButton[] = [];
  if (gain && gain.levelAfter > gain.levelBefore && !levelUpSeen) {
    buttons.push({
      label: t('levelUp'),
      primary: true,
      onClick: () =>
        showLevelUp(overlay, gain.levelAfter, titleFor(gain.levelAfter), gain.rewards, () =>
          again(true),
        ),
    });
  }
  const chests = includeChests ? waitingChests().length : 0;
  if (chests > 0) {
    buttons.push({
      label: t('openChestCount', { count: chests }),
      primary: buttons.length === 0,
      onClick: () => openNextChest(overlay, () => again(levelUpSeen)),
    });
  }
  return buttons;
}

/** Plays the sounds of a move and counts it toward today's missions. */
export function handleMove(state: GameState): void {
  const move = state.lastMove;
  if (!move) {
    return;
  }
  const lines = lineCount(move.lines);
  if (move.placedCells.length > 0) {
    playPlop();
    trackMission({ kind: 'pieces', count: 1 });
  }
  if (lines > 0) {
    trackMission({ kind: 'lines', count: lines });
    trackMission({ kind: 'combo', value: move.combo });
  }
  if (move.collected.flowers > 0) {
    trackMission({ kind: 'flowers', count: move.collected.flowers });
  }
  addStats({
    piecesPlaced: move.placedCells.length > 0 ? 1 : 0,
    linesCleared: lines,
    bestCombo: lines > 0 ? move.combo : 0,
    perfectClears: move.perfectClear ? 1 : 0,
    flowers: move.collected.flowers,
    stones: move.collected.stones,
    ice: move.collected.ice,
    weeds: move.collected.weeds,
    bees: move.collected.bees,
  });
  if (move.perfectClear) {
    playFanfare();
  }
  if (lines > 0) {
    playLineChime(lines);
    if (move.combo >= 2) {
      playComboChime(move.combo);
    }
  }
}
