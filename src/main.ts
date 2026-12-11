import { Capacitor } from '@capacitor/core';
import { openNextChest, waitingChests } from './app/celebrations';
import {
  currentTheme,
  darkQuery,
  getSave,
  nav,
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
import { setSoundEnabled } from './audio';
import { nextLevel } from './core/journey';
import { goldenChestProgress } from './core/rewards';
import { missionsToCollect, missionsToday } from './core/missions';
import { grantWeeklyCan, streakPlantStage, visibleStreak } from './core/streak';
import { getLanguage, type Language, LANGUAGES, setLanguage, t, translate } from './i18n';
import { LEVELS } from './levels';
import type { Settings } from './storage';
import { applyTheme, type ThemeSetting } from './theme';
import { createSettingsScreen, createStartScreen } from './ui/screens';

function showStart(): void {
  updateSave({ streak: grantWeeklyCan(getSave().streak, today()) });
  const save = getSave();
  const missions = missionsToday(save.missions, today());
  const streak = visibleStreak(save.streak, today());
  show(
    createStartScreen(
      {
        journeyLevel: nextLevel(save.journey, LEVELS.length),
        goldenStars: goldenChestProgress(save.journey),
        chestsWaiting: waitingChests().length,
        missionsDone: missions.claimed.filter(Boolean).length,
        missionsToCollect: missionsToCollect(missions, today()),
        streakPlant: streakPlantStage(streak),
        streak,
        cans: save.streak.cans,
        dailyDone: save.daily?.date === today(),
      },
      {
        journey: () => nav.journey(),
        missions: () => showMissions(),
        openChest: () => openNextChest(overlayHost(), () => nav.start()),
        freePlay: () => nav.game({ kind: 'free' }),
        zen: () => nav.game({ kind: 'zen' }),
        daily: () => nav.game({ kind: 'daily', date: today() }),
        garden: () => nav.garden(),
        settings: () => nav.settings(),
      },
    ),
  );
}

function applySettings(): void {
  const { settings } = getSave();
  setLanguage(settings.language);
  setSoundEnabled(settings.sound);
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
  applySettings();
  darkQuery.addEventListener('change', () => {
    applyTheme(currentTheme());
    redrawActive();
  });
  nav.start();
  offerCalendar(() => nav.start());
}

// The app version already has every file on the device, so only the website needs a service worker.
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
