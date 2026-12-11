import { canPlace, cellIndex, lineCount } from '../core/board';
import { endGame, type GameState, placeFromTray } from '../core/game';
import {
  goalProgress,
  type LevelState,
  loseLevel,
  playLevelMove,
  updateLevelGame,
} from '../core/level';
import { getPiece } from '../core/pieces';
import {
  hasAnyPowerUp,
  type Inventory,
  type PowerUp,
  useRake,
  useReplant,
  useShovel,
  useSunbeam,
} from '../core/powerups';
import { type Praise, praiseFor, SEEDS_PER_MILESTONE } from '../core/scoring';
import { formatNumber, t, type TextKey } from '../i18n';
import type { Theme } from '../theme';
import { DragController } from './input';
import { type Aim, type CellPosition, GameRenderer, type Scene } from './render';
import { type GameScreen, hideOverlay, showOverlay } from './screens';

export interface Appearance {
  readonly theme: Theme;
  readonly patterns: boolean;
}

export interface PowerUpAccess {
  readonly inventory: () => Inventory;
  /** Takes one from the saved inventory; returns false when there is none. */
  readonly spend: (kind: PowerUp) => boolean;
}

export interface SessionOptions {
  readonly state: GameState;
  /** Set when playing a Garden Journey level; the game state then comes from the level. */
  readonly level?: LevelState;
  readonly bestScore: number;
  /** Seeds the player already had before this game, shown together with the new ones. */
  readonly savedSeeds: number;
  /** Left out where power-ups are not allowed, such as the daily puzzle. */
  readonly powerUps?: PowerUpAccess;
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

const AIM_HINT: Record<'shovel' | 'sunbeam', TextKey> = {
  shovel: 'aimShovel',
  sunbeam: 'aimSunbeam',
};

/** Leaves time for the last clear animation before the result appears. */
const GAME_OVER_DELAY = 650;

export class GameSession {
  private state: GameState;
  private level: LevelState | null;
  private readonly renderer: GameRenderer;
  private readonly drag: DragController;
  private frameRequested = false;
  private aimed: PowerUp | null = null;
  private rakeColumns = false;
  private overTimer: number | undefined;
  private readonly abort = new AbortController();
  /** Filled in again each frame instead of building a new scene object. */
  private readonly scene: { -readonly [K in keyof Scene]: Scene[K] };

  constructor(
    private readonly screen: GameScreen,
    private readonly options: SessionOptions,
  ) {
    this.level = options.level ?? null;
    this.state = this.level?.game ?? options.state;
    this.scene = {
      state: this.state,
      theme: options.appearance().theme,
      patterns: false,
      drag: null,
      returning: null,
      aim: null,
    };
    this.renderer = new GameRenderer(screen.canvas);
    this.drag = new DragController(screen.canvas, this.renderer, {
      pieceInSlot: (slot) => this.pieceInSlot(slot),
      canDrop: (slot, landing) => this.canDrop(slot, landing.row, landing.col),
      drop: (slot, landing) => this.place(slot, landing.row, landing.col),
      tapSlot: (slot) => this.tapSlot(slot),
      tapBoard: (cell) => this.tapBoard(cell),
      changed: () => this.requestRender(),
    });
    const signal = this.abort.signal;
    window.addEventListener('resize', () => this.resize(), { signal });
    for (const [kind, powerButton] of Object.entries(screen.powerButtons)) {
      powerButton.addEventListener('click', () => this.pressPowerUp(kind as PowerUp), { signal });
    }
    screen.rakeToggle.addEventListener('click', () => this.toggleRakeDirection(), { signal });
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

  /** Picks a level up again after it was lost, for example with five extra moves. */
  continueLevel(level: LevelState): void {
    this.level = level;
    this.state = level.game;
    hideOverlay(this.screen.overlay);
    this.afterChange(GAME_OVER_DELAY);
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

  private aimTarget(): Aim {
    switch (this.aimed) {
      case 'shovel':
        return 'cells';
      case 'rake':
        return this.rakeColumns ? 'cols' : 'rows';
      case 'sunbeam':
        return 'tray';
      default:
        return null;
    }
  }

  private render(now: number): void {
    const { theme, patterns } = this.options.appearance();
    const scene = this.scene;
    scene.state = this.state;
    scene.theme = theme;
    scene.patterns = patterns;
    scene.drag = this.drag.dragView();
    scene.returning = this.drag.returningView(now);
    scene.aim = this.aimTarget();
    this.renderer.draw(scene, now);
    if (this.renderer.hasEffects(now) || this.drag.isBusy() || this.aimed) {
      this.requestRender();
    }
  }

  private pieceInSlot(slot: number) {
    const trayPiece = this.state.tray[slot];
    return this.state.status === 'playing' && trayPiece && !this.aimed
      ? getPiece(trayPiece.pieceId)
      : null;
  }

  private canDrop(slot: number, row: number, col: number): boolean {
    const piece = this.pieceInSlot(slot);
    return piece !== null && canPlace(this.state.board, piece, row, col);
  }

  private place(slot: number, row: number, col: number): void {
    const previous = this.state;
    const nextLevel = this.level ? playLevelMove(this.level, slot, row, col) : null;
    const next = nextLevel ? nextLevel.game : placeFromTray(previous, slot, row, col);
    if (next === previous) {
      return;
    }
    this.level = nextLevel;
    this.showMove(next, true);
    this.state = next;
    this.options.onMove?.(this.state);
    this.afterChange(GAME_OVER_DELAY);
  }

  private showMove(next: GameState, placed: boolean): void {
    const move = next.lastMove;
    if (!move) {
      return;
    }
    const lines = lineCount(move.lines);
    const praise = praiseFor(lines, move.perfectClear);
    const now = performance.now();
    const milestone =
      move.milestones > 0 && next.milestoneStep
        ? t('milestoneReached', {
            points: formatNumber(Math.floor(next.score / next.milestoneStep) * next.milestoneStep),
            seeds: move.milestones * SEEDS_PER_MILESTONE,
          })
        : null;
    const banner =
      move.zenSweep.length > 0 ? t('zenSweep') : praise ? t(PRAISE_TEXT[praise]) : milestone;
    this.renderer.addMove({
      move,
      pointsText: move.linePoints > 0 && !next.zen ? `+${formatNumber(move.linePoints)}` : null,
      praise: banner,
      comboText: lines > 0 && move.combo >= 2 ? t('combo', { combo: move.combo }) : null,
      shake: lines >= 3 || move.perfectClear,
      now,
      reducedMotion: this.options.reducedMotion(),
    });
    if (placed && move.newTray) {
      this.renderer.popTray(now + 200);
    }
    if (lines >= 2 || move.perfectClear) {
      this.options.vibrate?.(move.perfectClear || lines >= 3 ? [30, 40, 50] : 25);
    }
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
    this.aimed = null;
    this.afterChange(0);
  }

  private canRescue(): boolean {
    const access = this.options.powerUps;
    return access !== undefined && hasAnyPowerUp(access.inventory());
  }

  private afterChange(overDelay: number): void {
    this.updateControls();
    this.updateStats();
    this.requestRender();
    window.clearTimeout(this.overTimer);
    const { level } = this;
    if (level && level.result !== 'playing') {
      this.overTimer = window.setTimeout(() => this.options.onLevelEnd?.(level), overDelay);
    } else if (!level && this.state.status === 'over') {
      this.overTimer = window.setTimeout(() => this.options.onOver(this.state), overDelay);
    } else if (this.state.status === 'stuck' && !this.aimed) {
      this.overTimer = window.setTimeout(
        () => (this.canRescue() ? this.showStuck() : this.finish()),
        GAME_OVER_DELAY,
      );
    }
  }

  private showStuck(): void {
    // The player may already have picked a power-up during the short delay.
    if (this.aimed || this.state.status !== 'stuck') {
      return;
    }
    showOverlay(this.screen.overlay, {
      title: t('stuckTitle'),
      lines: [t('stuckPowerUp')],
      buttons: [
        {
          label: t('usePowerUp'),
          primary: true,
          onClick: () => hideOverlay(this.screen.overlay),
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

  private toggleRakeDirection(): void {
    this.rakeColumns = !this.rakeColumns;
    this.updateControls();
    this.requestRender();
  }

  private pressPowerUp(kind: PowerUp): void {
    const access = this.options.powerUps;
    if (!access || this.isFinished()) {
      return;
    }
    if (this.aimed === kind) {
      this.aimed = null;
    } else if (access.inventory()[kind] > 0) {
      if (kind === 'replant') {
        this.applyPowerUp(kind, useReplant(this.state));
        return;
      }
      this.aimed = kind;
      this.rakeColumns = false;
    }
    this.updateControls();
    this.requestRender();
  }

  private applyPowerUp(kind: PowerUp, next: GameState): void {
    if (next === this.state || !this.options.powerUps?.spend(kind)) {
      return;
    }
    this.aimed = null;
    this.showMove(next, false);
    if (kind === 'replant') {
      this.renderer.popTray(performance.now());
    }
    this.state = next;
    if (this.level) {
      this.level = updateLevelGame(this.level, next);
    }
    this.options.onMove?.(this.state);
    this.afterChange(GAME_OVER_DELAY);
  }

  private tapSlot(slot: number): boolean {
    if (this.aimed !== 'sunbeam') {
      return this.aimed !== null;
    }
    this.applyPowerUp('sunbeam', useSunbeam(this.state, slot));
    return true;
  }

  private tapBoard(cell: CellPosition): boolean {
    if (this.aimed === 'shovel') {
      this.applyPowerUp('shovel', useShovel(this.state, cellIndex(cell.row, cell.col)));
      return true;
    }
    if (this.aimed === 'rake') {
      const line = this.rakeColumns ? { col: cell.col } : { row: cell.row };
      this.applyPowerUp('rake', useRake(this.state, line));
      return true;
    }
    return false;
  }

  private updateControls(): void {
    const { hint, rakeToggle } = this.screen;
    const access = this.options.powerUps;
    const inventory = access?.inventory() ?? { shovel: 0, rake: 0, sunbeam: 0, replant: 0 };
    this.screen.setPowerUps(inventory, access !== undefined && !this.isFinished(), this.aimed);
    rakeToggle.hidden = this.aimed !== 'rake';
    rakeToggle.textContent = this.rakeColumns ? t('rakeRow') : t('rakeCol');
    if (this.aimed === 'rake') {
      hint.textContent = t(this.rakeColumns ? 'aimRakeCol' : 'aimRakeRow');
    } else if (this.aimed === 'shovel' || this.aimed === 'sunbeam') {
      hint.textContent = t(AIM_HINT[this.aimed]);
    } else {
      hint.textContent = '';
    }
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
