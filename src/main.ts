import { Capacitor } from '@capacitor/core';
import { checkAchievements, showAchievements } from './app/achievementsFlow';
import { openNextChest, waitingChests } from './app/celebrations';
import {
  currentTheme,
  darkQuery,
  getSave,
  nav,
  onStatsChanged,
  overlayHost,
  redrawActive,
  setRoot,
  show,
  today,
  updateSave,
} from './app/context';
import { offerCalendar, showMissions } from './app/dailyFlow';
import { startGame } from './app/gameFlow';
import { showGarden } from './app/gardenFlow';
import { playLevel, showJourney } from './app/levelFlow';
import { setSoundEnabled, startMusic, stopMusic } from './audio';
import { nextLevel } from './core/journey';
import { harvestable } from './core/garden2';
import { goldenChestProgress, levelForXp, titleFor, xpForLevel } from './core/rewards';
import { missionsToCollect, missionsToday } from './core/missions';
import { grantWeeklyCan, streakPlantStage, visibleStreak } from './core/streak';
import { getLanguage, type Language, LANGUAGES, setLanguage, t, translate } from './i18n';
import { LEVELS } from './levels';
import type { Settings } from './storage';
import { applyTheme, type ThemeSetting } from './theme';
import { createSettingsScreen } from './ui/screens';
import { createStartScreen } from './ui/startScreen';

let calendarOffered = false;

function showStart(): void {
  updateSave({ streak: grantWeeklyCan(getSave().streak, today()) });
  checkAchievements();
  const save = getSave();
  const date = today();
  const missions = missionsToday(save.missions, date);
  const streak = visibleStreak(save.streak, date);
  const level = levelForXp(save.xp);
  show(
    createStartScreen(
      {
        journeyLevel: nextLevel(save.journey, LEVELS.length),
        playerLevel: level,
        playerTitle: titleFor(level),
        xpInLevel: save.xp - xpForLevel(level),
        xpForNext: xpForLevel(level + 1) - xpForLevel(level),
        seeds: save.seeds,
        streak,
        streakPlant: streakPlantStage(streak),
        cans: save.streak.cans,
        dailyDone: save.daily?.date === date,
        missionsDone: missions.claimed.filter(Boolean).length,
        missionsToCollect: missionsToCollect(missions, date),
        harvestReady: harvestable(save.garden, Date.now(), date),
        goldenStars: goldenChestProgress(save.journey),
        chestsWaiting: waitingChests().length,
        garden: save.garden,
        theme: currentTheme(),
      },
      {
        journey: () => nav.journey(),
        freePlay: () => nav.game({ kind: 'free' }),
        zen: () => nav.game({ kind: 'zen' }),
        daily: () => nav.game({ kind: 'daily', date: today() }),
        missions: () => showMissions(),
        garden: () => nav.garden(),
        openChest: () => openNextChest(overlayHost(), () => nav.start()),
        settings: () => nav.settings(),
        achievements: () => showAchievements(),
      },
    ),
  );
  if (!calendarOffered && save.tutorialDone) {
    calendarOffered = true;
    offerCalendar(() => nav.start());
  }
}

/** New players start straight in level 1 with a hand that shows how to drag. */
function isNewPlayer(): boolean {
  const save = getSave();
  return !save.tutorialDone && Object.keys(save.journey.stars).length === 0 && save.bestScore === 0;
}

/** Browsers only play sound after the first tap, so the music waits for it. */
let audioUnlocked = false;

function unlockAudio(): void {
  audioUnlocked = true;
  if (getSave().settings.music) {
    startMusic();
  }
}

function applySettings(): void {
  const { settings } = getSave();
  setLanguage(settings.language);
  setSoundEnabled(settings.sound);
  if (!settings.music) {
    stopMusic();
  } else if (audioUnlocked) {
    startMusic();
  }
  applyTheme(currentTheme());
}

function showSettings(): void {
  const change = (settings: Partial<Settings>) => {
    updateSave({ settings: { ...getSave().settings, ...settings } });
    applySettings();
    showSettings();
  };
  const { settings } = getSave();
  const onOff = [
    { value: 'on', label: t('on') },
    { value: 'off', label: t('off') },
  ];
  show(
    createSettingsScreen(
      [
        {
          label: t('sound'),
          options: onOff,
          current: settings.sound ? 'on' : 'off',
          onChange: (value) => change({ sound: value === 'on' }),
        },
        {
          label: t('music'),
          options: onOff,
          current: settings.music ? 'on' : 'off',
          onChange: (value) => change({ music: value === 'on' }),
        },
        {
          label: t('vibration'),
          options: onOff,
          current: settings.vibration ? 'on' : 'off',
          onChange: (value) => change({ vibration: value === 'on' }),
        },
        {
          label: t('theme'),
          options: [
            { value: 'light', label: t('themeLight') },
            { value: 'dark', label: t('themeDark') },
            { value: 'auto', label: t('themeAuto') },
          ],
          current: settings.theme,
          onChange: (value) => change({ theme: value as ThemeSetting }),
        },
        {
          label: t('colorblind'),
          options: onOff,
          current: settings.colorblind ? 'on' : 'off',
          onChange: (value) => change({ colorblind: value === 'on' }),
        },
        {
          label: t('language'),
          options: LANGUAGES.map((value) => ({ value, label: translate(value, 'languageName') })),
          current: getLanguage(),
          onChange: (value) => change({ language: value as Language }),
        },
      ],
      () => nav.start(),
    ),
  );
  document
    .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    ?.focus({ preventScroll: true });
}

Object.assign(nav, {
  start: showStart,
  journey: showJourney,
  level: playLevel,
  game: startGame,
  garden: showGarden,
  settings: showSettings,
});

const root = document.getElementById('app');
if (root) {
  setRoot(root);
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  onStatsChanged(checkAchievements);
  applySettings();
  darkQuery.addEventListener('change', () => {
    applyTheme(currentTheme());
    redrawActive();
  });
  if (isNewPlayer()) {
    playLevel(1, true);
  } else {
    updateSave({ tutorialDone: true });
    nav.start();
  }
}

// The app version already has every file on the device, so only the website needs a service worker.
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
