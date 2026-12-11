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
import { getSave, randomSeed, updateSave } from './context';

const BIG_BLOOM_LEVELS = LEVELS.filter((level) => level.bigBloom).map((level) => level.id);

export function waitingChests(): ChestType[] {
  const save = getSave();
  return chestsWaiting(save.journey, BIG_BLOOM_LEVELS, save.chestsOpened);
}

/** Opens a chest of the given kind, or the first earned journey chest, and shows what was in it. */
export function openNextChest(overlay: HTMLElement, done: () => void, type?: ChestType): void {
  const chest = type ?? waitingChests()[0];
  if (!chest) {
    done();
    return;
  }
  const rewards = openChest(chest, randomSeed());
  const save = getSave();
  const opened =
    chest === 'daily'
      ? save.chestsOpened
      : { ...save.chestsOpened, [chest]: save.chestsOpened[chest] + 1 };
  updateSave({ ...applyRewards(save, rewards), chestsOpened: opened });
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

export function playMoveSounds(state: GameState): void {
  const move = state.lastMove;
  if (!move) {
    return;
  }
  if (move.placedCells.length > 0) {
    playPlop();
  }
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
