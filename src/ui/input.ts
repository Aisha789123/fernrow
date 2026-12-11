import { type Piece, pieceSize } from '../core/pieces';
import type { CellPosition, DragView, GameRenderer, Point } from './render';

export interface DragHandlers {
  pieceInSlot(slot: number): Piece | null;
  canDrop(slot: number, landing: CellPosition): boolean;
  drop(slot: number, landing: CellPosition): void;
  /** Used instead of dragging while a power-up is aimed at the tray. */
  tapSlot(slot: number): boolean;
  /** Used while a power-up is aimed at the board; returns whether the tap was taken. */
  tapBoard(cell: CellPosition): boolean;
  changed(): void;
}

interface ActiveDrag {
  readonly pointerId: number;
  readonly slot: number;
  readonly piece: Piece;
  readonly lift: number;
  view: DragView;
}

interface ReturningPiece {
  readonly slot: number;
  readonly from: Point;
  readonly to: Point;
  readonly start: number;
}

const RETURN_DURATION = 180;
/** How far above a finger the piece floats, in cells, so the finger does not hide it. */
const TOUCH_LIFT_CELLS = 1;

export class DragController {
  private active: ActiveDrag | null = null;
  private returning: ReturningPiece | null = null;
  private readonly abort = new AbortController();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly renderer: GameRenderer,
    private readonly handlers: DragHandlers,
  ) {
    const options = { signal: this.abort.signal };
    canvas.addEventListener('pointerdown', (event) => this.onDown(event), options);
    canvas.addEventListener('pointermove', (event) => this.onMove(event), options);
    canvas.addEventListener('pointerup', (event) => this.onUp(event), options);
    canvas.addEventListener('pointercancel', (event) => this.onCancel(event), options);
  }

  destroy(): void {
    this.abort.abort();
  }

  dragView(): DragView | null {
    return this.active?.view ?? null;
  }

  returningView(now: number): DragView | null {
    if (!this.returning) {
      return null;
    }
    const { slot, from, to, start } = this.returning;
    const progress = Math.min(1, (now - start) / RETURN_DURATION);
    if (progress >= 1) {
      this.returning = null;
      return null;
    }
    return {
      slot,
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress,
      landing: null,
    };
  }

  isBusy(): boolean {
    return this.active !== null || this.returning !== null;
  }

  private localPoint(event: PointerEvent): Point {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private onDown(event: PointerEvent): void {
    if (this.active || !event.isPrimary) {
      return;
    }
    const point = this.localPoint(event);
    const slot = this.renderer.slotAt(point);
    if (slot === null) {
      const cell = this.renderer.cellAt(point);
      if (cell && this.handlers.tapBoard(cell)) {
        event.preventDefault();
      }
      return;
    }
    if (this.handlers.tapSlot(slot)) {
      return;
    }
    const piece = this.handlers.pieceInSlot(slot);
    if (!piece) {
      return;
    }
    event.preventDefault();
    this.canvas.setPointerCapture(event.pointerId);
    this.returning = null;
    const lift =
      event.pointerType === 'touch' ? this.renderer.getLayout().cell * TOUCH_LIFT_CELLS : 0;
    this.active = {
      pointerId: event.pointerId,
      slot,
      piece,
      lift,
      view: this.viewAt(slot, piece, lift, point),
    };
    this.handlers.changed();
  }

  private onMove(event: PointerEvent): void {
    if (!this.active || event.pointerId !== this.active.pointerId) {
      return;
    }
    const { slot, piece, lift } = this.active;
    this.active.view = this.viewAt(slot, piece, lift, this.localPoint(event));
    this.handlers.changed();
  }

  private onUp(event: PointerEvent): void {
    if (!this.active || event.pointerId !== this.active.pointerId) {
      return;
    }
    const { slot, view } = this.active;
    this.active = null;
    if (view.landing) {
      this.handlers.drop(slot, view.landing);
    } else {
      this.sendBack(slot, view);
    }
    this.handlers.changed();
  }

  private onCancel(event: PointerEvent): void {
    if (!this.active || event.pointerId !== this.active.pointerId) {
      return;
    }
    const { slot, view } = this.active;
    this.active = null;
    this.sendBack(slot, view);
    this.handlers.changed();
  }

  private sendBack(slot: number, view: DragView): void {
    const piece = this.handlers.pieceInSlot(slot);
    if (!piece) {
      return;
    }
    this.returning = {
      slot,
      from: { x: view.x, y: view.y },
      to: this.renderer.trayPieceOrigin(slot, piece),
      start: performance.now(),
    };
  }

  /** With a mouse the pointer holds the middle of the piece; a finger holds it from below. */
  private viewAt(slot: number, piece: Piece, lift: number, point: Point): DragView {
    const { cell } = this.renderer.getLayout();
    const size = pieceSize(piece);
    const width = size.cols * cell;
    const height = size.rows * cell;
    const x = point.x - width / 2;
    const y = lift > 0 ? point.y - height - lift : point.y - height / 2;
    const landing = this.renderer.nearestCell({ x, y });
    return {
      slot,
      x,
      y,
      landing: this.handlers.canDrop(slot, landing) ? landing : null,
    };
  }
}
