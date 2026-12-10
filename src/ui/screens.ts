import { formatNumber, t } from '../i18n';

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

  const canvas = el('canvas', { class: 'board-canvas' });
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
  readonly onClick: () => void;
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
  onClick: () => void,
  className = 'button',
): HTMLButtonElement {
  const element = el('button', { class: className, type: 'button' }, [label]);
  element.addEventListener('click', onClick);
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
