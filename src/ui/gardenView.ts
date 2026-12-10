import {
  GARDEN_COLUMNS,
  GARDEN_ROWS,
  type GardenState,
  nextStepCost,
  PLANT_KINDS,
  type PlantKind,
  type Plot,
  type SpecialPlant,
  type Stage,
} from '../core/garden';
import { formatNumber, t, type TextKey } from '../i18n';
import { shade, type Theme } from '../theme';
import { button, el, hideOverlay, type PanelButton, showOverlay } from './screens';

const PLANT_NAME: Record<PlantKind | SpecialPlant, TextKey> = {
  fern: 'plantFern',
  tulip: 'plantTulip',
  sunflower: 'plantSunflower',
  lavender: 'plantLavender',
  tree: 'plantTree',
  goldenFern: 'plantGoldenFern',
  cherryTree: 'plantCherryTree',
  moonflower: 'plantMoonflower',
  oldOak: 'plantOldOak',
};

const STAGE_NAME: Record<Stage, TextKey> = {
  seed: 'stageSeed',
  sprout: 'stageSprout',
  bloom: 'stageBloom',
};

const BARK = '#9C7350';
const SEED = '#A47B55';

export function plantName(kind: PlantKind | SpecialPlant): string {
  return t(PLANT_NAME[kind]);
}

function describePlot(plot: Plot | null): string {
  return plot ? `${plantName(plot.kind)}, ${t(STAGE_NAME[plot.stage])}` : t('emptyPlot');
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
): void {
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
): void {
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

function drawBloom(
  ctx: CanvasRenderingContext2D,
  kind: PlantKind | SpecialPlant,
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
    case 'tree':
      drawTree(ctx, x, base, s, theme.leaf, 1);
      return;
    case 'cherryTree':
      drawTree(ctx, x, base, s, '#F4B6C8', 1.05);
      ctx.fillStyle = '#E37C9A';
      for (const [dx, dy] of [
        [-0.1, -0.42],
        [0.06, -0.48],
        [0.14, -0.36],
        [-0.02, -0.33],
      ] as const) {
        circle(ctx, x + dx * s, base + dy * s, s * 0.018);
      }
      return;
    case 'moonflower': {
      stem(ctx, x, base, base - s * 0.38, s * 0.03);
      leaf(ctx, x - s * 0.08, base - s * 0.12, s * 0.1, -0.6);
      const top = base - s * 0.44;
      ctx.fillStyle =
        theme.id === 'light' ? 'rgba(184, 169, 217, 0.5)' : 'rgba(207, 200, 245, 0.35)';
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
      drawTree(ctx, x, base, s, '#4F8A5B', 1.25);
      return;
  }
}

export function drawPlant(
  ctx: CanvasRenderingContext2D,
  plot: Plot | null,
  x: number,
  y: number,
  size: number,
  theme: Theme,
): void {
  const inset = size * 0.05;
  ctx.fillStyle = theme.soil;
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, size - inset * 2, size - inset * 2, size * 0.16);
  ctx.fill();

  const cx = x + size / 2;
  const base = y + size * 0.8;
  ctx.fillStyle = shade(theme.soil, theme.id === 'light' ? -0.12 : 0.12);
  ctx.beginPath();
  ctx.ellipse(cx, base, size * 0.22, size * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!plot) {
    return;
  }

  ctx.strokeStyle = theme.leaf;
  ctx.fillStyle = theme.leaf;
  if (plot.stage === 'seed') {
    ctx.fillStyle = SEED;
    leaf(ctx, cx, base - size * 0.03, size * 0.05, 0.3);
  } else if (plot.stage === 'sprout') {
    stem(ctx, cx, base, base - size * 0.2, size * 0.025);
    leaf(ctx, cx - size * 0.06, base - size * 0.2, size * 0.07, -0.4);
    leaf(ctx, cx + size * 0.06, base - size * 0.22, size * 0.07, 0.4);
  } else {
    drawBloom(ctx, plot.kind, cx, base, size, theme);
  }
}

export interface GardenScreenOptions {
  readonly garden: GardenState;
  readonly seeds: number;
  readonly theme: () => Theme;
  readonly plant: (index: number, kind: PlantKind) => void;
  readonly grow: (index: number) => void;
  readonly back: () => void;
}

export interface GardenScreen {
  readonly root: HTMLElement;
  update(garden: GardenState, seeds: number): void;
}

export function createGardenScreen(options: GardenScreenOptions): GardenScreen {
  let garden = options.garden;
  let seeds = options.seeds;
  let openedIndex = 0;

  const seedsValue = el('span', { class: 'stat-value' });
  const canvas = el('canvas', { class: 'garden-canvas', 'aria-hidden': 'true' });
  const plotButtons = garden.plots.map((_, index) =>
    button('', () => openPlot(index), 'plot-button'),
  );
  const grid = el('div', { class: 'garden-grid' }, [canvas, ...plotButtons]);
  const extraCanvas = el('canvas', { class: 'garden-canvas', 'aria-hidden': 'true' });
  const extraList = el('p', { class: 'visually-hidden' });
  const extraSection = el('section', { class: 'garden-extra' }, [
    el('h2', {}, [t('specialPlants')]),
    extraCanvas,
    extraList,
  ]);
  const overlay = el('div', { class: 'overlay', hidden: '' });
  const root = el('main', { class: 'screen garden-screen' }, [
    el('header', { class: 'hud' }, [
      button(t('back'), options.back, 'button button-small'),
      el('h1', { class: 'garden-title' }, [t('gardenTitle')]),
      el('div', { class: 'stat stat-right' }, [
        el('span', { class: 'stat-label' }, [t('seeds')]),
        seedsValue,
      ]),
    ]),
    grid,
    extraSection,
    overlay,
  ]);

  function sizeCanvas(target: HTMLCanvasElement, width: number, height: number) {
    const ratio = window.devicePixelRatio || 1;
    target.style.width = `${width}px`;
    target.style.height = `${height}px`;
    target.width = Math.round(width * ratio);
    target.height = Math.round(height * ratio);
    const ctx = target.getContext('2d');
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    return ctx;
  }

  function draw(): void {
    const theme = options.theme();
    const width = grid.clientWidth || 320;
    const size = width / GARDEN_COLUMNS;
    const ctx = sizeCanvas(canvas, width, size * GARDEN_ROWS);
    garden.plots.forEach((plot, index) => {
      if (ctx) {
        const x = (index % GARDEN_COLUMNS) * size;
        const y = Math.floor(index / GARDEN_COLUMNS) * size;
        drawPlant(ctx, plot, x, y, size, theme);
      }
      plotButtons[index]?.setAttribute('aria-label', describePlot(plot));
    });

    extraSection.hidden = garden.extraSpecials.length === 0;
    const extraSize = Math.min(size * 0.8, width / Math.max(1, garden.extraSpecials.length));
    const extraCtx = sizeCanvas(extraCanvas, width, extraSize);
    garden.extraSpecials.forEach((kind, i) => {
      if (extraCtx) {
        drawPlant(extraCtx, { kind, stage: 'bloom' }, i * extraSize, 0, extraSize, theme);
      }
    });
    extraList.textContent = garden.extraSpecials.map(plantName).join(', ');
    seedsValue.textContent = formatNumber(seeds);
  }

  function close(): void {
    hideOverlay(overlay);
    plotButtons[openedIndex]?.focus({ preventScroll: true });
  }

  function openPlot(index: number): void {
    openedIndex = index;
    const plot = garden.plots[index] ?? null;
    const cost = nextStepCost(plot);
    const closeButton: PanelButton = { label: t('close'), onClick: close };
    if (!plot) {
      const affordable = cost !== null && seeds >= cost;
      showOverlay(overlay, {
        title: t('choosePlant'),
        lines: [affordable ? t('plantFor', { cost: cost ?? 0 }) : t('notEnoughSeeds')],
        buttons: [
          ...(affordable
            ? PLANT_KINDS.map((kind) => ({
                label: plantName(kind),
                onClick: () => {
                  hideOverlay(overlay);
                  options.plant(index, kind);
                },
              }))
            : []),
          closeButton,
        ],
      });
      return;
    }
    const title = describePlot(plot);
    if (cost === null) {
      showOverlay(overlay, { title, lines: [t('inBloom')], buttons: [closeButton] });
      return;
    }
    const affordable = seeds >= cost;
    showOverlay(overlay, {
      title,
      lines: affordable ? [] : [t('notEnoughSeeds')],
      buttons: [
        ...(affordable
          ? [
              {
                label: t('growFor', { cost }),
                primary: true,
                onClick: () => {
                  hideOverlay(overlay);
                  options.grow(index);
                },
              },
            ]
          : []),
        closeButton,
      ],
    });
  }

  const resizeObserver = new ResizeObserver(() => draw());
  resizeObserver.observe(grid);

  return {
    root,
    update(nextGarden, nextSeeds) {
      garden = nextGarden;
      seeds = nextSeeds;
      draw();
    },
  };
}
