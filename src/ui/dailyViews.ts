import { CALENDAR_DAYS, CALENDAR_REWARDS, type CalendarReward } from '../core/calendar';
import type { Mission, MissionKind } from '../core/missions';
import type { StreakPlantStage } from '../core/streak';
import { formatNumber, t, type TextKey } from '../i18n';
import { tileIcon } from './goalIcons';
import { type IconName } from './icons';
import { button, el, iconElement, progressBar, showOverlay } from './screens';

const MISSION_TEXT: Record<MissionKind, TextKey> = {
  lines: 'missionLines',
  combo: 'missionCombo',
  flowers: 'missionFlowers',
  levelsWon: 'missionLevelsWon',
  powerUps: 'missionPowerUps',
  classicScore: 'missionClassicScore',
  pieces: 'missionPieces',
  daily: 'missionDaily',
};

const MISSION_ICON: Record<MissionKind, IconName> = {
  lines: 'lines',
  combo: 'flame',
  flowers: 'star',
  levelsWon: 'map',
  powerUps: 'shovel',
  classicScore: 'star',
  pieces: 'replant',
  daily: 'wateringCan',
};

export function missionText(mission: Mission): string {
  return t(MISSION_TEXT[mission.kind], { target: formatNumber(mission.target) });
}

export interface MissionCard {
  readonly mission: Mission;
  readonly progress: number;
  readonly claimed: boolean;
}

export interface MissionsScreenOptions {
  readonly cards: readonly MissionCard[];
  readonly chestReady: boolean;
  readonly claim: (index: number) => void;
  readonly openChest: () => void;
  readonly back: () => void;
}

export function createMissionsScreen(options: MissionsScreenOptions): HTMLElement {
  const done = options.cards.filter((card) => card.claimed).length;
  const cards = options.cards.map((card, index) => {
    const complete = card.progress >= card.mission.target;
    const action = card.claimed
      ? el('span', { class: 'mission-done', 'aria-label': t('claim') }, ['✓'])
      : button(
          complete
            ? t('claim')
            : `${formatNumber(card.progress)}/${formatNumber(card.mission.target)}`,
          () => options.claim(index),
          complete ? 'button button-primary button-small' : 'button button-small',
        );
    if (action instanceof HTMLButtonElement) {
      action.disabled = !complete;
    }
    const icon =
      card.mission.kind === 'flowers'
        ? tileIcon('flower', 32)
        : iconElement(MISSION_ICON[card.mission.kind]);
    return el('li', { class: card.claimed ? 'mission mission-claimed' : 'mission' }, [
      icon,
      el('div', { class: 'mission-body' }, [
        el('span', { class: 'mission-title' }, [missionText(card.mission)]),
        progressBar(card.progress, card.mission.target, missionText(card.mission)),
        el('span', { class: 'mission-reward' }, [t('rewardSeeds', { seeds: card.mission.seeds })]),
      ]),
      action,
    ]);
  });
  const chestButton = button(
    t('openDailyChest'),
    options.openChest,
    'button button-primary button-big',
  );
  chestButton.hidden = !options.chestReady;
  return el('main', { class: 'screen missions-screen' }, [
    el('header', { class: 'hud' }, [
      button(t('back'), options.back, 'button button-small'),
      el('h1', { class: 'garden-title' }, [t('dailyMissions')]),
      el('div', { class: 'hud-spacer' }),
    ]),
    el('p', { class: 'tagline' }, [t('missionsDone', { done }), ' · ', t('missionsReset')]),
    el('ul', { class: 'mission-list' }, cards),
    chestButton,
  ]);
}

function calendarRewardIcon(reward: CalendarReward): HTMLElement {
  switch (reward.kind) {
    case 'chest':
      return iconElement('chest');
    case 'seeds':
      return iconElement('seed');
    case 'powerUp':
      return iconElement(reward.powerUp);
    case 'decoration':
      return iconElement(reward.decoration);
  }
}

function calendarRewardLabel(reward: CalendarReward): string {
  switch (reward.kind) {
    case 'seeds':
      return `+${reward.amount}`;
    case 'powerUp':
      return `×${reward.amount}`;
    default:
      return '';
  }
}

/** Seven tiles for the week, with today's tile lit up and the earlier ones ticked off. */
export function showCalendar(
  overlay: HTMLElement,
  today: number,
  note: string | null,
  claim: () => void,
): void {
  const tiles = Array.from({ length: CALENDAR_DAYS }, (_, day) => {
    const rewards = CALENDAR_REWARDS[day] ?? [];
    const classes = ['calendar-day'];
    if (day < today) {
      classes.push('calendar-past');
    }
    if (day === today) {
      classes.push('calendar-today');
    }
    if (day === CALENDAR_DAYS - 1) {
      classes.push('calendar-big');
    }
    return el('li', { class: classes.join(' ') }, [
      el('span', { class: 'calendar-label' }, [t('calendarDay', { day: day + 1 })]),
      el(
        'span',
        { class: 'calendar-icons' },
        rewards.map((reward) =>
          el('span', {}, [calendarRewardIcon(reward), calendarRewardLabel(reward)]),
        ),
      ),
    ]);
  });
  showOverlay(overlay, {
    title: t('dailyRewards'),
    lines: note ? [note] : [],
    extra: el('ol', { class: 'calendar' }, tiles),
    buttons: [{ label: t('claim'), primary: true, big: true, onClick: claim }],
  });
}

const PLANT_ART: Record<StreakPlantStage, string> = {
  seed: '<ellipse cx="16" cy="25" rx="9" ry="3" fill="#9B7452"/><ellipse cx="16" cy="22" rx="3" ry="2.2" fill="#C8955A"/>',
  sprout:
    '<ellipse cx="16" cy="25" rx="9" ry="3" fill="#9B7452"/><path d="M16 24v-7" stroke="#5DAE5B" stroke-width="2" stroke-linecap="round"/><ellipse cx="13" cy="16" rx="3.5" ry="2" fill="#6CC86A" transform="rotate(-25 13 16)"/>',
  leaves:
    '<ellipse cx="16" cy="25" rx="9" ry="3" fill="#9B7452"/><path d="M16 24V11" stroke="#5DAE5B" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="15" rx="4.5" ry="2.3" fill="#6CC86A" transform="rotate(-25 12 15)"/><ellipse cx="20" cy="12" rx="4.5" ry="2.3" fill="#6CC86A" transform="rotate(25 20 12)"/>',
  bud: '<ellipse cx="16" cy="25" rx="9" ry="3" fill="#9B7452"/><path d="M16 24V9" stroke="#5DAE5B" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="17" rx="4.5" ry="2.3" fill="#6CC86A" transform="rotate(-25 12 17)"/><ellipse cx="20" cy="14" rx="4.5" ry="2.3" fill="#6CC86A" transform="rotate(25 20 14)"/><ellipse cx="16" cy="7" rx="3" ry="4" fill="#F27BA5"/>',
  bloom:
    '<ellipse cx="16" cy="25" rx="9" ry="3" fill="#9B7452"/><path d="M16 24V11" stroke="#5DAE5B" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="18" rx="4.5" ry="2.3" fill="#6CC86A" transform="rotate(-25 12 18)"/><ellipse cx="20" cy="15" rx="4.5" ry="2.3" fill="#6CC86A" transform="rotate(25 20 15)"/><g fill="#F27BA5"><circle cx="16" cy="3.5" r="3"/><circle cx="20" cy="7" r="3"/><circle cx="12" cy="7" r="3"/><circle cx="18.5" cy="11" r="3"/><circle cx="13.5" cy="11" r="3"/></g><circle cx="16" cy="7.5" r="2.4" fill="#F9C846"/>',
};

export function streakPlant(stage: StreakPlantStage): HTMLElement {
  const holder = el('span', { class: 'streak-plant icon' });
  holder.innerHTML = `<svg viewBox="0 0 32 28" width="30" height="27" aria-hidden="true">${PLANT_ART[stage]}</svg>`;
  return holder;
}
