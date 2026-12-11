import { BOARD_SIZE, cellIndex } from '../core/board';
import { type GameState, TRAY_SIZE, type TrayPiece } from '../core/game';
import { getPiece, type Piece, pieceSize } from '../core/pieces';
import { BLOCKED, type Tile } from '../core/tiles';
import { shade, type Theme } from '../theme';
import { EffectLayer, type MoveEffectInput } from './effects';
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
  /** What an aimed power-up can target, so the targets can be marked. */
  readonly aim: Aim;
}

export type Aim = 'tray' | 'cells' | 'rows' | 'cols' | null;

const MAX_WIDTH = 480;
const SIDE_MARGIN = 32;
const FRAME_SHARE = 0.04;
const TRAY_GAP_CELLS = 0.45;
const TRAY_HEIGHT_CELLS = 2.8;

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

export class GameRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly sprites = new SpriteCache();
  private readonly effects = new EffectLayer(this.sprites);
  private layout: Layout = computeLayout(400);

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
    this.effects.setCellSize(this.layout.cell);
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

  addMove(input: MoveEffectInput): void {
    this.effects.addMove(input);
  }

  popTray(now: number): void {
    this.effects.popTray(now);
  }

  hasEffects(now: number): boolean {
    return this.effects.isActive(now);
  }

  draw(scene: Scene, now: number): void {
    const { ctx, layout } = this;
    ctx.clearRect(0, 0, layout.width, layout.height);
    const shake = this.effects.shakeOffset(now);
    ctx.save();
    ctx.translate(shake.x, shake.y);
    ctx.drawImage(
      this.sprites.boardBackground(scene.theme, layout),
      0,
      0,
      layout.width,
      layout.height,
    );

    ctx.save();
    ctx.translate(layout.frame, layout.frame);
    this.drawBoardContents(scene, now);
    if (scene.drag) {
      this.drawLanding(scene, scene.drag);
    }
    this.drawAim(scene, now);
    ctx.restore();

    this.drawTray(scene, now);
    if (scene.drag) {
      this.drawDragged(scene, scene.drag);
    }
    if (scene.returning) {
      this.drawDragged(scene, scene.returning);
    }

    ctx.save();
    ctx.translate(layout.frame, layout.frame);
    this.effects.draw(ctx, scene.theme, scene.patterns, now);
    ctx.restore();
    ctx.restore();
  }

  private drawBlock(scene: Scene, colorIndex: number, x: number, y: number, size: number): void {
    const sprite = this.sprites.block(scene.theme, colorIndex, size, scene.patterns);
    this.ctx.drawImage(sprite, x, y, size, size);
  }

  /** A board cell: a block, a block with a tile on it, or a stone or weed on its own. */
  private drawCell(
    scene: Scene,
    value: number,
    tile: Tile | null,
    x: number,
    y: number,
    size: number,
  ): void {
    if (value !== BLOCKED) {
      this.drawBlock(scene, value - 1, x, y, size);
    }
    if (tile) {
      const cracked = tile.kind === 'stone' && tile.cracked;
      this.ctx.drawImage(this.sprites.tile(tile.kind, size, cracked), x, y, size, size);
    }
  }

  private drawBoardContents(scene: Scene, now: number): void {
    const { cell } = this.layout;
    const { state } = scene;
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const index = cellIndex(row, col);
        const value = state.board[index] ?? 0;
        if (value !== 0) {
          const size = cell * this.effects.placeScale(index, now);
          const offset = (cell - size) / 2;
          const tile = state.tiles[index] ?? null;
          this.drawCell(scene, value, tile, col * cell + offset, row * cell + offset, size);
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

  private drawTray(scene: Scene, now: number): void {
    const { ctx, layout } = this;
    const { state, theme } = scene;
    const hiddenSlot = scene.drag?.slot ?? scene.returning?.slot ?? null;

    if (scene.aim === 'tray') {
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
      const scale = this.effects.trayScale(i, now);
      if (scale <= 0.01) {
        return;
      }
      const piece = getPiece(slot.pieceId);
      const origin = this.trayPieceOrigin(i, piece);
      const size = pieceSize(piece);
      const centerX = origin.x + (size.cols * layout.trayCell) / 2;
      const centerY = origin.y + (size.rows * layout.trayCell) / 2;
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(scale, scale);
      ctx.translate(-centerX, -centerY);
      ctx.globalAlpha = state.status === 'over' ? 0.45 : 1;
      this.drawPiece(scene, piece, slot.colorIndex, origin, layout.trayCell, slot.tile);
      ctx.restore();
    });
  }

  /** Pulsing dashed outlines on everything an aimed shovel or rake can be used on. */
  private drawAim(scene: Scene, now: number): void {
    const { aim, state, theme } = scene;
    if (aim !== 'cells' && aim !== 'rows' && aim !== 'cols') {
      return;
    }
    const { ctx, layout } = this;
    const { cell } = layout;
    const size = cell * BOARD_SIZE;
    ctx.save();
    ctx.strokeStyle = theme.id === 'light' ? '#FFFFFF' : '#F9C846';
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(now / 180);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    for (let i = 0; i < BOARD_SIZE; i++) {
      if (aim === 'rows') {
        ctx.strokeRect(2, i * cell + 3, size - 4, cell - 6);
      } else if (aim === 'cols') {
        ctx.strokeRect(i * cell + 3, 2, cell - 6, size - 4);
      } else {
        for (let col = 0; col < BOARD_SIZE; col++) {
          if (state.board[cellIndex(i, col)] !== 0) {
            ctx.strokeRect(col * cell + 4, i * cell + 4, cell - 8, cell - 8);
          }
        }
      }
    }
    ctx.restore();
  }

  private drawPiece(
    scene: Scene,
    piece: Piece,
    colorIndex: number,
    origin: Point,
    cell: number,
    tile?: TrayPiece['tile'],
  ): void {
    piece.cells.forEach(([row, col], i) => {
      const x = origin.x + col * cell;
      const y = origin.y + row * cell;
      this.drawBlock(scene, colorIndex, x, y, cell);
      if (tile && tile.cell === i) {
        this.ctx.drawImage(this.sprites.tile(tile.kind, cell), x, y, cell, cell);
      }
    });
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
    this.drawPiece(scene, piece, slot.colorIndex, drag, this.layout.cell, slot.tile);
  }
}
