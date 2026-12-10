import { BOARD_SIZE, cellIndex } from '../core/board';
import { type GameState, type MoveSummary, TRAY_SIZE } from '../core/game';
import { getPiece, type Piece, pieceSize } from '../core/pieces';
import { shade, type Theme } from '../theme';
import { SpriteCache } from './sprites';

export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Thickness of the wooden planter around the grid; the grid starts at (frame, frame). */
  readonly frame: number;
  readonly cell: number;
  readonly trayTop: number;
  readonly trayHeight: number;
  readonly slotWidth: number;
  readonly trayCell: number;
}

export interface CellPosition {
  readonly row: number;
  readonly col: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A piece being dragged; `x` and `y` are the top-left corner of the piece in canvas pixels. */
export interface DragView {
  readonly slot: number;
  readonly x: number;
  readonly y: number;
  readonly landing: CellPosition | null;
}

export interface Scene {
  readonly state: GameState;
  readonly theme: Theme;
  readonly patterns: boolean;
  readonly drag: DragView | null;
  /** A piece sliding back to the tray after a drop that did not fit. */
  readonly returning: DragView | null;
  readonly pickingReplant: boolean;
}

interface ClearEffect {
  readonly kind: 'clear';
  readonly cells: readonly { index: number; colorValue: number }[];
}

interface LeafEffect {
  readonly kind: 'leaf';
  readonly x: number;
  readonly y: number;
  readonly driftX: number;
  readonly rise: number;
  readonly spin: number;
}

interface BloomEffect {
  readonly kind: 'bloom';
  readonly index: number;
}

interface TextEffect {
  readonly kind: 'text';
  readonly text: string;
}

type Effect = (ClearEffect | LeafEffect | BloomEffect | TextEffect) & {
  readonly start: number;
  readonly duration: number;
};

const MAX_WIDTH = 480;
const SIDE_MARGIN = 32;
const FRAME_SHARE = 0.04;
const TRAY_GAP_CELLS = 0.45;
const TRAY_HEIGHT_CELLS = 2.8;
const FONT = '"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif';

export function computeLayout(availableWidth: number): Layout {
  const width = Math.max(200, Math.min(MAX_WIDTH, availableWidth - SIDE_MARGIN));
  const frame = Math.round(width * FRAME_SHARE);
  const cell = (width - frame * 2) / BOARD_SIZE;
  const trayTop = width + cell * TRAY_GAP_CELLS;
  const trayHeight = cell * TRAY_HEIGHT_CELLS;
  const slotWidth = width / TRAY_SIZE;
  return {
    width,
    height: trayTop + trayHeight,
    frame,
    cell,
    trayTop,
    trayHeight,
    slotWidth,
    trayCell: Math.min(cell * 0.55, (slotWidth * 0.85) / 5),
  };
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

export class GameRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly sprites = new SpriteCache();
  private layout: Layout = computeLayout(400);
  private effects: Effect[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D is not available');
    }
    this.ctx = ctx;
  }

  resize(availableWidth: number): Layout {
    this.layout = computeLayout(availableWidth);
    const ratio = window.devicePixelRatio || 1;
    this.canvas.style.width = `${this.layout.width}px`;
    this.canvas.style.height = `${this.layout.height}px`;
    this.canvas.width = Math.round(this.layout.width * ratio);
    this.canvas.height = Math.round(this.layout.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.sprites.reset(ratio);
    return this.layout;
  }

  getLayout(): Layout {
    return this.layout;
  }

  cellAt(point: Point): CellPosition | null {
    const { frame, cell } = this.layout;
    const row = Math.floor((point.y - frame) / cell);
    const col = Math.floor((point.x - frame) / cell);
    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
      return null;
    }
    return { row, col };
  }

  /** The grid cell closest to a piece corner at `point`, which may lie outside the grid. */
  nearestCell(point: Point): CellPosition {
    const { frame, cell } = this.layout;
    return {
      row: Math.round((point.y - frame) / cell),
      col: Math.round((point.x - frame) / cell),
    };
  }

  slotAt(point: Point): number | null {
    const { trayTop, trayHeight, slotWidth } = this.layout;
    if (point.y < trayTop || point.y > trayTop + trayHeight) {
      return null;
    }
    const slot = Math.floor(point.x / slotWidth);
    return slot >= 0 && slot < TRAY_SIZE ? slot : null;
  }

  /** Top-left corner of a piece as it is drawn, small, in the tray. */
  trayPieceOrigin(slot: number, piece: Piece): Point {
    const { trayTop, trayHeight, slotWidth, trayCell } = this.layout;
    const size = pieceSize(piece);
    return {
      x: slot * slotWidth + (slotWidth - size.cols * trayCell) / 2,
      y: trayTop + (trayHeight - size.rows * trayCell) / 2,
    };
  }

  addMoveEffects(
    move: MoveSummary,
    clearedColorValues: readonly number[],
    comboText: string | null,
    now: number,
    reducedMotion: boolean,
  ): void {
    if (move.clearedCells.length > 0) {
      this.effects.push({
        kind: 'clear',
        cells: move.clearedCells.map((index, i) => ({
          index,
          colorValue: clearedColorValues[i] ?? 1,
        })),
        start: now,
        duration: reducedMotion ? 120 : 250,
      });
    }
    if (!reducedMotion) {
      this.addLeaves(move.clearedCells, now);
    }
    for (const index of move.bloomedBuds) {
      this.effects.push({ kind: 'bloom', index, start: now, duration: reducedMotion ? 400 : 900 });
    }
    if (comboText) {
      this.effects.push({ kind: 'text', text: comboText, start: now, duration: 1100 });
    }
  }

  private addLeaves(cells: readonly number[], now: number): void {
    const { cell } = this.layout;
    const chosen = cells.filter((_, i) => i % 3 === 1);
    for (const index of chosen) {
      this.effects.push({
        kind: 'leaf',
        x: ((index % BOARD_SIZE) + 0.5) * cell,
        y: (Math.floor(index / BOARD_SIZE) + 0.5) * cell,
        driftX: (Math.random() - 0.5) * cell,
        rise: cell * (1 + Math.random()),
        spin: (Math.random() - 0.5) * 3,
        start: now + Math.random() * 80,
        duration: 800,
      });
    }
  }

  hasEffects(): boolean {
    return this.effects.length > 0;
  }

  draw(scene: Scene, now: number): void {
    this.effects = this.effects.filter((effect) => now < effect.start + effect.duration);
    const { ctx, layout } = this;
    ctx.clearRect(0, 0, layout.width, layout.height);
    ctx.drawImage(
      this.sprites.boardBackground(scene.theme, layout),
      0,
      0,
      layout.width,
      layout.height,
    );

    ctx.save();
    ctx.translate(layout.frame, layout.frame);
    this.drawBoardContents(scene);
    if (scene.drag) {
      this.drawLanding(scene, scene.drag);
    }
    ctx.restore();

    this.drawTray(scene);
    if (scene.drag) {
      this.drawDragged(scene, scene.drag);
    }
    if (scene.returning) {
      this.drawDragged(scene, scene.returning);
    }

    ctx.save();
    ctx.translate(layout.frame, layout.frame);
    this.drawEffects(scene.theme, scene.patterns, now);
    ctx.restore();
  }

  private drawBlock(scene: Scene, colorIndex: number, x: number, y: number, size: number): void {
    const sprite = this.sprites.block(scene.theme, colorIndex, size, scene.patterns);
    this.ctx.drawImage(sprite, x, y, size, size);
  }

  private drawBoardContents(scene: Scene): void {
    const { cell } = this.layout;
    const { state } = scene;
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const value = state.board[cellIndex(row, col)] ?? 0;
        if (value !== 0) {
          this.drawBlock(scene, value - 1, col * cell, row * cell, cell);
        }
      }
    }
    for (const index of state.buds) {
      this.drawBud(scene.theme, (index % BOARD_SIZE) * cell, Math.floor(index / BOARD_SIZE) * cell);
    }
  }

  private drawBud(theme: Theme, x: number, y: number): void {
    const { ctx } = this;
    const size = this.layout.cell;
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.fillStyle = theme.leaf;
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.12, cy + size * 0.14, size * 0.12, size * 0.06, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + size * 0.12, cy + size * 0.14, size * 0.12, size * 0.06, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.bud;
    ctx.beginPath();
    ctx.ellipse(cx, cy - size * 0.02, size * 0.13, size * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(theme.bud, 0.45);
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.04, cy - size * 0.08, size * 0.04, size * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTray(scene: Scene): void {
    const { ctx, layout } = this;
    const { state, theme } = scene;
    const hiddenSlot = scene.drag?.slot ?? scene.returning?.slot ?? null;

    if (scene.pickingReplant) {
      ctx.strokeStyle = theme.accentDark;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      state.tray.forEach((slot, i) => {
        if (slot) {
          ctx.beginPath();
          ctx.roundRect(
            i * layout.slotWidth + 6,
            layout.trayTop + 4,
            layout.slotWidth - 12,
            layout.trayHeight - 8,
            layout.cell * 0.3,
          );
          ctx.stroke();
        }
      });
      ctx.setLineDash([]);
    }

    state.tray.forEach((slot, i) => {
      if (!slot || i === hiddenSlot) {
        return;
      }
      const piece = getPiece(slot.pieceId);
      const origin = this.trayPieceOrigin(i, piece);
      ctx.globalAlpha = state.status === 'over' ? 0.45 : 1;
      this.drawPiece(scene, piece, slot.colorIndex, origin, layout.trayCell);
      ctx.globalAlpha = 1;
    });
  }

  private drawPiece(
    scene: Scene,
    piece: Piece,
    colorIndex: number,
    origin: Point,
    cell: number,
  ): void {
    for (const [row, col] of piece.cells) {
      this.drawBlock(scene, colorIndex, origin.x + col * cell, origin.y + row * cell, cell);
    }
  }

  private drawLanding(scene: Scene, drag: DragView): void {
    const slot = scene.state.tray[drag.slot];
    if (!slot || !drag.landing) {
      return;
    }
    const { ctx, layout } = this;
    const piece = getPiece(slot.pieceId);
    const color = scene.theme.blocks[slot.colorIndex] ?? scene.theme.text;
    const inset = layout.cell * 0.06;
    const size = layout.cell - inset * 2;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.4;
    for (const [row, col] of piece.cells) {
      const x = (drag.landing.col + col) * layout.cell + inset;
      const y = (drag.landing.row + row) * layout.cell + inset;
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, size * 0.22);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawDragged(scene: Scene, drag: DragView): void {
    const slot = scene.state.tray[drag.slot];
    if (!slot) {
      return;
    }
    const piece = getPiece(slot.pieceId);
    this.drawPiece(scene, piece, slot.colorIndex, drag, this.layout.cell);
  }

  private drawEffects(theme: Theme, patterns: boolean, now: number): void {
    for (const effect of this.effects) {
      if (now < effect.start) {
        continue;
      }
      const progress = Math.min(1, (now - effect.start) / effect.duration);
      switch (effect.kind) {
        case 'clear':
          this.drawClear(theme, patterns, effect, progress);
          break;
        case 'leaf':
          this.drawLeaf(theme, effect, progress);
          break;
        case 'bloom':
          this.drawBloom(theme, effect, progress);
          break;
        case 'text':
          this.drawFloatingText(theme, effect.text, progress);
          break;
      }
    }
  }

  private drawClear(theme: Theme, patterns: boolean, effect: ClearEffect, progress: number): void {
    const { ctx, layout } = this;
    const scale = 1 - easeOut(progress);
    ctx.globalAlpha = 1 - progress;
    for (const { index, colorValue } of effect.cells) {
      const size = layout.cell * scale;
      if (size < 1) {
        continue;
      }
      const x = (index % BOARD_SIZE) * layout.cell + (layout.cell - size) / 2;
      const y = Math.floor(index / BOARD_SIZE) * layout.cell + (layout.cell - size) / 2;
      const sprite = this.sprites.block(theme, colorValue - 1, layout.cell, patterns);
      ctx.drawImage(sprite, x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }

  private drawLeaf(theme: Theme, effect: LeafEffect, progress: number): void {
    const { ctx, layout } = this;
    const x = effect.x + effect.driftX * progress + Math.sin(progress * 6) * layout.cell * 0.1;
    const y = effect.y - effect.rise * easeOut(progress);
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.translate(x, y);
    ctx.rotate(effect.spin * progress);
    ctx.fillStyle = theme.leaf;
    ctx.beginPath();
    ctx.ellipse(0, 0, layout.cell * 0.14, layout.cell * 0.07, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBloom(theme: Theme, effect: BloomEffect, progress: number): void {
    const { ctx, layout } = this;
    const cx = ((effect.index % BOARD_SIZE) + 0.5) * layout.cell;
    const cy = (Math.floor(effect.index / BOARD_SIZE) + 0.5) * layout.cell;
    const open = easeOut(Math.min(1, progress * 1.6));
    const radius = layout.cell * 0.32 * open;
    ctx.save();
    ctx.globalAlpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
    ctx.translate(cx, cy);
    ctx.rotate(progress * 0.6);
    ctx.fillStyle = theme.bud;
    for (let petal = 0; petal < 5; petal++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.6, radius * 0.38, radius * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = theme.budCenter;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawFloatingText(theme: Theme, text: string, progress: number): void {
    const { ctx, layout } = this;
    const fontSize = Math.round(layout.cell * 0.55);
    const width = layout.cell * BOARD_SIZE;
    const y = layout.cell * 1.2 - layout.cell * 0.6 * easeOut(progress);
    ctx.save();
    ctx.globalAlpha = progress < 0.75 ? 1 : (1 - progress) / 0.25;
    ctx.font = `800 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textWidth = ctx.measureText(text).width + fontSize * 1.2;
    ctx.fillStyle = theme.panel;
    ctx.beginPath();
    ctx.roundRect(
      width / 2 - textWidth / 2,
      y - fontSize * 0.8,
      textWidth,
      fontSize * 1.6,
      fontSize,
    );
    ctx.fill();
    ctx.fillStyle = theme.text;
    ctx.fillText(text, width / 2, y);
    ctx.restore();
  }
}
