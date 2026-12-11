export type ThemeSetting = 'light' | 'dark' | 'auto';

export interface Theme {
  readonly id: 'light' | 'dark';
  /** Solid fallback for places a gradient cannot go, such as the browser bar. */
  readonly background: string;
  readonly skyTop: string;
  readonly skyBottom: string;
  readonly hillBack: string;
  readonly hillFront: string;
  readonly petal: string;
  readonly emptyCell: string;
  readonly gridLine: string;
  readonly text: string;
  readonly textSoft: string;
  readonly panel: string;
  readonly button: string;
  readonly accent: string;
  readonly accentDark: string;
  readonly blocks: readonly string[];
  readonly wood: string;
  readonly woodLight: string;
  readonly woodDark: string;
  readonly woodGrain: string;
  readonly soil: string;
  readonly soilShadow: string;
  readonly leaf: string;
  readonly bud: string;
  readonly budCenter: string;
}

/** Bright but friendly block colors, picked to stay clear on both the day and the evening sky. */
const BLOCK_COLORS = ['#6CC86A', '#F27BA5', '#F9C846', '#5AB0F0', '#A884E8', '#F79A4D'];

export const LIGHT_THEME: Theme = {
  id: 'light',
  background: '#FFF6E5',
  skyTop: '#CDEBFA',
  skyBottom: '#FFF6E5',
  hillBack: '#C9E7B6',
  hillFront: '#A8D892',
  petal: '#F6B7CB',
  emptyCell: '#F3EBDD',
  gridLine: '#E4D6BF',
  text: '#33433A',
  textSoft: '#6B7A70',
  panel: '#FFFDF8',
  button: '#FFFFFF',
  accent: '#6CC86A',
  accentDark: '#479C47',
  blocks: BLOCK_COLORS,
  wood: '#BC8552',
  woodLight: '#D6A26C',
  woodDark: '#8C5A32',
  woodGrain: '#7C4E2A',
  soil: '#9B7452',
  soilShadow: 'rgba(58, 34, 18, 0.45)',
  leaf: '#5DAE5B',
  bud: '#F27BA5',
  budCenter: '#F9C846',
};

export const DARK_THEME: Theme = {
  id: 'dark',
  background: '#241F3D',
  skyTop: '#16233F',
  skyBottom: '#43305F',
  hillBack: '#2A3B5A',
  hillFront: '#314A66',
  petal: '#B9A4F5',
  emptyCell: '#2E3555',
  gridLine: '#3A4266',
  text: '#F3EEFA',
  textSoft: '#B9B3CC',
  panel: '#2B3150',
  button: '#353C60',
  accent: '#6CC86A',
  accentDark: '#3F8A3F',
  blocks: BLOCK_COLORS,
  wood: '#7E5336',
  woodLight: '#95653F',
  woodDark: '#55361F',
  woodGrain: '#45291A',
  soil: '#4D3B33',
  soilShadow: 'rgba(10, 6, 4, 0.55)',
  leaf: '#7FD48A',
  bud: '#F59AC0',
  budCenter: '#F9C846',
};

export function resolveTheme(setting: ThemeSetting, prefersDark: boolean): Theme {
  if (setting === 'auto') {
    return prefersDark ? DARK_THEME : LIGHT_THEME;
  }
  return setting === 'dark' ? DARK_THEME : LIGHT_THEME;
}

/** Mixes a `#RRGGBB` color toward white (positive amount) or black (negative amount). */
export function shade(hex: string, amount: number): string {
  const target = amount >= 0 ? 255 : 0;
  const weight = Math.min(1, Math.abs(amount));
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16);
    const mixed = Math.round(value + (target - value) * weight);
    return mixed.toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`.toUpperCase();
}

const CSS_VARIABLES: Record<string, keyof Theme> = {
  '--background': 'background',
  '--sky-top': 'skyTop',
  '--sky-bottom': 'skyBottom',
  '--hill-back': 'hillBack',
  '--hill-front': 'hillFront',
  '--petal': 'petal',
  '--text': 'text',
  '--text-soft': 'textSoft',
  '--panel': 'panel',
  '--button': 'button',
  '--accent': 'accent',
  '--accent-dark': 'accentDark',
  '--empty-cell': 'emptyCell',
  '--grid-line': 'gridLine',
  '--wood': 'wood',
  '--wood-dark': 'woodDark',
};

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  for (const [variable, key] of Object.entries(CSS_VARIABLES)) {
    root.style.setProperty(variable, String(theme[key]));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.skyTop);
}

type Scenery = Pick<Theme, 'skyTop' | 'skyBottom' | 'hillBack' | 'hillFront' | 'petal'>;

/** Each garden of the Garden Journey has its own sky, hills and drifting petals. */
const GARDEN_SCENERY: Record<'spring' | 'sunflower' | 'moonlit', Record<Theme['id'], Scenery>> = {
  spring: {
    light: pickScenery(LIGHT_THEME),
    dark: pickScenery(DARK_THEME),
  },
  sunflower: {
    light: {
      skyTop: '#FFE3A1',
      skyBottom: '#FFF7E3',
      hillBack: '#DDE7A0',
      hillFront: '#C5D97E',
      petal: '#F9C846',
    },
    dark: {
      skyTop: '#2B2142',
      skyBottom: '#6B4A4F',
      hillBack: '#4A4A3A',
      hillFront: '#5A5A3E',
      petal: '#F5C451',
    },
  },
  moonlit: {
    light: {
      skyTop: '#C8C3F2',
      skyBottom: '#F1EEFF',
      hillBack: '#AEBCE4',
      hillFront: '#93A7D9',
      petal: '#FFFFFF',
    },
    dark: {
      skyTop: '#0D1830',
      skyBottom: '#2A2552',
      hillBack: '#1E2E4E',
      hillFront: '#24395C',
      petal: '#CFC8F5',
    },
  },
};

function pickScenery(theme: Theme): Scenery {
  const { skyTop, skyBottom, hillBack, hillFront, petal } = theme;
  return { skyTop, skyBottom, hillBack, hillFront, petal };
}

export function themeForGarden(theme: Theme, garden: keyof typeof GARDEN_SCENERY): Theme {
  return { ...theme, ...GARDEN_SCENERY[garden][theme.id] };
}
