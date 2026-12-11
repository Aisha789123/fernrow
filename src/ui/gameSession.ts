import { canPlace, lineCount } from '../core/board';
import { endGame, type GameState, placeFromTray, replant } from '../core/game';
import {
  goalProgress,
  type LevelState,
  loseLevel,
  playLevelMove,
  updateLevelGame,
} from '../core/level';
import { getPiece } from '../core/pieces';
import { type Praise, praiseFor } from '../core/scoring';
import { formatNumber, t, type TextKey } from '../i18n';
import type { Theme } from '../theme';
import { DragController } from './input';
import { GameRenderer } from './render';
import { type GameScreen, hideOverlay, showOverlay } from './screens';

export interface Appearance {
  readonly theme: Theme;
  readonly patterns: boolean;
}

export interface SessionOptions {
  readonly state: GameState;
  /** Set when playing a Garden Journey level; the game state then comes from the level. */
  readonly level?: LevelState;
  readonly bestScore: number;
  /** Seeds the player already had before this game, shown together with the new ones. */
  readonly savedSeeds: number;
  readonly appearance: () => Appearance;
  readonly reducedMotion: () => boolean;
  readonly onMove?: (state: GameState) => void;
  readonly vibrate?: (pattern: number | number[]) => void;
  readonly onOver: (state: GameState) => void;
  readonly onLevelEnd?: (level: LevelState) => void;
}

const PRAISE_TEXT: Record<Praise, TextKey> = {
  nice: 'praiseNice',
  great: 'praiseGreat',
  blooming: 'praiseBlooming',
  perfect: 'praisePerfect',
};

/** Leaves time for the last clear animation before the result appears. */
const GAME_OVER_DELAY = 650;

export class GameSession {
  private state: GameState;
  private level: LevelState | null;
  private readonly renderer: GameRenderer;
  private readonly drag: DragController;
  private frameRequested = false;
  private pickingReplant = false;
  private overTimer: number | undefined;
  private readonly abort = new AbortController();

  constructor(
    private readonly screen: GameScreen,
    private readonly options: SessionOptions,
  ) {
    this.level = options.level ?? null;
    this.state = this.level?.game ?? options.state;
    this.renderer = new GameRenderer(screen.canvas);
    this.drag = new DragController(screen.canvas, this.renderer, {
      pieceInSlot: (slot) => this.pieceInSlot(slot),
      canDrop: (slot, landing) => this.canDrop(slot, landing.row, landing.col),
      drop: (slot, landing) => this.place(slot, landing.row, landing.col),
      tapSlot: (slot) => this.tapSlot(slot),
      changed: () => this.requestRender(),
    });
    const signal = this.abort.signal;
    window.addEventListener('resize', () => this.resize(), { signal });
    screen.replantButton.addEventListener('click', () => this.toggleReplantPick(), { signal });
    this.resize();
    this.updateStats();
    this.updateControls();
    this.renderer.popTray(performance.now());
  }

  destroy(): void {
    this.abort.abort();
    this.drag.destroy();
    window.clearTimeout(this.overTimer);
  }

  getState(): GameState {
    return this.state;
  }

  isFinished(): boolean {
    return this.level ? this.level.result !== 'playing' : this.state.status === 'over';
  }

  resize(): void {
    this.renderer.resize(this.screen.boardArea.clientWidth);
    this.requestRender();
  }

  requestRender(): void {
    if (this.frameRequested) {
      return;
    }
    this.frameRequested = true;
    requestAnimationFrame((now) => {
      this.frameRequested = false;
      this.render(now);
    });
  }

  private render(now: number): void {
    const { theme, patterns } = this.options.appearance();
    this.renderer.draw(
      {
        state: this.state,
        theme,
        patterns,
        drag: this.drag.dragView(),
        returning: this.drag.returningView(now),
        pickingReplant: this.pickingReplant,
      },
      now,
    );
    if (this.renderer.hasEffects(now) || this.drag.isBusy()) {
      this.requestRender();
    }
  }

  private pieceInSlot(slot: number) {
    const trayPiece = this.state.tray[slot];
    return this.state.status === 'playing' && trayPiece ? getPiece(trayPiece.pieceId) : null;
  }

  private canDrop(slot: number, row: number, col: number): boolean {
    const piece = this.pieceInSlot(slot);
    return piece !== null && canPlace(this.state.board, piece, row, col);
  }

  private place(slot: number, row: number, col: number): void {
    const previous = this.state;
    const trayPiece = previous.tray[slot];
    const nextLevel = this.level ? playLevelMove(this.level, slot, row, col) : null;
    const next = nextLevel ? nextLevel.game : placeFromTray(previous, slot, row, col);
    if (next === previous || !trayPiece || !next.lastMove) {
      return;
    }
    this.level = nextLevel;
    const move = next.lastMove;
    const lines = lineCount(move.lines);
    const praise = praiseFor(lines, move.perfectClear);
    const now = performance.now();
    this.renderer.addMove({
      move,
      pointsText: move.linePoints > 0 ? `+${formatNumber(move.linePoints)}` : null,
      praise: praise ? t(PRAISE_TEXT[praise]) : null,
      comboText: lines > 0 && move.combo >= 2 ? t('combo', { combo: move.combo }) : null,
      shake: lines >= 3 || move.perfectClear,
      now,
      reducedMotion: this.options.reducedMotion(),
    });
    if (move.newTray) {
      this.renderer.popTray(now + 200);
    }
    if (lines >= 2 || move.perfectClear) {
      this.options.vibrate?.(move.perfectClear || lines >= 3 ? [30, 40, 50] : 25);
    }

    this.state = next;
    this.updateStats();
    this.options.onMove?.(this.state);
    this.afterChange(GAME_OVER_DELAY);
  }

  /** Ends the game straight away, for example from the menu. */
  finish(): void {
    if (this.isFinished()) {
      return;
    }
    if (this.level) {
      this.level = loseLevel(this.level);
      this.state = this.level.game;
    } else {
      this.state = endGame(this.state);
    }
    this.pickingReplant = false;
    this.afterChange(0);
  }

  private afterChange(overDelay: number): void {
    this.updateControls();
    this.updateStats();
    this.requestRender();
    const { level } = this;
    if (level && level.result !== 'playing') {
      window.clearTimeout(this.overTimer);
      this.overTimer = window.setTimeout(() => this.options.onLevelEnd?.(level), overDelay);
    } else if (!level && this.state.status === 'over') {
      window.clearTimeout(this.overTimer);
      this.overTimer = window.setTimeout(() => this.options.onOver(this.state), overDelay);
    } else if (this.state.status === 'stuck' && !this.pickingReplant) {
      this.overTimer = window.setTimeout(() => this.showStuck(), GAME_OVER_DELAY);
    }
  }

  private showStuck(): void {
    // The player may already have pressed "Replant" during the short delay.
    if (this.pickingReplant || this.state.status !== 'stuck') {
      return;
    }
    showOverlay(this.screen.overlay, {
      title: t('stuckTitle'),
      lines: [t('stuckText')],
      buttons: [
        {
          label: t('replant'),
          primary: true,
          onClick: () => {
            hideOverlay(this.screen.overlay);
            this.toggleReplantPick();
          },
        },
        {
          label: t('endGame'),
          onClick: () => {
            hideOverlay(this.screen.overlay);
            this.finish();
          },
        },
      ],
    });
  }

  private toggleReplantPick(): void {
    if (this.state.replantUsed || this.isFinished()) {
      return;
    }
    this.pickingReplant = !this.pickingReplant;
    this.updateControls();
    this.requestRender();
    if (!this.pickingReplant && this.state.status === 'stuck') {
      this.showStuck();
    }
  }

  private tapSlot(slot: number): boolean {
    if (!this.pickingReplant) {
      return false;
    }
    if (this.state.tray[slot]) {
      this.pickingReplant = false;
      this.state = replant(this.state, slot);
      if (this.level) {
        this.level = updateLevelGame(this.level, this.state);
      }
      this.options.onMove?.(this.state);
      this.afterChange(GAME_OVER_DELAY);
    }
    return true;
  }

  private updateControls(): void {
    const { replantButton, hint } = this.screen;
    replantButton.textContent = this.pickingReplant ? t('cancel') : t('replant');
    replantButton.disabled = this.state.replantUsed || this.isFinished();
    replantButton.setAttribute('aria-pressed', String(this.pickingReplant));
    hint.textContent = this.pickingReplant ? t('replantPick') : '';
  }

  private updateStats(): void {
    this.screen.setCombo(this.state.combo, this.state.movesWithoutClear);
    if (this.level) {
      const { level } = this;
      this.screen.setLevel(
        level.movesLeft,
        level.level.goals.map((goal) => goalProgress(level.game, goal)),
      );
      return;
    }
    this.screen.setStats({
      score: this.state.score,
      best: Math.max(this.options.bestScore, this.state.score),
      seeds: this.options.savedSeeds + this.state.seeds,
    });
  }
}
