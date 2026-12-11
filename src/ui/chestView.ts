import type { PowerUp } from '../core/powerups';
import { type ChestType, type DecorationId, type PlayerTitle, type Reward } from '../core/rewards';
import { t, type TextKey } from '../i18n';
import { el, iconElement, POWER_NAME, showOverlay } from './screens';

const CHEST_NAME: Record<ChestType, TextKey> = {
  wooden: 'chestWooden',
  silver: 'chestSilver',
  golden: 'chestGolden',
  daily: 'chestDaily',
};

export const DECORATION_NAME: Record<DecorationId, TextKey> = {
  bench: 'decoBench',
  lantern: 'decoLantern',
  birdhouse: 'decoBirdhouse',
  fountain: 'decoFountain',
  steppingStones: 'decoSteppingStones',
  stoneHedgehog: 'decoStoneHedgehog',
};

export const TITLE_NAME: Record<PlayerTitle, TextKey> = {
  seedling: 'titleSeedling',
  sprout: 'titleSprout',
  gardener: 'titleGardener',
  headGardener: 'titleHeadGardener',
  masterGardener: 'titleMasterGardener',
};

/** Body, band and lid colors for each kind of chest. */
const CHEST_COLORS: Record<ChestType, [body: string, band: string, dark: string]> = {
  wooden: ['#BC8552', '#7C5A3A', '#6B4428'],
  silver: ['#B9C4CE', '#E8EEF3', '#6F7E8A'],
  golden: ['#F5C033', '#FFE58A', '#A9720C'],
  daily: ['#6CC86A', '#F9C846', '#3F8A3F'],
};

export function chestArt(type: ChestType): string {
  const [body, band, dark] = CHEST_COLORS[type];
  return `<svg class="chest-art" viewBox="0 0 120 100" aria-hidden="true">
    <ellipse cx="60" cy="94" rx="44" ry="5" fill="rgba(0,0,0,0.15)"/>
    <g class="chest-body">
      <rect x="16" y="44" width="88" height="46" rx="8" fill="${body}" stroke="${dark}" stroke-width="3"/>
      <rect x="16" y="56" width="88" height="7" fill="${band}" opacity="0.8"/>
      <rect x="28" y="44" width="9" height="46" fill="${band}" opacity="0.8"/>
      <rect x="83" y="44" width="9" height="46" fill="${band}" opacity="0.8"/>
      <rect x="52" y="52" width="16" height="16" rx="3" fill="${band}" stroke="${dark}" stroke-width="2.5"/>
      <circle cx="60" cy="60" r="2.6" fill="${dark}"/>
    </g>
    <g class="chest-lid">
      <path d="M16 46V34c0-10 8-18 18-18h52c10 0 18 8 18 18v12z" fill="${body}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
      <rect x="28" y="16" width="9" height="30" fill="${band}" opacity="0.8"/>
      <rect x="83" y="16" width="9" height="30" fill="${band}" opacity="0.8"/>
    </g>
  </svg>`;
}

function rewardRow(reward: Reward): HTMLElement {
  switch (reward.kind) {
    case 'seeds':
      return el('li', {}, [iconElement('seed'), t('rewardSeeds', { seeds: reward.amount })]);
    case 'powerUp':
      return el('li', {}, [
        iconElement(reward.powerUp),
        t('rewardPowerUp', {
          amount: reward.amount,
          tool: t(POWER_NAME[reward.powerUp as PowerUp]),
        }),
      ]);
    case 'decoration':
      return el('li', {}, [
        iconElement(reward.decoration),
        t('rewardDecoration', { name: t(DECORATION_NAME[reward.decoration]) }),
      ]);
  }
}

function rewardList(rewards: readonly Reward[]): HTMLElement {
  return el('ul', { class: 'reward-list' }, rewards.map(rewardRow));
}

/** The chest shakes, flips open, and the rewards pop out one after another. */
export function showChest(
  overlay: HTMLElement,
  type: ChestType,
  rewards: readonly Reward[],
  playSound: () => void,
  done: () => void,
): void {
  const art = el('div', { class: 'chest' });
  art.innerHTML = chestArt(type);
  window.setTimeout(playSound, 700);
  showOverlay(overlay, {
    title: t(CHEST_NAME[type]),
    extra: el('div', { class: 'chest-stage' }, [art, rewardList(rewards)]),
    buttons: [{ label: t('collect'), primary: true, big: true, onClick: done }],
  });
}

export function showLevelUp(
  overlay: HTMLElement,
  level: number,
  title: PlayerTitle,
  rewards: readonly Reward[],
  done: () => void,
): void {
  const badge = el('div', { class: 'level-badge' }, [String(level)]);
  showOverlay(overlay, {
    title: t('levelUp'),
    lines: [t('nowTitle', { level, title: t(TITLE_NAME[title]) })],
    extra: el('div', { class: 'chest-stage' }, [badge, rewardList(rewards)]),
    buttons: [{ label: t('continue'), primary: true, big: true, onClick: done }],
  });
}
