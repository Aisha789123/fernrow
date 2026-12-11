import type { GoalProgress } from '../core/level';
import { type Inventory, POWER_UPS, type PowerUp } from '../core/powerups';
import { formatNumber, streakText, t, type TextKey } from '../i18n';
import type { StreakPlantStage } from '../core/streak';
import { streakPlant } from './dailyViews';
import { goalIcon } from './goalIcons';
import { ICONS, type IconName } from './icons';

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

export interface GameScreen {
  readonly root: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly boardArea: HTMLElement;
  readonly menuButton: HTMLButtonElement;
  readonly overlay: HTMLElement;
  readonly powerButtons: Readonly<Record<PowerUp, HTMLButtonElement>>;
  /** Switches the rake between rows and columns while it is aimed. */
  readonly rakeToggle: HTMLButtonElement;
  readonly hint: HTMLElement;
  /** Shows the counts, hides the bar where power-ups are not allowed, and marks the aimed one. */
  setPowerUps(inventory: Inventory, allowed: boolean, active: PowerUp | null): void;
  setStats(stats: { score: number; best: number; seeds: number }): void;
  /** Fills the combo meter; it fades as the moves without a clear add up. */
  setCombo(combo: number, movesWithoutClear: number): void;
  /** In a level, the top bar shows the moves left and what each goal still needs. */
  setLevel(movesLeft: number, goals: readonly GoalProgress[]): void;
}

export const POWER_NAME: Record<PowerUp, TextKey> = {
  shovel: 'powerShovel',
  rake: 'powerRake',
  sunbeam: 'powerSunbeam',
  replant: 'powerReplant',
};

export function iconElement(name: IconName): HTMLElement {
  const holder = el('span', { class: 'icon' });
  holder.innerHTML = ICONS[name];
  return holder;
}

export function stat(icon: IconName, label: string): { element: HTMLElement; value: HTMLElement } {
  const value = el('span', { class: 'stat-value' }, ['0']);
  const element = el('div', { class: 'stat' }, [
    iconElement(icon),
    el('span', { class: 'stat-label' }, [label]),
    value,
  ]);
  return { element, value };
}

export function createGameScreen(mode: 'score' | 'level' | 'zen' = 'score'): GameScreen {
  const score = stat('star', t('score'));
  const best = stat('trophy', t('best'));
  const seeds = stat('seed', t('seeds'));
  const moves = stat('moves', t('movesLeft'));
  moves.element.classList.add('stat-moves');
  const goalBar = el('div', { class: 'goal-bar' });
  let shownGoals = '';
  const menuButton = el('button', {
    class: 'icon-button',
    type: 'button',
    'aria-label': t('menu'),
  });
  menuButton.innerHTML = ICONS.menu;

  const comboLabel = el('span', { class: 'combo-label' }, [t('comboLabel')]);
  const comboFill = el('span', { class: 'combo-fill' });
  const comboMeter = el('div', { class: 'combo-meter', 'aria-live': 'polite' }, [
    comboLabel,
    el('span', { class: 'combo-track' }, [comboFill]),
  ]);
  const canvas = el('canvas', { class: 'board-canvas', role: 'img', 'aria-label': t('board') });
  const boardArea = el('div', { class: 'board-area' }, [canvas]);
  const overlay = el('div', { class: 'overlay', hidden: '' });
  const powerButtons = {} as Record<PowerUp, HTMLButtonElement>;
  const powerCounts = {} as Record<PowerUp, HTMLElement>;
  for (const kind of POWER_UPS) {
    const countBadge = el('span', { class: 'power-count' }, ['0']);
    const powerButton = el('button', { class: 'power-button', type: 'button' }, [
      iconElement(kind),
      countBadge,
    ]);
    powerButtons[kind] = powerButton;
    powerCounts[kind] = countBadge;
  }
  const powerBar = el(
    'div',
    { class: 'power-bar' },
    POWER_UPS.map((kind) => powerButtons[kind]),
  );
  const rakeToggle = el('button', {
    class: 'button button-small rake-toggle',
    type: 'button',
    hidden: '',
  });
  const hint = el('p', { class: 'hint', 'aria-live': 'polite' });
  const root = el('main', { class: 'screen game-screen' }, [
    el(
      'header',
      { class: 'hud' },
      mode === 'level'
        ? [moves.element, goalBar, menuButton]
        : mode === 'zen'
          ? [seeds.element, menuButton]
          : [score.element, best.element, seeds.element, menuButton],
    ),
    ...(mode === 'zen' ? [el('p', { class: 'tagline zen-note' }, [t('zenNote')])] : [comboMeter]),
    boardArea,
    el('div', { class: 'game-actions' }, [
      powerBar,
      el('div', { class: 'hint-row' }, [hint, rakeToggle]),
    ]),
    overlay,
  ]);

  return {
    root,
    canvas,
    boardArea,
    menuButton,
    overlay,
    powerButtons,
    rakeToggle,
    hint,
    setPowerUps(inventory, allowed, active) {
      powerBar.hidden = !allowed;
      for (const kind of POWER_UPS) {
        const count = inventory[kind];
        powerCounts[kind].textContent = String(count);
        const powerButton = powerButtons[kind];
        powerButton.disabled = count === 0 && active !== kind;
        powerButton.setAttribute('aria-pressed', String(active === kind));
        powerButton.setAttribute(
          'aria-label',
          t('powerUpCount', { tool: t(POWER_NAME[kind]), count }),
        );
      }
    },
    setCombo(combo, movesWithoutClear) {
      const active = combo >= 1;
      comboMeter.classList.toggle('combo-active', active);
      comboMeter.style.setProperty('--combo-fill', String(Math.min(combo, 7) / 7));
      comboMeter.style.setProperty(
        '--combo-fade',
        String(active ? 1 - movesWithoutClear * 0.25 : 0.45),
      );
      comboLabel.textContent = combo >= 2 ? t('combo', { combo }) : t('comboLabel');
    },
    setLevel(movesLeft, goals) {
      moves.value.textContent = String(movesLeft);
      moves.element.classList.toggle('stat-warning', movesLeft <= 3);
      const key = goals.map((goal) => `${goal.goal.type}:${goal.remaining}`).join('|');
      if (key === shownGoals) {
        return;
      }
      shownGoals = key;
      goalBar.replaceChildren(
        ...goals.map((progress) =>
          el('span', { class: progress.done ? 'goal-chip goal-done' : 'goal-chip' }, [
            goalIcon(progress.goal.type, 20),
            el('span', {}, [progress.done ? '✓' : formatNumber(progress.remaining)]),
          ]),
        ),
      );
    },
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
  readonly big?: boolean;
}

export interface PanelContent {
  readonly title: string;
  readonly lines?: readonly string[];
  readonly highlight?: string;
  /** Extra content shown under the lines, such as a progress bar. */
  readonly extra?: Node;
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
  if (content.extra) {
    children.push(content.extra);
  }
  const actions = el(
    'div',
    { class: 'panel-actions' },
    content.buttons.map((item) =>
      button(
        item.label,
        item.onClick,
        ['button', item.primary ? 'button-primary' : '', item.big ? 'button-big' : '']
          .filter(Boolean)
          .join(' '),
      ),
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

const LEAF_LOGO =
  '<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><rect x="6" y="6" width="52" height="52" rx="11" fill="var(--accent)"/><path d="M32 48C20 44 18 30 32 16C46 30 44 44 32 48Z" fill="var(--background)"/><path d="M32 46V24" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/></svg>';

export interface StartScreenData {
  readonly journeyLevel: number;
  readonly missionsDone: number;
  readonly missionsToCollect: number;
  readonly streakPlant: StreakPlantStage;
  readonly goldenStars: number;
  readonly chestsWaiting: number;
  readonly streak: number;
  readonly cans: number;
  readonly dailyDone: boolean;
}

export interface StartScreenActions {
  readonly journey: () => void;
  readonly zen: () => void;
  readonly missions: () => void;
  readonly openChest: () => void;
  readonly freePlay: () => void;
  readonly daily: () => void;
  readonly garden: () => void;
  readonly settings: () => void;
}

/** A little dot with a number when something is waiting to be collected. */
export function withBadge(target: HTMLElement, count: number): HTMLElement {
  if (count > 0) {
    target.append(el('span', { class: 'badge', 'aria-hidden': 'true' }, [String(count)]));
  }
  return target;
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
  settingsButton.innerHTML = ICONS.settings;
  return el('main', { class: 'screen start-screen' }, [
    settingsButton,
    logo,
    el('h1', {}, ['Fernrow']),
    el('p', { class: 'tagline' }, [t('tagline')]),
    el('div', { class: 'streak-card' }, [
      el('span', {}, [streakPlant(data.streakPlant), streakText(data.streak)]),
      el('span', {}, [iconElement('wateringCan'), t('wateringCans', { cans: data.cans })]),
    ]),
    el('nav', { class: 'start-menu' }, [
      menuButton(
        t('gardenJourney'),
        actions.journey,
        t('levelNumber', { level: data.journeyLevel }),
      ),
      menuButton(t('playFree'), actions.freePlay),
      menuButton(t('playZen'), actions.zen, t('zenNote')),
      menuButton(t('daily'), actions.daily, data.dailyDone ? t('dailyDone') : undefined),
      withBadge(
        menuButton(
          t('dailyMissions'),
          actions.missions,
          t('missionsDone', { done: data.missionsDone }),
        ),
        data.missionsToCollect,
      ),
      menuButton(t('garden'), actions.garden),
      ...(data.chestsWaiting > 0
        ? [
            button(
              t('openChestCount', { count: data.chestsWaiting }),
              actions.openChest,
              'button button-primary chest-button',
            ),
          ]
        : []),
    ]),
    el('div', { class: 'golden-bar' }, [
      el('span', {}, [t('goldenChestBar', { stars: data.goldenStars })]),
      progressBar(data.goldenStars, 30, t('chestGolden')),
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

/** A bar that shows how far a score got toward a target. */
export function progressBar(value: number, target: number, label: string): HTMLElement {
  const share = target > 0 ? Math.min(1, value / target) : 1;
  const fill = el('span', { class: 'progress-fill' });
  fill.style.setProperty('--progress', String(share));
  return el(
    'div',
    {
      class: 'progress',
      role: 'progressbar',
      'aria-label': label,
      'aria-valuemin': '0',
      'aria-valuemax': String(target),
      'aria-valuenow': String(Math.min(value, target)),
    },
    [fill],
  );
}
