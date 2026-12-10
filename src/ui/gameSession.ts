import { canPlace } from '../core/board';
import { endGame, type GameState, placeFromTray } from '../core/game';
import { getPiece } from '../core/pieces';
import { t } from '../i18n';
import type { Theme } from '../theme';
import { DragController } from './input';
import { GameRenderer } from './render';
import type { GameScreen } from './screens';

export interface Appearance {
  readonly theme: Theme;
  readonly patterns: boolean;
}

export interface SessionOptions {
  readonly state: GameState;
  readonly bestScore: number;
  /** Seeds the player already had before this game, shown together with the new ones. */
  readonly savedSeeds: number;
  readonly appearance: () => Appearance;
  readonly reducedMotion: () => boolean;
  readonly onMove?: (state: GameState) => void;
  readonly onOver: (state: GameState) => void;
}

/** Leaves time for the last clear animation before the result appears. */
const GAME_OVER_DELAY = 650;

export class GameSession {
  private state: GameState;
  private readonly renderer: GameRenderer;
  private readonly drag: DragController;
  private frameRequested = false;
  private overTimer: number | undefined;
  private readonly abort = new AbortController();

  constructor(
    private readonly screen: GameScreen,
    private readonly options: SessionOptions,
  ) {
    this.state = options.state;
    this.renderer = new GameRenderer(screen.canvas);
    this.drag = new DragController(screen.canvas, this.renderer, {
      pieceInSlot: (slot) => this.pieceInSlot(slot),
      canDrop: (slot, landing) => this.canDrop(slot, landing.row, landing.col),
      drop: (slot, landing) => this.place(slot, landing.row, landing.col),
      tapSlot: () => false,
      changed: () => this.requestRender(),
    });
    window.addEventListener('resize', () => this.resize(), { signal: this.abort.signal });
    this.resize();
    this.updateStats();
  }

  destroy(): void {
    this.abort.abort();
    this.drag.destroy();
    window.clearTimeout(this.overTimer);
  }

  getState(): GameState {
    return this.state;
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
        pickingReplant: false,
      },
      now,
    );
    if (this.renderer.hasEffects() || this.drag.isBusy()) {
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
    const next = placeFromTray(previous, slot, row, col);
    if (next === previous || !trayPiece || !next.lastMove) {
      return;
    }
    const move = next.lastMove;
    const clearedColors = move.clearedCells.map((index) =>
      move.placedCells.includes(index) ? trayPiece.colorIndex + 1 : (previous.board[index] ?? 0),
    );
    const comboText =
      move.clearedCells.length > 0 && move.combo >= 2 ? t('combo', { combo: move.combo }) : null;
    this.renderer.addMoveEffects(
      move,
      clearedColors,
      comboText,
      performance.now(),
      this.options.reducedMotion(),
    );

    this.state = next.status === 'stuck' ? endGame(next) : next;
    this.updateStats();
    this.options.onMove?.(this.state);
    this.requestRender();
    if (this.state.status === 'over') {
      this.overTimer = window.setTimeout(() => this.options.onOver(this.state), GAME_OVER_DELAY);
    }
  }

  private updateStats(): void {
    this.screen.setStats({
      score: this.state.score,
      best: Math.max(this.options.bestScore, this.state.score),
      seeds: this.options.savedSeeds + this.state.seeds,
    });
  }
}
