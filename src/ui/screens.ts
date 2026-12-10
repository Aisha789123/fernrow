import { formatNumber, streakText, t } from '../i18n';

type Child = Node | string;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string>> = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
  element.append(...children);
  return element;
}

const MENU_ICON =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';

export interface GameScreen {
  readonly root: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly boardArea: HTMLElement;
  readonly menuButton: HTMLButtonElement;
  readonly overlay: HTMLElement;
  readonly replantButton: HTMLButtonElement;
  readonly hint: HTMLElement;
  setStats(stats: { score: number; best: number; seeds: number }): void;
}

function stat(label: string): { element: HTMLElement; value: HTMLElement } {
  const value = el('span', { class: 'stat-value' }, ['0']);
  const element = el('div', { class: 'stat' }, [
    el('span', { class: 'stat-label' }, [label]),
    value,
  ]);
  return { element, value };
}

export function createGameScreen(): GameScreen {
  const score = stat(t('score'));
  const best = stat(t('best'));
  const seeds = stat(t('seeds'));
  const menuButton = el('button', {
    class: 'icon-button',
    type: 'button',
    'aria-label': t('menu'),
  });
  menuButton.innerHTML = MENU_ICON;

  const canvas = el('canvas', { class: 'board-canvas', role: 'img', 'aria-label': t('board') });
  const boardArea = el('div', { class: 'board-area' }, [canvas]);
  const overlay = el('div', { class: 'overlay', hidden: '' });
  const replantButton = el('button', { class: 'button button-small', type: 'button' }, [
    t('replant'),
  ]);
  const hint = el('p', { class: 'hint', 'aria-live': 'polite' });
  const root = el('main', { class: 'screen game-screen' }, [
    el('header', { class: 'hud' }, [score.element, best.element, seeds.element, menuButton]),
    boardArea,
    el('div', { class: 'game-actions' }, [replantButton, hint]),
    overlay,
  ]);

  return {
    root,
    canvas,
    boardArea,
    menuButton,
    overlay,
    replantButton,
    hint,
    setStats(stats) {
      score.value.textContent = formatNumber(stats.score);
      best.value.textContent = formatNumber(stats.best);
      seeds.value.textContent = formatNumber(stats.seeds);
    },
  };
}

export interface PanelButton {
  readonly label: string;
  readonly onClick: (button: HTMLButtonElement) => void;
  readonly primary?: boolean;
}

export interface PanelContent {
  readonly title: string;
  readonly lines?: readonly string[];
  readonly highlight?: string;
  readonly buttons: readonly PanelButton[];
}

export function button(
  label: string,
  onClick: (button: HTMLButtonElement) => void,
  className = 'button',
): HTMLButtonElement {
  const element = el('button', { class: className, type: 'button' }, [label]);
  element.addEventListener('click', () => onClick(element));
  return element;
}

export function createPanel(content: PanelContent): HTMLElement {
  const title = el('h2', { class: 'panel-title', id: 'panel-title' }, [content.title]);
  const children: Node[] = [title];
  if (content.highlight) {
    children.push(el('p', { class: 'panel-highlight' }, [content.highlight]));
  }
  for (const line of content.lines ?? []) {
    children.push(el('p', { class: 'panel-line' }, [line]));
  }
  const actions = el(
    'div',
    { class: 'panel-actions' },
    content.buttons.map((item) =>
      button(item.label, item.onClick, item.primary ? 'button button-primary' : 'button'),
    ),
  );
  children.push(actions);
  return el(
    'section',
    { class: 'panel', role: 'dialog', 'aria-labelledby': 'panel-title' },
    children,
  );
}

export function showOverlay(overlay: HTMLElement, content: PanelContent): void {
  const panel = createPanel(content);
  overlay.replaceChildren(panel);
  overlay.hidden = false;
  panel.querySelector<HTMLButtonElement>('.button-primary, .button')?.focus();
}

export function hideOverlay(overlay: HTMLElement): void {
  overlay.hidden = true;
  overlay.replaceChildren();
}

const SETTINGS_ICON =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="15" cy="7" r="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="9" cy="17" r="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';

const LEAF_LOGO =
  '<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><rect x="6" y="6" width="52" height="52" rx="11" fill="var(--accent)"/><path d="M32 48C20 44 18 30 32 16C46 30 44 44 32 48Z" fill="var(--background)"/><path d="M32 46V24" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/></svg>';

export interface StartScreenData {
  readonly streak: number;
  readonly cans: number;
  readonly dailyDone: boolean;
}

export interface StartScreenActions {
  readonly freePlay: () => void;
  readonly daily: () => void;
  readonly garden: () => void;
  readonly settings: () => void;
}

function menuButton(label: string, onClick: () => void, note?: string): HTMLButtonElement {
  const element = button(label, onClick, 'button menu-button');
  if (note) {
    element.append(el('span', { class: 'menu-button-note' }, [note]));
  }
  return element;
}

export function createStartScreen(data: StartScreenData, actions: StartScreenActions): HTMLElement {
  const logo = el('div', { class: 'logo' });
  logo.innerHTML = LEAF_LOGO;
  const settingsButton = button('', actions.settings, 'icon-button corner-button');
  settingsButton.setAttribute('aria-label', t('settings'));
  settingsButton.innerHTML = SETTINGS_ICON;
  return el('main', { class: 'screen start-screen' }, [
    settingsButton,
    logo,
    el('h1', {}, ['Fernrow']),
    el('p', { class: 'tagline' }, [t('tagline')]),
    el('div', { class: 'streak-card' }, [
      el('span', {}, [`🔥 ${streakText(data.streak)}`]),
      el('span', {}, [`💧 ${t('wateringCans', { cans: data.cans })}`]),
    ]),
    el('nav', { class: 'start-menu' }, [
      menuButton(t('playFree'), actions.freePlay),
      menuButton(t('daily'), actions.daily, data.dailyDone ? t('dailyDone') : undefined),
      menuButton(t('garden'), actions.garden),
    ]),
  ]);
}

export interface SettingOption {
  readonly value: string;
  readonly label: string;
}

export interface SettingRow {
  readonly label: string;
  readonly options: readonly SettingOption[];
  readonly current: string;
  readonly onChange: (value: string) => void;
}

function settingGroup(row: SettingRow): HTMLElement {
  const label = el('span', { class: 'setting-label' }, [row.label]);
  const options = row.options.map((option) => {
    const optionButton = button(
      option.label,
      () => row.onChange(option.value),
      'button setting-option',
    );
    optionButton.setAttribute('aria-pressed', String(option.value === row.current));
    return optionButton;
  });
  const group = el('div', { class: 'setting-options', role: 'group' }, options);
  const wrapper = el('div', { class: 'setting' }, [label, group]);
  const labelId = `setting-${row.label.toLowerCase().replace(/\W+/g, '-')}`;
  label.id = labelId;
  group.setAttribute('aria-labelledby', labelId);
  return wrapper;
}

export function createSettingsScreen(rows: readonly SettingRow[], back: () => void): HTMLElement {
  return el('main', { class: 'screen settings-screen' }, [
    el('header', { class: 'hud' }, [
      button(t('back'), back, 'button button-small'),
      el('h1', { class: 'garden-title' }, [t('settings')]),
      el('div', { class: 'hud-spacer' }),
    ]),
    el('div', { class: 'settings-list' }, rows.map(settingGroup)),
  ]);
}
