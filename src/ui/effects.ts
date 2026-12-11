import { BOARD_SIZE } from '../core/board';
import type { MoveSummary } from '../core/game';
import { BLOCKED, type TileHit, type TileKind } from '../core/tiles';
import type { Theme } from '../theme';
import type { SpriteCache } from './sprites';
import { TILE_BURST_COLORS } from './tileArt';

const FONT = '"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const CONFETTI_COLORS = ['#F27BA5', '#F9C846', '#6CC86A', '#5AB0F0', '#A884E8', '#F79A4D'];
const GRAVITY = 0.0016;

interface Timed {
  readonly start: number;
  readonly duration: number;
}

interface ClearEffect extends Timed {
  readonly kind: 'clear';
  readonly index: number;
  readonly value: number;
  readonly tile: TileKind | null;
}

/** A collected flower floating up and away. */
interface CollectEffect extends Timed {
  readonly kind: 'collect';
  readonly index: number;
}

/** The blast ring of a bee. */
interface RingEffect extends Timed {
  readonly kind: 'ring';
  readonly index: number;
}

interface SweepEffect extends Timed {
  readonly kind: 'sweep';
  readonly line: number;
  readonly vertical: boolean;
}

/** Leaves, petals and confetti all fly the same way: launched, then pulled down. */
interface ParticleEffect extends Timed {
  readonly kind: 'particle';
  readonly shape: 'leaf' | 'petal' | 'confetti' | 'shard';
  readonly color: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly spin: number;
  readonly size: number;
}

interface BloomEffect extends Timed {
  readonly kind: 'bloom';
  readonly index: number;
}

interface PointsEffect extends Timed {
  readonly kind: 'points';
  readonly text: string;
  readonly x: number;
  readonly y: number;
}

interface BannerEffect extends Timed {
  readonly kind: 'banner';
  readonly text: string;
  readonly big: boolean;
}

type Effect =
  | ClearEffect
  | CollectEffect
  | RingEffect
  | SweepEffect
  | ParticleEffect
  | BloomEffect
  | PointsEffect
  | BannerEffect;

export interface MoveEffectInput {
  readonly move: MoveSummary;
  readonly pointsText: string | null;
  readonly praise: string | null;
  readonly comboText: string | null;
  readonly shake: boolean;
  readonly now: number;
  readonly reducedMotion: boolean;
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/** Overshoots a little past 1 before settling, like something springy. */
function backOut(t: number): number {
  const c = 1.7;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

const PLACE_DURATION = 240;
const TRAY_POP_DURATION = 320;
const SHAKE_DURATION = 320;

export class EffectLayer {
  private effects: Effect[] = [];
  private placed: readonly number[] = [];
  private placedAt = -Infinity;
  private trayPopAt = -Infinity;
  private shakeAt = -Infinity;
  private cell = 40;
  private readonly shake = { x: 0, y: 0 };

  constructor(private readonly sprites: SpriteCache) {}

  setCellSize(cell: number): void {
    this.cell = cell;
  }

  isActive(now: number): boolean {
    return (
      this.effects.length > 0 ||
      now < this.placedAt + PLACE_DURATION ||
      now < this.trayPopAt + TRAY_POP_DURATION * 2 ||
      now < this.shakeAt + SHAKE_DURATION
    );
  }

  popTray(now: number): void {
    this.trayPopAt = now;
  }

  /** Squash and spring back for blocks that were just put down. */
  placeScale(index: number, now: number): number {
    const t = (now - this.placedAt) / PLACE_DURATION;
    if (t >= 1 || t < 0 || !this.placed.includes(index)) {
      return 1;
    }
    return t < 0.3 ? 1 - 0.14 * (t / 0.3) : 0.86 + 0.14 * backOut((t - 0.3) / 0.7);
  }

  /** New pieces pop into the tray one after another. */
  trayScale(slot: number, now: number): number {
    const t = (now - this.trayPopAt - slot * 70) / TRAY_POP_DURATION;
    if (t >= 1) {
      return 1;
    }
    return t <= 0 ? 0 : Math.max(0, backOut(t));
  }

  /** The shake offset for this frame; the same object is reused every frame. */
  shakeOffset(now: number): Readonly<{ x: number; y: number }> {
    const t = (now - this.shakeAt) / SHAKE_DURATION;
    if (t >= 1 || t < 0) {
      this.shake.x = 0;
      this.shake.y = 0;
      return this.shake;
    }
    const strength = this.cell * 0.12 * (1 - t);
    this.shake.x = Math.sin(t * 50) * strength;
    this.shake.y = Math.cos(t * 43) * strength * 0.6;
    return this.shake;
  }

  addMove(input: MoveEffectInput): void {
    const { move, now, reducedMotion } = input;
    this.placed = move.placedCells.filter((index) => !move.clearedCells.includes(index));
    if (move.grownWeed !== null) {
      this.placed = [...this.placed, move.grownWeed];
    }
    this.placedAt = reducedMotion ? -Infinity : now;
    if (input.shake && !reducedMotion) {
      this.shakeAt = now;
    }
    this.addClear(input);
    for (const index of move.bloomedBuds) {
      this.effects.push({ kind: 'bloom', index, start: now, duration: reducedMotion ? 400 : 900 });
    }
    if (input.pointsText && move.clearedCells.length > 0) {
      const center = this.centerOf(move.clearedCells);
      this.effects.push({
        kind: 'points',
        text: input.pointsText,
        ...center,
        start: now,
        duration: 1000,
      });
    }
    move.zenSweep.forEach((hit, i) => this.addHit(hit, now + 300 + (i % 8) * 25, reducedMotion));
    if (input.praise) {
      this.effects.push({
        kind: 'banner',
        text: input.praise,
        big: true,
        start: now + 80,
        duration: 1300,
      });
    } else if (input.comboText) {
      this.effects.push({
        kind: 'banner',
        text: input.comboText,
        big: false,
        start: now,
        duration: 1000,
      });
    }
    if (move.perfectClear && !reducedMotion) {
      this.addConfetti(now);
    }
  }

  private centerOf(cells: readonly number[]): { x: number; y: number } {
    let x = 0;
    let y = 0;
    for (const index of cells) {
      x += (index % BOARD_SIZE) + 0.5;
      y += Math.floor(index / BOARD_SIZE) + 0.5;
    }
    return { x: (x / cells.length) * this.cell, y: (y / cells.length) * this.cell };
  }

  private addClear(input: MoveEffectInput): void {
    const { move, now, reducedMotion } = input;
    const { rows, cols } = move.lines;
    for (const row of rows) {
      this.effects.push({ kind: 'sweep', line: row, vertical: false, start: now, duration: 260 });
    }
    for (const col of cols) {
      this.effects.push({ kind: 'sweep', line: col, vertical: true, start: now, duration: 260 });
    }
    for (const hit of move.hits) {
      const row = Math.floor(hit.index / BOARD_SIZE);
      const col = hit.index % BOARD_SIZE;
      const along = Math.min(rows.includes(row) ? col : 99, cols.includes(col) ? row : 99);
      const delay = reducedMotion ? 0 : along === 99 ? 200 : along * 22;
      this.addHit(hit, now + delay, reducedMotion);
    }
  }

  private addHit(hit: TileHit, start: number, reducedMotion: boolean): void {
    const { index, tile, outcome, value } = hit;
    if (tile && !reducedMotion) {
      this.addShards(index, TILE_BURST_COLORS[tile], outcome === 'removed' ? 5 : 3, start);
    }
    if (outcome !== 'removed') {
      return;
    }
    this.effects.push({
      kind: 'clear',
      index,
      value,
      tile,
      start,
      duration: reducedMotion ? 120 : 260,
    });
    if (!reducedMotion && value !== BLOCKED) {
      this.addBurst(index, value, start);
    }
    if (tile === 'flower') {
      this.effects.push({ kind: 'collect', index, start, duration: reducedMotion ? 400 : 800 });
    } else if (tile === 'bee') {
      this.effects.push({ kind: 'ring', index, start, duration: 450 });
    } else if (tile === 'goldenSeed') {
      const x = ((index % BOARD_SIZE) + 0.5) * this.cell;
      const y = Math.floor(index / BOARD_SIZE) * this.cell;
      this.effects.push({ kind: 'points', text: '+5', x, y, start, duration: 900 });
    }
  }

  private addShards(index: number, colors: readonly string[], count: number, start: number) {
    const x = ((index % BOARD_SIZE) + 0.5) * this.cell;
    const y = (Math.floor(index / BOARD_SIZE) + 0.5) * this.cell;
    const speed = this.cell * 0.0045;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      this.effects.push({
        kind: 'particle',
        shape: 'shard',
        color: colors[i % colors.length] ?? '#FFFFFF',
        x,
        y,
        vx: Math.cos(angle) * speed * (0.5 + Math.random()),
        vy: Math.sin(angle) * speed * (0.5 + Math.random()) - speed * 0.6,
        spin: (Math.random() - 0.5) * 0.03,
        size: this.cell * (0.08 + Math.random() * 0.06),
        start,
        duration: 600 + Math.random() * 200,
      });
    }
  }

  private addBurst(index: number, colorValue: number, start: number): void {
    const x = ((index % BOARD_SIZE) + 0.5) * this.cell;
    const y = (Math.floor(index / BOARD_SIZE) + 0.5) * this.cell;
    const speed = this.cell * 0.004;
    for (let i = 0; i < 2; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const leaf = i === 0;
      this.effects.push({
        kind: 'particle',
        shape: leaf ? 'leaf' : 'petal',
        color: leaf
          ? ''
          : (CONFETTI_COLORS[(colorValue - 1) % CONFETTI_COLORS.length] ?? '#F27BA5'),
        x,
        y,
        vx: Math.cos(angle) * speed * (0.6 + Math.random()),
        vy: Math.sin(angle) * speed * (1 + Math.random()),
        spin: (Math.random() - 0.5) * 0.02,
        size: this.cell * (0.12 + Math.random() * 0.06),
        start,
        duration: 750 + Math.random() * 250,
      });
    }
  }

  private addConfetti(now: number): void {
    const width = this.cell * BOARD_SIZE;
    for (let i = 0; i < 70; i++) {
      this.effects.push({
        kind: 'particle',
        shape: 'confetti',
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? '#F9C846',
        x: Math.random() * width,
        y: -this.cell * (0.5 + Math.random() * 2),
        vx: (Math.random() - 0.5) * this.cell * 0.004,
        vy: this.cell * 0.002 * Math.random(),
        spin: (Math.random() - 0.5) * 0.03,
        size: this.cell * (0.12 + Math.random() * 0.08),
        start: now + Math.random() * 400,
        duration: 1600 + Math.random() * 800,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, theme: Theme, patterns: boolean, now: number): void {
    this.dropFinished(now);
    for (const effect of this.effects) {
      const elapsed = now - effect.start;
      if (elapsed < 0) {
        if (effect.kind === 'clear') {
          this.drawClear(ctx, theme, patterns, effect, 0);
        }
        continue;
      }
      const progress = clamp01(elapsed / effect.duration);
      switch (effect.kind) {
        case 'clear':
          this.drawClear(ctx, theme, patterns, effect, progress);
          break;
        case 'collect':
          this.drawCollect(ctx, effect, progress);
          break;
        case 'ring':
          this.drawRing(ctx, effect, progress);
          break;
        case 'sweep':
          this.drawSweep(ctx, effect, progress);
          break;
        case 'particle':
          this.drawParticle(ctx, theme, effect, elapsed, progress);
          break;
        case 'bloom':
          this.drawBloom(ctx, theme, effect, progress);
          break;
        case 'points':
          this.drawPoints(ctx, theme, effect, progress);
          break;
        case 'banner':
          this.drawBanner(ctx, theme, effect, progress);
          break;
      }
    }
  }

  /** Removes finished effects in place, so no new list is made every frame. */
  private dropFinished(now: number): void {
    let kept = 0;
    for (const effect of this.effects) {
      if (now < effect.start + effect.duration) {
        this.effects[kept++] = effect;
      }
    }
    this.effects.length = kept;
  }

  private drawClear(
    ctx: CanvasRenderingContext2D,
    theme: Theme,
    patterns: boolean,
    effect: ClearEffect,
    progress: number,
  ): void {
    const cell = this.cell;
    const scale =
      progress < 0.25
        ? 1 + 0.12 * (progress / 0.25)
        : 1.12 * (1 - easeOut((progress - 0.25) / 0.75));
    const size = cell * scale;
    if (size < 1) {
      return;
    }
    const x = (effect.index % BOARD_SIZE) * cell + (cell - size) / 2;
    const y = Math.floor(effect.index / BOARD_SIZE) * cell + (cell - size) / 2;
    ctx.globalAlpha = 1 - progress * progress;
    if (effect.value !== BLOCKED) {
      ctx.drawImage(this.sprites.block(theme, effect.value - 1, cell, patterns), x, y, size, size);
    }
    if (effect.tile && effect.tile !== 'flower') {
      ctx.drawImage(this.sprites.tile(effect.tile, cell, true), x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }

  private drawCollect(ctx: CanvasRenderingContext2D, effect: CollectEffect, progress: number) {
    const cell = this.cell;
    const rise = easeOut(progress);
    const size = cell * (1 + 0.4 * Math.sin(progress * Math.PI));
    const x = (effect.index % BOARD_SIZE) * cell + (cell - size) / 2;
    const y = Math.floor(effect.index / BOARD_SIZE) * cell + (cell - size) / 2 - rise * cell * 2.4;
    ctx.globalAlpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
    ctx.drawImage(this.sprites.tile('flower', cell), x, y, size, size);
    ctx.globalAlpha = 1;
  }

  private drawRing(ctx: CanvasRenderingContext2D, effect: RingEffect, progress: number) {
    const cell = this.cell;
    const cx = ((effect.index % BOARD_SIZE) + 0.5) * cell;
    const cy = (Math.floor(effect.index / BOARD_SIZE) + 0.5) * cell;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#F9C846';
    ctx.lineWidth = cell * 0.18 * (1 - progress) + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 1.6 * easeOut(progress), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawSweep(ctx: CanvasRenderingContext2D, effect: SweepEffect, progress: number): void {
    const cell = this.cell;
    const length = cell * BOARD_SIZE;
    const head = easeOut(progress) * (length + cell * 2) - cell;
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - progress);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    if (effect.vertical) {
      ctx.roundRect(
        effect.line * cell + cell * 0.1,
        head - cell * 1.2,
        cell * 0.8,
        cell * 1.4,
        cell * 0.4,
      );
    } else {
      ctx.roundRect(
        head - cell * 1.2,
        effect.line * cell + cell * 0.1,
        cell * 1.4,
        cell * 0.8,
        cell * 0.4,
      );
    }
    ctx.fill();
    ctx.restore();
  }

  private drawParticle(
    ctx: CanvasRenderingContext2D,
    theme: Theme,
    effect: ParticleEffect,
    elapsed: number,
    progress: number,
  ): void {
    const gravity = effect.shape === 'confetti' ? GRAVITY * 0.25 : GRAVITY;
    const x = effect.x + effect.vx * elapsed;
    const y =
      effect.y + effect.vy * elapsed + 0.5 * gravity * this.cell * 0.025 * elapsed * elapsed;
    ctx.save();
    ctx.globalAlpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
    ctx.translate(x, y);
    ctx.rotate(effect.spin * elapsed);
    ctx.fillStyle = effect.shape === 'leaf' ? theme.leaf : effect.color;
    ctx.beginPath();
    if (effect.shape === 'confetti') {
      ctx.rect(-effect.size / 2, -effect.size / 4, effect.size, effect.size / 2);
    } else if (effect.shape === 'shard') {
      ctx.moveTo(0, -effect.size);
      ctx.lineTo(effect.size * 0.8, effect.size * 0.6);
      ctx.lineTo(-effect.size * 0.7, effect.size * 0.5);
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, effect.size, effect.size * 0.5, 0.6, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  private drawBloom(
    ctx: CanvasRenderingContext2D,
    theme: Theme,
    effect: BloomEffect,
    progress: number,
  ) {
    const cell = this.cell;
    const cx = ((effect.index % BOARD_SIZE) + 0.5) * cell;
    const cy = (Math.floor(effect.index / BOARD_SIZE) + 0.5) * cell;
    const radius = cell * 0.36 * backOut(Math.min(1, progress * 1.6));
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

  private drawPoints(
    ctx: CanvasRenderingContext2D,
    theme: Theme,
    effect: PointsEffect,
    progress: number,
  ) {
    const fontSize = Math.round(this.cell * 0.6);
    ctx.save();
    ctx.globalAlpha = progress < 0.6 ? 1 : (1 - progress) / 0.4;
    ctx.font = `900 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y = effect.y - this.cell * 1.1 * easeOut(progress);
    ctx.lineWidth = fontSize * 0.18;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = theme.id === 'light' ? '#FFFFFF' : '#1B1730';
    ctx.strokeText(effect.text, effect.x, y);
    ctx.fillStyle = '#F7A93B';
    ctx.fillText(effect.text, effect.x, y);
    ctx.restore();
  }

  private drawBanner(
    ctx: CanvasRenderingContext2D,
    theme: Theme,
    effect: BannerEffect,
    progress: number,
  ) {
    const width = this.cell * BOARD_SIZE;
    const appear = Math.min(1, progress / 0.25);
    const scale = Math.max(0.01, backOut(appear));
    const fontSize = Math.round(this.cell * (effect.big ? 0.95 : 0.55));
    const y = effect.big ? width * 0.42 : this.cell * 1.1;
    ctx.save();
    ctx.globalAlpha = progress < 0.75 ? 1 : (1 - progress) / 0.25;
    ctx.translate(width / 2, y - (effect.big ? this.cell * 0.3 * easeOut(progress) : 0));
    ctx.scale(scale, scale);
    ctx.rotate(effect.big ? -0.06 : 0);
    ctx.font = `900 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (!effect.big) {
      const textWidth = ctx.measureText(effect.text).width + fontSize * 1.2;
      ctx.fillStyle = theme.panel;
      ctx.beginPath();
      ctx.roundRect(-textWidth / 2, -fontSize * 0.8, textWidth, fontSize * 1.6, fontSize);
      ctx.fill();
      ctx.fillStyle = theme.text;
      ctx.fillText(effect.text, 0, 0);
      ctx.restore();
      return;
    }
    ctx.lineWidth = fontSize * 0.28;
    ctx.strokeStyle = '#8C5A32';
    ctx.strokeText(effect.text, 0, fontSize * 0.06);
    ctx.lineWidth = fontSize * 0.16;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(effect.text, 0, 0);
    ctx.fillStyle = '#F9C846';
    ctx.fillText(effect.text, 0, 0);
    ctx.restore();
  }
}
