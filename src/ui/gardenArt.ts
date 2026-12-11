import type { SpecialPlant } from '../core/garden';
import type { GrowthStage, PlantId, Visitor, ZoneId } from '../core/garden2';
import type { DecorationId } from '../core/rewards';
import { shade, type Theme } from '../theme';

/** Everything in the garden scene, drawn with code. Positions are fractions of the scene size. */

export interface ScenePoint {
  readonly x: number;
  readonly y: number;
}

/** Where each spot sits in the scene, zone after zone in the order of the garden's spots. */
export const SPOT_POSITIONS: readonly ScenePoint[] = [
  { x: 0.13, y: 0.9 },
  { x: 0.31, y: 0.93 },
  { x: 0.69, y: 0.93 },
  { x: 0.87, y: 0.9 },
  { x: 0.5, y: 0.78 },
  { x: 0.12, y: 0.62 },
  { x: 0.25, y: 0.62 },
  { x: 0.38, y: 0.62 },
  { x: 0.62, y: 0.62 },
  { x: 0.75, y: 0.62 },
  { x: 0.88, y: 0.62 },
  { x: 0.54, y: 0.34 },
  { x: 0.92, y: 0.34 },
  { x: 0.57, y: 0.49 },
  { x: 0.9, y: 0.49 },
  { x: 0.13, y: 0.34 },
  { x: 0.25, y: 0.34 },
  { x: 0.37, y: 0.34 },
  { x: 0.19, y: 0.45 },
  { x: 0.31, y: 0.45 },
];

/** The four places of honour for streak plants, beside the lawn. */
export const HONOUR_POSITIONS: readonly ScenePoint[] = [
  { x: 0.08, y: 0.75 },
  { x: 0.24, y: 0.77 },
  { x: 0.76, y: 0.77 },
  { x: 0.92, y: 0.75 },
];

/** The area of each zone, used to cover closed zones and place their open buttons. */
export const ZONE_AREAS: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  frontLawn: { x: 0, y: 0.72, w: 1, h: 0.28 },
  flowerBeds: { x: 0, y: 0.53, w: 1, h: 0.17 },
  pond: { x: 0.48, y: 0.24, w: 0.52, h: 0.29 },
  greenhouse: { x: 0, y: 0.22, w: 0.47, h: 0.31 },
};

export const SCENE_RATIO = 1.45;

const BARK = '#9C7350';

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, angle: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, length, length * 0.42, angle, 0, Math.PI * 2);
  ctx.fill();
}

function stem(ctx: CanvasRenderingContext2D, x: number, base: number, top: number, width: number) {
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + width, (base + top) / 2, x, top);
  ctx.stroke();
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: Theme,
  time: number,
  unlocked: readonly ZoneId[],
): void {
  const night = theme.id === 'dark';
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.2);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height * 0.2);
  ctx.fillStyle = night ? '#F4F1FF' : '#FFE58A';
  circle(ctx, width * 0.84, height * 0.07, width * 0.055);
  if (night) {
    ctx.fillStyle = theme.skyTop;
    circle(ctx, width * 0.865, height * 0.06, width * 0.05);
  }

  const grass = ctx.createLinearGradient(0, height * 0.18, 0, height);
  grass.addColorStop(0, night ? '#2E5A46' : '#A8D892');
  grass.addColorStop(1, night ? '#234537' : '#7CBF5F');
  ctx.fillStyle = grass;
  ctx.fillRect(0, height * 0.18, width, height * 0.82);

  ctx.fillStyle = night ? '#6B5A48' : '#E9D7B4';
  ctx.beginPath();
  ctx.moveTo(width * 0.42, height);
  ctx.bezierCurveTo(
    width * 0.44,
    height * 0.8,
    width * 0.56,
    height * 0.72,
    width * 0.5,
    height * 0.53,
  );
  ctx.bezierCurveTo(
    width * 0.46,
    height * 0.5,
    width * 0.32,
    height * 0.5,
    width * 0.27,
    height * 0.47,
  );
  ctx.lineTo(width * 0.33, height * 0.47);
  ctx.bezierCurveTo(
    width * 0.4,
    height * 0.5,
    width * 0.6,
    height * 0.5,
    width * 0.58,
    height * 0.53,
  );
  ctx.bezierCurveTo(width * 0.62, height * 0.72, width * 0.52, height * 0.8, width * 0.58, height);
  ctx.closePath();
  ctx.fill();

  drawFence(ctx, width, height, night);
  drawFlowerBeds(ctx, width, height, theme);
  drawPond(ctx, width, height, time, night);
  drawGreenhouse(ctx, width, height, night);

  for (const zone of Object.keys(ZONE_AREAS) as ZoneId[]) {
    if (!unlocked.includes(zone)) {
      const area = ZONE_AREAS[zone];
      ctx.fillStyle = night ? 'rgba(20, 24, 40, 0.55)' : 'rgba(255, 250, 240, 0.55)';
      ctx.beginPath();
      ctx.roundRect(
        area.x * width + 4,
        area.y * height + 4,
        area.w * width - 8,
        area.h * height - 8,
        18,
      );
      ctx.fill();
    }
  }
}

function drawFence(ctx: CanvasRenderingContext2D, width: number, height: number, night: boolean) {
  const top = height * 0.16;
  ctx.fillStyle = night ? '#8A7A68' : '#FFF4E0';
  ctx.strokeStyle = night ? '#5E5244' : '#D8C3A0';
  ctx.lineWidth = 1.5;
  ctx.fillRect(0, top + height * 0.02, width, height * 0.012);
  ctx.fillRect(0, top + height * 0.045, width, height * 0.012);
  for (let x = width * 0.02; x < width; x += width * 0.07) {
    ctx.beginPath();
    ctx.moveTo(x, top + height * 0.07);
    ctx.lineTo(x, top + height * 0.01);
    ctx.lineTo(x + width * 0.018, top);
    ctx.lineTo(x + width * 0.036, top + height * 0.01);
    ctx.lineTo(x + width * 0.036, top + height * 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawFlowerBeds(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: Theme,
) {
  ctx.fillStyle = theme.woodDark;
  for (const left of [0.05, 0.55]) {
    ctx.beginPath();
    ctx.roundRect(width * left, height * 0.575, width * 0.4, height * 0.07, 12);
    ctx.fill();
    ctx.fillStyle = theme.soil;
    ctx.beginPath();
    ctx.roundRect(width * left + 4, height * 0.575 + 4, width * 0.4 - 8, height * 0.07 - 8, 10);
    ctx.fill();
    ctx.fillStyle = theme.woodDark;
  }
}

function drawPond(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  night: boolean,
) {
  const cx = width * 0.73;
  const cy = height * 0.415;
  const rx = width * 0.2;
  const ry = height * 0.065;
  ctx.fillStyle = night ? '#5E6F86' : '#C9C4BC';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 6, ry + 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const water = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
  water.addColorStop(0, night ? '#2B4A78' : '#8EC5E8');
  water.addColorStop(1, night ? '#1C3358' : '#5AB0F0');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const shift = Math.sin(time / 900 + i * 2) * rx * 0.15;
    const y = cy - ry * 0.4 + i * ry * 0.35;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.4 + shift + i * 10, y);
    ctx.lineTo(cx - rx * 0.15 + shift + i * 10, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#5DAE5B';
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.45, cy + ry * 0.15, rx * 0.13, ry * 0.28, 0, 0.3, Math.PI * 2);
  ctx.lineTo(cx + rx * 0.45, cy + ry * 0.15);
  ctx.fill();
}

function drawGreenhouse(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  night: boolean,
) {
  const left = width * 0.05;
  const top = height * 0.27;
  const w = width * 0.38;
  const h = height * 0.21;
  ctx.fillStyle = night ? 'rgba(150, 200, 230, 0.22)' : 'rgba(220, 245, 255, 0.6)';
  ctx.strokeStyle = night ? '#A8C6D8' : '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(left, top + h * 0.25);
  ctx.lineTo(left + w / 2, top - h * 0.12);
  ctx.lineTo(left + w, top + h * 0.25);
  ctx.lineTo(left + w, top + h);
  ctx.lineTo(left, top + h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(left + (w * i) / 4, top + h * 0.12);
    ctx.lineTo(left + (w * i) / 4, top + h);
    ctx.stroke();
  }
}

function drawFern(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  s: number,
  color: string,
) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const angle of [-0.85, -0.42, 0, 0.42, 0.85]) {
    const length = s * (0.42 - Math.abs(angle) * 0.12);
    ctx.save();
    ctx.translate(x, base);
    ctx.rotate(angle);
    stem(ctx, 0, 0, -length, s * 0.025);
    for (let step = 1; step <= 5; step++) {
      const along = (-length * step) / 6;
      const size = s * 0.05 * (1 - step / 8);
      leaf(ctx, -size, along, size, 0.5);
      leaf(ctx, size, along, size, -0.5);
    }
    ctx.restore();
  }
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  s: number,
  canopy: string,
  scale: number,
) {
  ctx.fillStyle = BARK;
  ctx.beginPath();
  ctx.roundRect(x - s * 0.04 * scale, base - s * 0.3, s * 0.08 * scale, s * 0.3, s * 0.02);
  ctx.fill();
  const top = base - s * 0.38 * scale;
  ctx.fillStyle = canopy;
  circle(ctx, x, top, s * 0.17 * scale);
  circle(ctx, x - s * 0.13 * scale, top + s * 0.07, s * 0.12 * scale);
  circle(ctx, x + s * 0.13 * scale, top + s * 0.07, s * 0.12 * scale);
  ctx.fillStyle = shade(canopy, 0.25);
  circle(ctx, x - s * 0.05 * scale, top - s * 0.05 * scale, s * 0.06 * scale);
}

function drawGrown(
  ctx: CanvasRenderingContext2D,
  kind: PlantId | SpecialPlant,
  x: number,
  base: number,
  s: number,
  theme: Theme,
): void {
  ctx.strokeStyle = theme.leaf;
  ctx.fillStyle = theme.leaf;
  switch (kind) {
    case 'fern':
      drawFern(ctx, x, base, s, theme.leaf);
      return;
    case 'goldenFern':
      drawFern(ctx, x, base, s, '#E0B84A');
      return;
    case 'tulip': {
      stem(ctx, x, base, base - s * 0.4, s * 0.03);
      leaf(ctx, x - s * 0.07, base - s * 0.1, s * 0.11, -1.1);
      leaf(ctx, x + s * 0.07, base - s * 0.14, s * 0.11, 1.1);
      const top = base - s * 0.46;
      ctx.fillStyle = '#E8798F';
      leaf(ctx, x - s * 0.05, top, s * 0.1, 1.35);
      leaf(ctx, x + s * 0.05, top, s * 0.1, -1.35);
      ctx.fillStyle = shade('#E8798F', 0.2);
      leaf(ctx, x, top - s * 0.01, s * 0.1, Math.PI / 2);
      return;
    }
    case 'rose': {
      stem(ctx, x, base, base - s * 0.42, s * 0.03);
      leaf(ctx, x - s * 0.07, base - s * 0.16, s * 0.09, -0.7);
      leaf(ctx, x + s * 0.07, base - s * 0.24, s * 0.09, 0.7);
      const top = base - s * 0.47;
      ctx.fillStyle = '#D9475F';
      circle(ctx, x, top, s * 0.11);
      ctx.strokeStyle = shade('#D9475F', -0.3);
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath();
      ctx.arc(x, top, s * 0.06, 0.4, Math.PI * 1.7);
      ctx.stroke();
      return;
    }
    case 'sunflower': {
      stem(ctx, x, base, base - s * 0.45, s * 0.035);
      leaf(ctx, x - s * 0.08, base - s * 0.18, s * 0.1, -0.5);
      leaf(ctx, x + s * 0.08, base - s * 0.25, s * 0.1, 0.5);
      const top = base - s * 0.5;
      ctx.fillStyle = '#F2C94C';
      for (let petal = 0; petal < 12; petal++) {
        const angle = (petal / 12) * Math.PI * 2;
        leaf(ctx, x + Math.cos(angle) * s * 0.1, top + Math.sin(angle) * s * 0.1, s * 0.07, angle);
      }
      ctx.fillStyle = '#8A5A3B';
      circle(ctx, x, top, s * 0.075);
      return;
    }
    case 'lavender':
      for (const offset of [-0.09, 0, 0.09]) {
        const stemX = x + offset * s;
        const top = base - s * (0.42 - Math.abs(offset));
        ctx.strokeStyle = theme.leaf;
        stem(ctx, stemX, base, top, s * 0.018);
        ctx.fillStyle = '#A78BDB';
        for (let bud = 0; bud < 6; bud++) {
          circle(ctx, stemX + (bud % 2 ? 1 : -1) * s * 0.012, top + bud * s * 0.03, s * 0.026);
        }
      }
      return;
    case 'smallTree':
      drawTree(ctx, x, base, s, theme.leaf, 1);
      return;
    case 'cherryTree':
      drawTree(ctx, x, base, s, '#F4B6C8', 1.05);
      return;
    case 'moonflower': {
      stem(ctx, x, base, base - s * 0.38, s * 0.03);
      const top = base - s * 0.44;
      ctx.fillStyle = 'rgba(207, 200, 245, 0.45)';
      circle(ctx, x, top, s * 0.2);
      ctx.fillStyle = '#F4F1FF';
      for (let petal = 0; petal < 5; petal++) {
        const angle = (petal / 5) * Math.PI * 2 - Math.PI / 2;
        leaf(
          ctx,
          x + Math.cos(angle) * s * 0.08,
          top + Math.sin(angle) * s * 0.08,
          s * 0.09,
          angle,
        );
      }
      ctx.fillStyle = '#CFC8F5';
      circle(ctx, x, top, s * 0.04);
      return;
    }
    case 'oldOak':
      drawTree(ctx, x, base, s, '#4F8A5B', 1.3);
      return;
  }
}

/** A plant at its growth stage. `sway` tilts it a little, for a breeze. */
export function drawPlant(
  ctx: CanvasRenderingContext2D,
  kind: PlantId | SpecialPlant,
  stage: GrowthStage,
  x: number,
  base: number,
  size: number,
  theme: Theme,
  sway: number,
): void {
  ctx.fillStyle = shade(theme.soil, -0.15);
  ctx.beginPath();
  ctx.ellipse(x, base, size * 0.2, size * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, base);
  ctx.rotate(sway);
  ctx.translate(-x, -base);
  ctx.strokeStyle = theme.leaf;
  ctx.fillStyle = theme.leaf;
  if (stage === 0) {
    ctx.fillStyle = '#A47B55';
    leaf(ctx, x, base - size * 0.03, size * 0.05, 0.3);
  } else if (stage === 1) {
    stem(ctx, x, base, base - size * 0.16, size * 0.025);
    leaf(ctx, x - size * 0.05, base - size * 0.16, size * 0.06, -0.4);
    leaf(ctx, x + size * 0.05, base - size * 0.18, size * 0.06, 0.4);
  } else {
    const scale = stage === 2 ? 0.65 : 1;
    ctx.translate(x, base);
    ctx.scale(scale, scale);
    ctx.translate(-x, -base);
    drawGrown(ctx, kind, x, base, size, theme);
  }
  ctx.restore();
}

export function drawDecoration(
  ctx: CanvasRenderingContext2D,
  decoration: DecorationId,
  x: number,
  base: number,
  s: number,
  theme: Theme,
  time: number,
): void {
  const night = theme.id === 'dark';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.beginPath();
  ctx.ellipse(x, base, s * 0.28, s * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  switch (decoration) {
    case 'bench':
      ctx.fillStyle = '#55361F';
      ctx.fillRect(x - s * 0.26, base - s * 0.16, s * 0.04, s * 0.16);
      ctx.fillRect(x + s * 0.22, base - s * 0.16, s * 0.04, s * 0.16);
      ctx.fillStyle = '#BC8552';
      ctx.fillRect(x - s * 0.3, base - s * 0.2, s * 0.6, s * 0.06);
      ctx.fillRect(x - s * 0.3, base - s * 0.34, s * 0.6, s * 0.06);
      ctx.fillStyle = '#8C5A32';
      ctx.fillRect(x - s * 0.24, base - s * 0.34, s * 0.03, s * 0.14);
      ctx.fillRect(x + s * 0.21, base - s * 0.34, s * 0.03, s * 0.14);
      return;
    case 'lantern': {
      ctx.fillStyle = '#3A4A44';
      ctx.fillRect(x - s * 0.02, base - s * 0.5, s * 0.04, s * 0.5);
      if (night) {
        ctx.fillStyle = 'rgba(249, 200, 70, 0.25)';
        circle(ctx, x, base - s * 0.5, s * (0.26 + Math.sin(time / 500) * 0.02));
      }
      ctx.fillStyle = '#F9C846';
      ctx.fillRect(x - s * 0.08, base - s * 0.6, s * 0.16, s * 0.16);
      ctx.strokeStyle = '#3A4A44';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - s * 0.08, base - s * 0.6, s * 0.16, s * 0.16);
      ctx.fillStyle = '#3A4A44';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.11, base - s * 0.6);
      ctx.lineTo(x, base - s * 0.68);
      ctx.lineTo(x + s * 0.11, base - s * 0.6);
      ctx.fill();
      return;
    }
    case 'birdhouse':
      ctx.fillStyle = '#8C5A32';
      ctx.fillRect(x - s * 0.02, base - s * 0.4, s * 0.04, s * 0.4);
      ctx.fillStyle = '#D6A26C';
      ctx.fillRect(x - s * 0.12, base - s * 0.6, s * 0.24, s * 0.22);
      ctx.fillStyle = '#F27BA5';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.16, base - s * 0.6);
      ctx.lineTo(x, base - s * 0.74);
      ctx.lineTo(x + s * 0.16, base - s * 0.6);
      ctx.fill();
      ctx.fillStyle = '#55361F';
      circle(ctx, x, base - s * 0.5, s * 0.045);
      return;
    case 'fountain': {
      ctx.fillStyle = '#B5C2CC';
      ctx.beginPath();
      ctx.ellipse(x, base - s * 0.06, s * 0.3, s * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8EC5E8';
      ctx.beginPath();
      ctx.ellipse(x, base - s * 0.08, s * 0.24, s * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C9D3DA';
      ctx.fillRect(x - s * 0.04, base - s * 0.34, s * 0.08, s * 0.26);
      ctx.strokeStyle = '#5AB0F0';
      ctx.lineWidth = Math.max(1.5, s * 0.025);
      const lift = Math.sin(time / 300) * s * 0.02;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, base - s * 0.36);
        ctx.quadraticCurveTo(
          x + side * s * 0.14,
          base - s * (0.5 + lift / s),
          x + side * s * 0.2,
          base - s * 0.12,
        );
        ctx.stroke();
      }
      return;
    }
    case 'steppingStones':
      ctx.fillStyle = '#B5AFA6';
      for (const [dx, dy, r] of [
        [-0.18, -0.02, 0.1],
        [0.02, -0.08, 0.09],
        [0.2, -0.02, 0.08],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(x + dx * s, base + dy * s, r * s, r * s * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    case 'stoneHedgehog':
      ctx.fillStyle = '#A49E94';
      ctx.beginPath();
      ctx.ellipse(x, base - s * 0.1, s * 0.2, s * 0.12, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - s * 0.2, base - s * 0.1, s * 0.4, s * 0.06);
      ctx.strokeStyle = '#6E6860';
      ctx.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * s * 0.06, base - s * 0.18);
        ctx.lineTo(x + i * s * 0.07, base - s * 0.26);
        ctx.stroke();
      }
      ctx.fillStyle = '#3A3530';
      circle(ctx, x + s * 0.18, base - s * 0.08, s * 0.02);
      return;
  }
}

/** Visitors move on their own little loops, so the garden feels alive. */
export function drawVisitor(
  ctx: CanvasRenderingContext2D,
  visitor: Visitor,
  width: number,
  height: number,
  time: number,
): void {
  const t = time / 1000;
  switch (visitor) {
    case 'butterflies':
      for (const [phase, color] of [
        [0, '#F79A4D'],
        [2.1, '#B9A4F5'],
      ] as const) {
        const x = width * (0.5 + Math.sin(t * 0.4 + phase) * 0.35);
        const y = height * (0.66 + Math.sin(t * 0.9 + phase) * 0.05);
        const flap = Math.abs(Math.sin(t * 9 + phase));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x - 5 * flap, y, 6 * flap + 1, 5, -0.4, 0, Math.PI * 2);
        ctx.ellipse(x + 5 * flap, y, 6 * flap + 1, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3A2E22';
        ctx.fillRect(x - 1, y - 4, 2, 8);
      }
      return;
    case 'birds': {
      const hop = Math.max(0, Math.sin(t * 3)) * 6;
      const x = width * (0.3 + ((t * 0.03) % 0.4));
      const y = height * 0.16 - hop;
      ctx.fillStyle = '#5AB0F0';
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F9C846';
      ctx.beginPath();
      ctx.moveTo(x + 8, y - 2);
      ctx.lineTo(x + 14, y);
      ctx.lineTo(x + 8, y + 2);
      ctx.fill();
      ctx.fillStyle = '#1C2A3A';
      circle(ctx, x + 4, y - 2, 1.4);
      return;
    }
    case 'hedgehog': {
      const x = width * (0.1 + ((t * 0.025) % 0.8));
      const y = height * 0.985;
      ctx.fillStyle = '#8C6A4A';
      ctx.beginPath();
      ctx.ellipse(x, y - 8, 15, 9, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#D6B48C';
      ctx.beginPath();
      ctx.ellipse(x + 14, y - 5, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2A1E14';
      circle(ctx, x + 19, y - 5, 1.8);
      return;
    }
    case 'frog': {
      const jump = Math.max(0, Math.sin(t * 1.3)) ** 6 * 12;
      const x = width * 0.82;
      const y = height * 0.415 - jump;
      ctx.fillStyle = '#6CC86A';
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      circle(ctx, x - 4, y - 6, 3);
      circle(ctx, x + 4, y - 6, 3);
      ctx.fillStyle = '#1C2A1C';
      circle(ctx, x - 4, y - 6, 1.4);
      circle(ctx, x + 4, y - 6, 1.4);
      return;
    }
  }
}
