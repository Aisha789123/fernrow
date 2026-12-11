import { canClaim, claimCalendar, dayToClaim } from '../core/calendar';
import { claimMission, dailyChestReady, missionsForDate, missionsToday } from '../core/missions';
import { applyRewards, type Reward, titleFor, XP_PER_MISSION } from '../core/rewards';
import { t } from '../i18n';
import { showLevelUp } from '../ui/chestView';
import { createMissionsScreen, showCalendar } from '../ui/dailyViews';
import { hideOverlay } from '../ui/screens';
import { grantXp, openNextChest } from './celebrations';
import { getSave, nav, overlayHost, show, today, updateSave } from './context';

/** Daily missions and the week-long calendar. */

export function showMissions(): void {
  const date = today();
  const state = missionsToday(getSave().missions, date);
  const overlay = () => overlayHost();
  show(
    createMissionsScreen({
      cards: missionsForDate(date).map((mission, i) => ({
        mission,
        progress: state.progress[i] ?? 0,
        claimed: state.claimed[i] ?? false,
      })),
      chestReady: dailyChestReady(state, date),
      claim: (index) => {
        const claim = claimMission(missionsToday(getSave().missions, date), date, index);
        if (!claim) {
          return;
        }
        updateSave({ missions: claim.state, seeds: getSave().seeds + claim.seeds });
        const gain = grantXp(XP_PER_MISSION);
        if (gain.levelAfter > gain.levelBefore) {
          const level = gain.levelAfter;
          showLevelUp(overlay(), level, titleFor(level), gain.rewards, showMissions);
        } else {
          showMissions();
        }
      },
      openChest: () => {
        updateSave({ missions: { ...getSave().missions, chestClaimed: true } });
        openNextChest(overlay(), showMissions, 'daily');
      },
      back: () => nav.start(),
    }),
  );
}

/** Shows today's calendar tile, once per day, before the start screen is used. */
export function offerCalendar(done: () => void): boolean {
  const save = getSave();
  const date = today();
  if (!canClaim(save.calendar, date)) {
    return false;
  }
  const overlay = overlayHost();
  const day = dayToClaim(save.calendar, date, save.streak.cans);
  showCalendar(overlay, day, null, () => {
    const current = getSave();
    const claim = claimCalendar(current.calendar, date, current.streak.cans);
    if (!claim) {
      hideOverlay(overlay);
      done();
      return;
    }
    const plain = claim.rewards.filter((reward): reward is Reward => reward.kind !== 'chest');
    updateSave({
      ...applyRewards(current, plain),
      calendar: claim.calendar,
      streak: { ...current.streak, cans: claim.cans },
    });
    if (claim.rewards.some((reward) => reward.kind === 'chest')) {
      openNextChest(overlay, done, 'golden');
      return;
    }
    showCalendar(
      overlay,
      claim.claimedDay + 1,
      claim.usedCan ? t('calendarCanUsed') : t('comeBackTomorrow', { day: claim.calendar.day + 1 }),
      () => {
        hideOverlay(overlay);
        done();
      },
    );
    overlay.querySelector('.button-primary')?.replaceChildren(t('continue'));
  });
  return true;
}
