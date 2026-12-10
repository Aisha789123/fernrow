export type ThemeSetting = 'light' | 'dark' | 'auto';

export interface Theme {
  readonly id: 'light' | 'dark';
  readonly background: string;
  readonly emptyCell: string;
  readonly gridLine: string;
  readonly text: string;
  readonly panel: string;
  readonly blocks: readonly string[];
  readonly leaf: string;
  readonly bud: string;
  readonly budCenter: string;
  readonly soil: string;
}

export const LIGHT_THEME: Theme = {
  id: 'light',
  background: '#FBF7EF',
  emptyCell: '#F1EEE6',
  gridLine: '#DDE8D5',
  text: '#3B4A3F',
  panel: '#FFFFFF',
  blocks: ['#8FB996', '#F4B183', '#B8A9D9', '#F2CC5B', '#8EC5E8', '#EBA3B5'],
  leaf: '#6FA877',
  bud: '#EBA3B5',
  budCenter: '#F2CC5B',
  soil: '#EADFCC',
};

export const DARK_THEME: Theme = {
  id: 'dark',
  background: '#1B2433',
  emptyCell: '#243047',
  gridLine: '#2F3D57',
  text: '#E8EEF5',
  panel: '#243047',
  blocks: ['#7FE0C0', '#F59AC0', '#F5C451', '#5ED3E0', '#B9A4F5', '#F49A7E'],
  leaf: '#7FE0C0',
  bud: '#F59AC0',
  budCenter: '#F5C451',
  soil: '#2A3650',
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

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  root.style.setProperty('--background', theme.background);
  root.style.setProperty('--text', theme.text);
  root.style.setProperty('--panel', theme.panel);
  root.style.setProperty('--empty-cell', theme.emptyCell);
  root.style.setProperty('--grid-line', theme.gridLine);
  root.style.setProperty('--accent', theme.blocks[0] ?? theme.text);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.background);
}
