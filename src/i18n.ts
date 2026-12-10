export type Language = 'en' | 'nl';

/** English is the default; Dutch can be chosen in the settings. */
export const DEFAULT_LANGUAGE: Language = 'en';
export const LANGUAGES: readonly Language[] = ['en', 'nl'];

const en = {
  tagline: 'A calm block puzzle with a garden of your own.',
  score: 'Score',
  best: 'Best',
  seeds: 'Seeds',
  menu: 'Menu',
  board: 'Game board; drag a piece from the tray onto the grid',
  playFree: 'Classic',
  daily: 'Daily Puzzle',
  garden: 'My Garden',
  settings: 'Settings',
  streakDays: 'Streak: {days} days',
  streakOneDay: 'Streak: 1 day',
  wateringCans: 'Watering cans: {cans}',
  dailyDone: 'Played today',
  canUsed: 'A watering can kept your streak alive.',
  gameOver: 'Game over',
  newBest: 'New best score!',
  seedsGained: '+{seeds} seeds',
  playAgain: 'Play again',
  toMenu: 'Back to menu',
  resume: 'Keep playing',
  endGame: 'End game',
  replant: 'Replant',
  replantPick: 'Tap the piece you want to replant',
  cancel: 'Cancel',
  stuckTitle: 'Nothing fits',
  stuckText: 'You can still replant one piece.',
  combo: 'Combo x{combo}',
  comboLabel: 'Combo',
  praiseNice: 'Nice!',
  praiseGreat: 'Great!',
  praiseBlooming: 'Blooming!',
  praisePerfect: 'Perfect Garden!',
  soClose: 'So close! Only {points} points to your best',
  toYourBest: '{points} points to your best',
  dailyResultTitle: 'Daily Puzzle done',
  dailyAlreadyPlayed: 'Your result for today is already in. This one was just for fun.',
  pointsAndLines: '{score} points · {lines} lines',
  share: 'Share',
  copied: 'Copied!',
  shareFailed: 'Could not share',
  shareHeader: 'Fernrow Daily Puzzle {date}',
  gardenTitle: 'My Garden',
  specialPlants: 'Special plants',
  choosePlant: 'Choose a plant',
  plantFor: 'Plant for {cost} seeds',
  growFor: 'Grow for {cost} seeds',
  inBloom: 'This plant is in bloom',
  notEnoughSeeds: 'Not enough seeds',
  emptyPlot: 'Empty plot',
  stageSeed: 'seed',
  stageSprout: 'sprout',
  stageBloom: 'in bloom',
  plantFern: 'Fern',
  plantTulip: 'Tulip',
  plantSunflower: 'Sunflower',
  plantLavender: 'Lavender',
  plantTree: 'Little tree',
  plantGoldenFern: 'Golden fern',
  plantCherryTree: 'Cherry tree',
  plantMoonflower: 'Moonflower',
  plantOldOak: 'Old oak',
  newSpecialPlant: 'New special plant: {plant}!',
  close: 'Close',
  back: 'Back',
  sound: 'Sound',
  on: 'On',
  off: 'Off',
  theme: 'Theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeAuto: 'Automatic',
  colorblind: 'Colorblind mode',
  language: 'Language',
  languageName: 'English',
};

export type TextKey = keyof typeof en;

const nl: Record<TextKey, string> = {
  tagline: 'Een rustige blokpuzzel met een eigen tuin.',
  score: 'Score',
  best: 'Beste',
  seeds: 'Zaadjes',
  menu: 'Menu',
  board: 'Speelveld met blokjes; sleep een blokje uit de bak naar het raster',
  playFree: 'Klassiek',
  daily: 'Dagpuzzel',
  garden: 'Mijn tuin',
  settings: 'Instellingen',
  streakDays: 'Streak: {days} dagen',
  streakOneDay: 'Streak: 1 dag',
  wateringCans: 'Gieters: {cans}',
  dailyDone: 'Vandaag gespeeld',
  canUsed: 'Een gieter hield je streak in leven.',
  gameOver: 'Potje voorbij',
  newBest: 'Nieuwe beste score!',
  seedsGained: '+{seeds} zaadjes',
  playAgain: 'Nog een keer',
  toMenu: 'Naar het menu',
  resume: 'Verder spelen',
  endGame: 'Potje stoppen',
  replant: 'Verplanten',
  replantPick: 'Tik op het blokje dat je wilt verplanten',
  cancel: 'Annuleren',
  stuckTitle: 'Er past niets meer',
  stuckText: 'Je mag nog één keer een blokje verplanten.',
  combo: 'Combo x{combo}',
  comboLabel: 'Combo',
  praiseNice: 'Mooi!',
  praiseGreat: 'Geweldig!',
  praiseBlooming: 'In volle bloei!',
  praisePerfect: 'Perfecte tuin!',
  soClose: 'Bijna! Nog maar {points} punten tot je beste score',
  toYourBest: 'Nog {points} punten tot je beste score',
  dailyResultTitle: 'Dagpuzzel klaar',
  dailyAlreadyPlayed: 'Je uitslag van vandaag staat al vast. Dit potje was voor de lol.',
  pointsAndLines: '{score} punten · {lines} rijen',
  share: 'Delen',
  copied: 'Gekopieerd!',
  shareFailed: 'Delen lukte niet',
  shareHeader: 'Fernrow dagpuzzel {date}',
  gardenTitle: 'Mijn tuin',
  specialPlants: 'Bijzondere planten',
  choosePlant: 'Kies een plant',
  plantFor: 'Planten voor {cost} zaadjes',
  growFor: 'Laten groeien voor {cost} zaadjes',
  inBloom: 'Deze plant staat in bloei',
  notEnoughSeeds: 'Te weinig zaadjes',
  emptyPlot: 'Leeg plekje',
  stageSeed: 'zaadje',
  stageSprout: 'kiempje',
  stageBloom: 'in bloei',
  plantFern: 'Varen',
  plantTulip: 'Tulp',
  plantSunflower: 'Zonnebloem',
  plantLavender: 'Lavendel',
  plantTree: 'Klein boompje',
  plantGoldenFern: 'Gouden varen',
  plantCherryTree: 'Kersenboompje',
  plantMoonflower: 'Maanbloem',
  plantOldOak: 'Oude eik',
  newSpecialPlant: 'Nieuwe bijzondere plant: {plant}!',
  close: 'Sluiten',
  back: 'Terug',
  sound: 'Geluid',
  on: 'Aan',
  off: 'Uit',
  theme: 'Thema',
  themeLight: 'Licht',
  themeDark: 'Donker',
  themeAuto: 'Automatisch',
  colorblind: 'Kleurenblind-stand',
  language: 'Taal',
  languageName: 'Nederlands',
};

const dictionaries: Record<Language, Record<TextKey, string>> = { nl, en };

let current: Language = DEFAULT_LANGUAGE;

export function setLanguage(language: Language): void {
  current = language;
  document.documentElement.lang = language;
}

export function getLanguage(): Language {
  return current;
}

export function translate(
  language: Language,
  key: TextKey,
  params: Record<string, string | number> = {},
): string {
  return dictionaries[language][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function t(key: TextKey, params?: Record<string, string | number>): string {
  return translate(current, key, params);
}

export function formatNumber(value: number, language: Language = current): string {
  return new Intl.NumberFormat(language === 'nl' ? 'nl-NL' : 'en-GB').format(value);
}

export function streakText(days: number, language: Language = current): string {
  return days === 1
    ? translate(language, 'streakOneDay')
    : translate(language, 'streakDays', { days });
}
