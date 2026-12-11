import type { Achievement, AchievementProgress, AchievementTier } from '../core/achievements';
import type { TileKind } from '../core/tiles';
import { formatNumber, t, type TextKey } from '../i18n';
import { tileIcon } from './goalIcons';
import { type IconName, ICONS } from './icons';
import { button, el, progressBar } from './screens';

const TIER_COLORS: Record<AchievementTier, [string, string]> = {
  bronze: ['#E7B48A', '#B9784A'],
  silver: ['#E3E8ED', '#9AA6B1'],
  gold: ['#FFE58A', '#D9A21E'],
};

const TILE_ICONS: readonly string[] = ['flower', 'stone', 'ice', 'weed', 'bee'];

function capitalised(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}

export function achievementName(achievement: Achievement): string {
  return t(`ach${capitalised(achievement.id)}` as TextKey);
}

export function achievementDescription(achievement: Achievement): string {
  return t(`ach${capitalised(achievement.id)}Desc` as TextKey);
}

/** A round medal in the tier's color with the achievement's picture in the middle. */
export function achievementBadge(achievement: Achievement, unlocked: boolean): HTMLElement {
  const [light, dark] = TIER_COLORS[achievement.tier];
  const badge = el('span', {
    class: unlocked ? 'medal' : 'medal medal-locked',
    'aria-hidden': 'true',
  });
  badge.style.setProperty('--medal-light', light);
  badge.style.setProperty('--medal-dark', dark);
  if (TILE_ICONS.includes(achievement.icon)) {
    badge.append(tileIcon(achievement.icon as TileKind, 30));
  } else {
    badge.innerHTML = ICONS[achievement.icon as IconName] ?? ICONS.star;
  }
  return badge;
}

export interface StatLine {
  readonly label: string;
  readonly value: number;
}

export function createAchievementsScreen(
  stats: readonly StatLine[],
  progress: readonly AchievementProgress[],
  back: () => void,
): HTMLElement {
  const done = progress.filter((item) => item.unlocked).length;
  const statList = el(
    'dl',
    { class: 'stat-list' },
    stats.flatMap((line) => [el('dt', {}, [line.label]), el('dd', {}, [formatNumber(line.value)])]),
  );
  const medals = el(
    'ul',
    { class: 'medal-list' },
    progress.map(({ achievement, value, unlocked }) =>
      el('li', { class: unlocked ? 'medal-item' : 'medal-item medal-item-locked' }, [
        achievementBadge(achievement, unlocked),
        el('div', { class: 'medal-text' }, [
          el('strong', {}, [achievementName(achievement)]),
          el('span', {}, [achievementDescription(achievement)]),
          ...(unlocked
            ? []
            : [progressBar(value, achievement.target, achievementName(achievement))]),
        ]),
      ]),
    ),
  );
  return el('main', { class: 'screen achievements-screen' }, [
    el('header', { class: 'hud' }, [
      button(t('back'), back, 'button button-small'),
      el('h1', { class: 'garden-title' }, [t('achievements')]),
      el('div', { class: 'hud-spacer' }),
    ]),
    el('section', { class: 'card-section' }, [el('h2', {}, [t('statistics')]), statList]),
    el('section', { class: 'card-section' }, [
      el('h2', {}, [t('achievements')]),
      el('p', { class: 'tagline' }, [t('achievementsCount', { done, total: progress.length })]),
      medals,
    ]),
  ]);
}

/** A small note that slides in at the top and goes away by itself. */
export function showAchievementToast(achievement: Achievement): void {
  const toast = el('div', { class: 'toast', role: 'status' }, [
    achievementBadge(achievement, true),
    el('div', { class: 'medal-text' }, [
      el('strong', {}, [t('achievementUnlocked')]),
      el('span', {}, [achievementName(achievement)]),
    ]),
  ]);
  document.body.append(toast);
  window.setTimeout(() => toast.classList.add('toast-out'), 3000);
  window.setTimeout(() => toast.remove(), 3500);
}
