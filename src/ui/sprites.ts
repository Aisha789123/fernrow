import { BOARD_SIZE } from '../core/board';
import type { TileKind } from '../core/tiles';
import { shade, type Theme } from '../theme';
import { drawTile } from './tileArt';

/** Sizes of the board and tray, in CSS pixels, as the renderer lays them out. */
export interface BoardGeometry {
  readonly width: number;
  readonly height: number;
  readonly frame: number;
  readonly cell: number;
  readonly trayTop: number;
  readonly trayHeight: number;
}

function createCanvas(width: number, height: number, ratio: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width * ratio));
  canvas.height = Math.max(1, Math.ceil(height * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D is not available');
  }
  ctx.scale(ratio, ratio);
  return { canvas, ctx };
}

/** One distinct mark per color, so colors can be told apart without seeing them. */
function drawPattern(
  ctx: CanvasRenderingContext2D,
  colorIndex: number,
  color: string,
  x: number,
  y: number,
  size: number,
): void {
  const mid = size / 2;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1, size * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  switch (colorIndex % 6) {
    case 0:
      ctx.arc(x + mid, y + mid, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
      return;
    case 1:
      ctx.moveTo(x + size * 0.25, y + mid);
      ctx.lineTo(x + size * 0.75, y + mid);
      break;
    case 2:
      ctx.moveTo(x + size * 0.3, y + size * 0.3);
      ctx.lineTo(x + size * 0.7, y + size * 0.7);
      ctx.moveTo(x + size * 0.7, y + size * 0.3);
      ctx.lineTo(x + size * 0.3, y + size * 0.7);
      break;
    case 3:
      ctx.arc(x + mid, y + mid, size * 0.2, 0, Math.PI * 2);
      break;
    case 4:
      ctx.moveTo(x + mid, y + size * 0.25);
      ctx.lineTo(x + mid, y + size * 0.75);
      break;
    default:
      ctx.moveTo(x + mid, y + size * 0.28);
      ctx.lineTo(x + size * 0.72, y + size * 0.68);
      ctx.lineTo(x + size * 0.28, y + size * 0.68);
      ctx.closePath();
  }
  ctx.stroke();
}

/** A shiny block: light top, darker bottom edge, a small gloss spot and a soft rim. */
export function drawGlossyBlock(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  size: number,
): void {
  const inset = size * 0.05;
  const s = size - inset * 2;
  const left = x + inset;
  const top = y + inset;
  const radius = s * 0.22;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, top, s, s, radius);
  const body = ctx.createLinearGradient(0, top, 0, top + s);
  body.addColorStop(0, shade(color, 0.22));
  body.addColorStop(0.55, color);
  body.addColorStop(1, shade(color, -0.1));
  ctx.fillStyle = body;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = shade(color, -0.26);
  ctx.fillRect(left, top + s * 0.86, s, s * 0.14);
  ctx.fillStyle = shade(color, 0.45);
  ctx.fillRect(left, top, s, s * 0.08);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(left + s * 0.3, top + s * 0.26, s * 0.15, s * 0.08, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(left, top, s, s, radius);
  ctx.strokeStyle = shade(color, -0.3);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawWoodFrame(ctx: CanvasRenderingContext2D, theme: Theme, geometry: BoardGeometry) {
  const { width, frame } = geometry;
  const radius = frame * 1.6;
  const wood = ctx.createLinearGradient(0, 0, 0, width);
  wood.addColorStop(0, theme.woodLight);
  wood.addColorStop(0.5, theme.wood);
  wood.addColorStop(1, theme.woodDark);
  ctx.beginPath();
  ctx.roundRect(0, 0, width, width, radius);
  ctx.fillStyle = wood;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = theme.woodGrain;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = Math.max(1, frame * 0.08);
  for (let line = 1; line <= 3; line++) {
    const offset = (frame * line) / 4;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 6) {
      const wobble = Math.sin(x * 0.045 + line * 2) * frame * 0.06;
      ctx.lineTo(x, offset + wobble);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let x = 0; x <= width; x += 6) {
      const wobble = Math.sin(x * 0.04 + line) * frame * 0.06;
      ctx.lineTo(x, width - offset + wobble);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let y = 0; y <= width; y += 6) {
      const wobble = Math.sin(y * 0.05 + line * 3) * frame * 0.06;
      ctx.lineTo(offset + wobble, y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let y = 0; y <= width; y += 6) {
      const wobble = Math.sin(y * 0.043 + line * 5) * frame * 0.06;
      ctx.lineTo(width - offset + wobble, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(0.75, 0.75, width - 1.5, width - 1.5, radius);
  ctx.strokeStyle = theme.woodDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawSoil(ctx: CanvasRenderingContext2D, theme: Theme, geometry: BoardGeometry) {
  const { frame, cell } = geometry;
  const inner = cell * BOARD_SIZE;
  ctx.beginPath();
  ctx.roundRect(frame, frame, inner, inner, frame * 0.6);
  ctx.fillStyle = shade(theme.soil, -0.22);
  ctx.fill();

  const inset = cell * 0.05;
  const size = cell - inset * 2;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const x = frame + col * cell + inset;
      const y = frame + row * cell + inset;
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, size * 0.22);
      ctx.fillStyle = theme.soil;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const shadow = ctx.createLinearGradient(0, y, 0, y + size * 0.4);
      shadow.addColorStop(0, theme.soilShadow);
      shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadow;
      ctx.fillRect(x, y, size, size * 0.4);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(frame, frame, inner, inner, frame * 0.6);
  ctx.strokeStyle = theme.soilShadow;
  ctx.lineWidth = Math.max(2, frame * 0.25);
  ctx.stroke();
  ctx.restore();
}

function drawTrayPanel(ctx: CanvasRenderingContext2D, theme: Theme, geometry: BoardGeometry) {
  const { width, trayTop, trayHeight, cell } = geometry;
  ctx.beginPath();
  ctx.roundRect(0, trayTop, width, trayHeight, cell * 0.5);
  ctx.fillStyle = theme.panel;
  ctx.globalAlpha = theme.id === 'light' ? 0.6 : 0.45;
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * Caches everything that only changes on resize or theme switch, so a frame is mostly a few
 * image copies.
 */
export class SpriteCache {
  private readonly blocks = new Map<string, HTMLCanvasElement>();
  private background: HTMLCanvasElement | null = null;
  private theme: Theme | null = null;
  private ratio = 1;

  reset(ratio: number): void {
    this.ratio = ratio;
    this.blocks.clear();
    this.background = null;
  }

  private checkTheme(theme: Theme): void {
    if (this.theme !== theme) {
      this.theme = theme;
      this.blocks.clear();
      this.background = null;
    }
  }

  block(theme: Theme, colorIndex: number, size: number, patterns: boolean): HTMLCanvasElement {
    this.checkTheme(theme);
    const key = `${colorIndex}|${Math.round(size * 4)}|${patterns}`;
    let sprite = this.blocks.get(key);
    if (!sprite) {
      const { canvas, ctx } = createCanvas(size, size, this.ratio);
      const color = theme.blocks[colorIndex] ?? theme.text;
      drawGlossyBlock(ctx, color, 0, 0, size);
      if (patterns) {
        const inset = size * 0.05;
        drawPattern(ctx, colorIndex, shade(color, -0.45), inset, inset, size - inset * 2);
      }
      sprite = canvas;
      this.blocks.set(key, sprite);
    }
    return sprite;
  }

  tile(kind: TileKind, size: number, cracked = false): HTMLCanvasElement {
    const key = `tile|${kind}|${cracked}|${Math.round(size * 4)}`;
    let sprite = this.blocks.get(key);
    if (!sprite) {
      const { canvas, ctx } = createCanvas(size, size, this.ratio);
      drawTile(ctx, kind, 0, 0, size, cracked);
      sprite = canvas;
      this.blocks.set(key, sprite);
    }
    return sprite;
  }

  boardBackground(theme: Theme, geometry: BoardGeometry): HTMLCanvasElement {
    this.checkTheme(theme);
    if (!this.background) {
      const { canvas, ctx } = createCanvas(geometry.width, geometry.height, this.ratio);
      drawWoodFrame(ctx, theme, geometry);
      drawSoil(ctx, theme, geometry);
      drawTrayPanel(ctx, theme, geometry);
      this.background = canvas;
    }
    return this.background;
  }
}
