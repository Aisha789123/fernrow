import type { TileKind } from '../core/tiles';

/** Hand-drawn tiles. Each function draws into a square of `size` at (x, y). */

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawStone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  cracked: boolean,
) {
  const inset = s * 0.07;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.2, y + inset);
  ctx.quadraticCurveTo(x + s * 0.55, y, x + s - inset * 1.2, y + s * 0.22);
  ctx.quadraticCurveTo(x + s, y + s * 0.6, x + s * 0.82, y + s - inset);
  ctx.quadraticCurveTo(x + s * 0.45, y + s, x + inset * 1.4, y + s * 0.86);
  ctx.quadraticCurveTo(x, y + s * 0.4, x + s * 0.2, y + inset);
  ctx.closePath();
  const body = ctx.createLinearGradient(0, y, 0, y + s);
  body.addColorStop(0, '#C9C4BC');
  body.addColorStop(1, '#8D877E');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = '#6E6860';
  ctx.lineWidth = Math.max(1, s * 0.04);
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.36, y + s * 0.3, s * 0.16, s * 0.08, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(80, 74, 66, 0.35)';
  circle(ctx, x + s * 0.68, y + s * 0.62, s * 0.06);
  circle(ctx, x + s * 0.4, y + s * 0.7, s * 0.04);
  ctx.restore();
  if (cracked) {
    ctx.strokeStyle = '#4F4A43';
    ctx.lineWidth = Math.max(1.2, s * 0.05);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y + s * 0.1);
    ctx.lineTo(x + s * 0.42, y + s * 0.38);
    ctx.lineTo(x + s * 0.58, y + s * 0.52);
    ctx.lineTo(x + s * 0.46, y + s * 0.88);
    ctx.moveTo(x + s * 0.58, y + s * 0.52);
    ctx.lineTo(x + s * 0.82, y + s * 0.6);
    ctx.stroke();
  }
}

function drawWeed(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = '#6B4D35';
  ctx.beginPath();
  ctx.ellipse(x + s / 2, y + s * 0.82, s * 0.34, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  const blades: [number, number, string][] = [
    [-0.75, 0.42, '#3F8A3F'],
    [-0.3, 0.5, '#4FA24C'],
    [0.15, 0.48, '#3F8A3F'],
    [0.6, 0.44, '#5CB35A'],
    [0.95, 0.34, '#4FA24C'],
  ];
  for (const [lean, height, color] of blades) {
    ctx.fillStyle = color;
    ctx.beginPath();
    const baseX = x + s * (0.5 + lean * 0.22);
    ctx.moveTo(baseX - s * 0.06, y + s * 0.82);
    ctx.quadraticCurveTo(
      baseX + lean * s * 0.05,
      y + s * (0.82 - height),
      baseX + lean * s * 0.18,
      y + s * (0.78 - height),
    );
    ctx.quadraticCurveTo(
      baseX + lean * s * 0.02,
      y + s * (0.8 - height * 0.5),
      baseX + s * 0.06,
      y + s * 0.82,
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#F2CC5B';
  circle(ctx, x + s * 0.3, y + s * 0.32, s * 0.05);
}

function drawIce(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const inset = s * 0.05;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, s - inset * 2, s - inset * 2, s * 0.2);
  ctx.fillStyle = 'rgba(214, 240, 255, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.stroke();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.2, y + s * 0.55);
  ctx.lineTo(x + s * 0.55, y + s * 0.2);
  ctx.moveTo(x + s * 0.35, y + s * 0.78);
  ctx.lineTo(x + s * 0.8, y + s * 0.33);
  ctx.stroke();
  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(200, 90, 130, 0.6)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  for (let petal = 0; petal < 5; petal++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.17, s * 0.1, s * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#F9C846';
  circle(ctx, cx, cy, s * 0.1);
  ctx.fillStyle = '#E8A21E';
  circle(ctx, cx + s * 0.03, cy + s * 0.03, s * 0.04);
}

function drawGoldenSeed(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const body = ctx.createLinearGradient(cx - s * 0.2, cy - s * 0.3, cx + s * 0.2, cy + s * 0.3);
  body.addColorStop(0, '#FFE58A');
  body.addColorStop(0.5, '#F5C033');
  body.addColorStop(1, '#C98A12');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.3);
  ctx.bezierCurveTo(cx + s * 0.28, cy - s * 0.1, cx + s * 0.2, cy + s * 0.28, cx, cy + s * 0.3);
  ctx.bezierCurveTo(cx - s * 0.2, cy + s * 0.28, cx - s * 0.28, cy - s * 0.1, cx, cy - s * 0.3);
  ctx.fill();
  ctx.strokeStyle = '#A9720C';
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.07, cy - s * 0.08, s * 0.04, s * 0.09, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  for (const [dx, dy, r] of [
    [0.3, -0.28, 0.035],
    [-0.3, 0.2, 0.025],
  ] as const) {
    circle(ctx, cx + dx * s, cy + dy * s, r * s);
  }
}

function drawBee(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cx = x + s / 2;
  const cy = y + s * 0.54;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeStyle = 'rgba(90, 120, 160, 0.6)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * s * 0.1, cy - s * 0.2, s * 0.1, s * 0.14, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 0.24, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#F9C846';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#3A2E22';
  ctx.fillRect(cx - s * 0.06, cy - s * 0.2, s * 0.07, s * 0.4);
  ctx.fillRect(cx + s * 0.08, cy - s * 0.2, s * 0.06, s * 0.4);
  ctx.restore();
  ctx.strokeStyle = '#3A2E22';
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 0.24, s * 0.18, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3A2E22';
  circle(ctx, cx - s * 0.16, cy - s * 0.03, s * 0.03);
}

/** Draws a tile at full cell size; ice is drawn over a block, the rest stand on their own. */
export function drawTile(
  ctx: CanvasRenderingContext2D,
  kind: TileKind,
  x: number,
  y: number,
  size: number,
  cracked = false,
): void {
  switch (kind) {
    case 'stone':
      drawStone(ctx, x, y, size, cracked);
      return;
    case 'weed':
      drawWeed(ctx, x, y, size);
      return;
    case 'ice':
      drawIce(ctx, x, y, size);
      return;
    case 'flower':
      drawFlower(ctx, x, y, size);
      return;
    case 'goldenSeed':
      drawGoldenSeed(ctx, x, y, size);
      return;
    case 'bee':
      drawBee(ctx, x, y, size);
      return;
  }
}

/** Shard and bit colors for the burst when a tile disappears. */
export const TILE_BURST_COLORS: Record<TileKind, readonly string[]> = {
  stone: ['#B5AFA6', '#8D877E', '#D8D3CB'],
  weed: ['#3F8A3F', '#5CB35A', '#6B4D35'],
  ice: ['#D6F0FF', '#FFFFFF', '#A7DBF7'],
  flower: ['#FFFFFF', '#F9C846', '#F6B7CB'],
  goldenSeed: ['#FFE58A', '#F5C033', '#FFFFFF'],
  bee: ['#F9C846', '#3A2E22', '#FFFFFF'],
};
