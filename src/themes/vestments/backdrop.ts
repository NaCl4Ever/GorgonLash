import { Container, FillGradient, Graphics } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../../game/constants';
import type { BackdropView } from '../types';

const ROSE_X = 642;
const ROSE_Y = 152;
const WAINSCOT_TOP = 470;

const LANCETS = [
  { cx: 322, top: 44, bottom: 322, width: 82 },
  { cx: 448, top: 44, bottom: 322, width: 82 },
] as const;

const PILLARS = [
  { x: -4, top: 0, bottom: 548, width: 26 },
  { x: 372, top: 0, bottom: 512, width: 26 },
  { x: 515, top: 0, bottom: 512, width: 24 },
  { x: 780, top: 0, bottom: 548, width: 24 },
] as const;

const PETAL_COLORS = [
  0xf29ab8, 0xefc66c, 0x84d4cf, 0xb49be8, 0xf4b87f, 0xe28ca8, 0x9a8fe4,
  0x7ac9c0,
] as const;

interface LightBeam {
  graphic: Graphics;
  baseAlpha: number;
  speed: number;
  phase: number;
}

interface DustMote {
  graphic: Graphics;
  baseX: number;
  baseY: number;
  baseAlpha: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function drawDiamond(
  graphic: Graphics,
  x: number,
  y: number,
  radius: number
): void {
  graphic.poly([x, y - radius, x + radius, y, x, y + radius, x - radius, y]);
}

function drawLancetWindow(
  graphic: Graphics,
  cx: number,
  top: number,
  bottom: number,
  width: number
): void {
  const half = width / 2;
  const spring = top + 96;
  const transomOne = top + 132;
  const transomTwo = top + 200;

  graphic
    .moveTo(cx - half - 5, bottom + 4)
    .lineTo(cx - half - 5, spring)
    .quadraticCurveTo(cx - half - 5, top + 10, cx, top - 7)
    .quadraticCurveTo(cx + half + 5, top + 10, cx + half + 5, spring)
    .lineTo(cx + half + 5, bottom + 4)
    .closePath()
    .fill(0x1b1946)
    .stroke({ width: 1.6, color: 0xa99cd4, alpha: 0.38 });

  const glass = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0xfff4d0 },
      { offset: 0.42, color: 0xf8ddb8 },
      { offset: 0.74, color: 0xc8d6f0 },
      { offset: 1, color: 0x9fb5e2 },
    ],
  });

  graphic
    .moveTo(cx - half, bottom)
    .lineTo(cx - half, spring)
    .quadraticCurveTo(cx - half, top + 22, cx, top)
    .quadraticCurveTo(cx + half, top + 22, cx + half, spring)
    .lineTo(cx + half, bottom)
    .closePath()
    .fill(glass)
    .stroke({ width: 2, color: 0x141334 });

  const panes = [
    { x: cx, y: top + 76, radius: 7, color: 0xefc66c },
    { x: cx - 15, y: top + 102, radius: 5.5, color: 0xf29ab8 },
    { x: cx + 15, y: top + 102, radius: 5.5, color: 0x84d4cf },
    { x: cx - half / 2, y: top + 166, radius: 6.5, color: 0xf29ab8 },
    { x: cx + half / 2, y: top + 166, radius: 6.5, color: 0xefc66c },
    { x: cx - half / 2, y: top + 236, radius: 6.5, color: 0x84d4cf },
    { x: cx + half / 2, y: top + 236, radius: 6.5, color: 0xb49be8 },
  ];
  for (const pane of panes) {
    drawDiamond(graphic, pane.x, pane.y, pane.radius);
    graphic
      .fill({ color: pane.color, alpha: 0.68 })
      .stroke({ width: 1.2, color: 0x34306a, alpha: 0.6 });
  }

  graphic
    .moveTo(cx - half + 9, spring)
    .quadraticCurveTo(cx - half + 9, top + 34, cx, top + 21)
    .quadraticCurveTo(cx + half - 9, top + 34, cx + half - 9, spring)
    .stroke({ width: 2, color: 0x1d1b4a, alpha: 0.75 });

  graphic
    .rect(cx - 2.4, top + 60, 4.8, bottom - top - 60)
    .fill(0x1c1a47)
    .rect(cx - 2.4, top + 60, 1.4, bottom - top - 60)
    .fill({ color: 0x8d82c0, alpha: 0.35 })
    .rect(cx - half + 1, transomOne, width - 2, 4)
    .fill(0x1b1946)
    .rect(cx - half + 1, transomOne, width - 2, 1.2)
    .fill({ color: 0x8d82c0, alpha: 0.3 })
    .rect(cx - half + 1, transomTwo, width - 2, 4)
    .fill(0x1b1946)
    .rect(cx - half + 1, transomTwo, width - 2, 1.2)
    .fill({ color: 0x8d82c0, alpha: 0.3 });

  graphic
    .roundRect(cx - half - 12, bottom + 2, width + 24, 7, 3)
    .fill(0x29275a)
    .stroke({ width: 1.4, color: 0xcabde6, alpha: 0.28 })
    .rect(cx - half - 8, bottom + 2, width + 16, 1.5)
    .fill({ color: 0xf2e6c8, alpha: 0.55 });
}

function drawRoseWindow(graphic: Graphics, cx: number, cy: number): void {
  graphic
    .circle(cx, cy, 76)
    .fill(0x1b1946)
    .stroke({ width: 3, color: 0xb8a6da, alpha: 0.5 });

  const glass = new FillGradient({
    start: { x: 0.25, y: 0.1 },
    end: { x: 0.8, y: 0.9 },
    colorStops: [
      { offset: 0, color: 0xfff1c5 },
      { offset: 0.5, color: 0xf5c9b8 },
      { offset: 1, color: 0xb69ce0 },
    ],
  });
  graphic.circle(cx, cy, 62).fill(glass).stroke({ width: 2, color: 0x141334 });

  for (let index = 0; index < 8; index += 1) {
    const angle = (index * Math.PI) / 4 + Math.PI / 8;
    const px = cx + Math.cos(angle) * 36;
    const py = cy + Math.sin(angle) * 36;
    graphic
      .circle(px, py, 15.5)
      .fill({ color: PETAL_COLORS[index], alpha: 0.86 })
      .stroke({ width: 1.6, color: 0x1d1a4a, alpha: 0.85 });
  }

  for (let index = 0; index < 8; index += 1) {
    const angle = (index * Math.PI) / 4;
    const sx = cx + Math.cos(angle) * 19;
    const sy = cy + Math.sin(angle) * 19;
    const ex = cx + Math.cos(angle) * 62;
    const ey = cy + Math.sin(angle) * 62;
    graphic
      .moveTo(sx, sy)
      .lineTo(ex, ey)
      .stroke({ width: 3, color: 0x1b1946, alpha: 0.85 });

    const bx = cx + Math.cos(angle) * 56;
    const by = cy + Math.sin(angle) * 56;
    graphic
      .circle(bx, by, 4.2)
      .fill({
        color: index % 2 === 0 ? 0xfff0c2 : 0xf29ab8,
        alpha: 0.92,
      })
      .stroke({ width: 1.2, color: 0x1b1946, alpha: 0.9 });
  }

  graphic
    .circle(cx, cy, 19)
    .fill(0xfff0c2)
    .stroke({ width: 2.5, color: 0x1b1946 })
    .circle(cx, cy, 11)
    .fill(0xf29ab8)
    .stroke({ width: 1.5, color: 0x7d3458 })
    .circle(cx, cy, 4)
    .fill(0xfff8e6);
}

function drawPillar(
  graphic: Graphics,
  x: number,
  top: number,
  bottom: number,
  width: number
): void {
  graphic.rect(x, top, width, bottom - top).fill(0x1c1a47);
  graphic
    .rect(x + width * 0.18, top, width * 0.16, bottom - top)
    .fill({ color: 0x55518f, alpha: 0.55 });
  graphic
    .rect(x + width * 0.72, top, width * 0.1, bottom - top)
    .fill({ color: 0x12112f, alpha: 0.6 });

  for (let y = top + 38; y < bottom - 24; y += 72) {
    graphic.rect(x, y, width, 1.6).fill({ color: 0x100f2b, alpha: 0.55 });
  }

  graphic
    .roundRect(x - 6, 296, width + 12, 9, 3)
    .fill(0x2a2859)
    .stroke({ width: 1.5, color: 0x9f93c8, alpha: 0.36 })
    .roundRect(x - 4, 305, width + 8, 6, 2)
    .fill(0x23214e)
    .roundRect(x - 4, bottom - 11, width + 8, 11, 2)
    .fill(0x252352)
    .rect(x - 4, bottom - 11, width + 8, 2)
    .fill({ color: 0xcabde6, alpha: 0.3 });
}

function drawBanner(
  graphic: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  main: number,
  dark: number,
  accent: number
): void {
  graphic
    .roundRect(x - 7, y - 5, width + 14, 5, 2.5)
    .fill(0xc9a15b)
    .stroke({ width: 1.2, color: 0x5a3a22 })
    .circle(x - 8, y - 2.5, 3)
    .fill(0xf2d080)
    .stroke({ width: 1.2, color: 0x5a3a22 })
    .circle(x + width + 8, y - 2.5, 3)
    .fill(0xf2d080)
    .stroke({ width: 1.2, color: 0x5a3a22 });

  graphic
    .moveTo(x, y)
    .lineTo(x + width, y)
    .lineTo(x + width, y + height - 12)
    .lineTo(x + width / 2, y + height)
    .lineTo(x, y + height - 12)
    .closePath()
    .fill(main)
    .stroke({ width: 2, color: dark });

  graphic
    .moveTo(x + 5, y + 5)
    .lineTo(x + width - 5, y + 5)
    .lineTo(x + width - 5, y + height - 15)
    .lineTo(x + width / 2, y + height - 7)
    .lineTo(x + 5, y + height - 15)
    .closePath()
    .stroke({ width: 1.6, color: accent, alpha: 0.9 });

  drawDiamond(graphic, x + width / 2, y + height * 0.4, 8);
  graphic.fill(accent).stroke({ width: 1.2, color: dark });
  drawDiamond(graphic, x + width / 2, y + height * 0.6, 4.5);
  graphic
    .fill({ color: 0xfff4dc, alpha: 0.85 })
    .circle(x + width / 2, y + height + 1.5, 2.2)
    .fill(accent)
    .stroke({ width: 1, color: dark });
}

function drawLowerWall(graphic: Graphics): void {
  const wall = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0x242250 },
      { offset: 1, color: 0x12112b },
    ],
  });

  graphic
    .rect(0, WAINSCOT_TOP, WORLD_WIDTH, WORLD_HEIGHT - WAINSCOT_TOP)
    .fill(wall)
    .rect(0, WAINSCOT_TOP - 2, WORLD_WIDTH, 5)
    .fill(0x37346b)
    .rect(0, WAINSCOT_TOP - 2, WORLD_WIDTH, 1.6)
    .fill({ color: 0xd8c7a6, alpha: 0.35 });

  for (let x = 60; x < WORLD_WIDTH; x += 120) {
    graphic
      .rect(x, WAINSCOT_TOP + 8, 2, 120)
      .fill({ color: 0x0f0e28, alpha: 0.45 })
      .rect(x + 2, WAINSCOT_TOP + 8, 1, 120)
      .fill({ color: 0x69629f, alpha: 0.16 });
  }

  graphic
    .rect(0, WAINSCOT_TOP + 50, WORLD_WIDTH, 2)
    .fill({ color: 0x0f0e28, alpha: 0.35 });
}

function drawStairArch(graphic: Graphics): void {
  const opening = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0x09081c },
      { offset: 1, color: 0x17163a },
    ],
  });

  graphic
    .moveTo(352, WORLD_HEIGHT)
    .lineTo(352, 556)
    .arc(415, 556, 63, Math.PI, 0, false)
    .lineTo(478, WORLD_HEIGHT)
    .closePath()
    .fill(opening)
    .stroke({ width: 3, color: 0x6f68a8, alpha: 0.42 });

  graphic
    .circle(415, 590, 34)
    .fill({ color: 0xffd27a, alpha: 0.08 })
    .circle(415, 590, 18)
    .fill({ color: 0xffe4a8, alpha: 0.08 })
    .roundRect(372, 574, 86, 5, 2)
    .fill(0x262456)
    .rect(372, 574, 86, 1.4)
    .fill({ color: 0xa89bc8, alpha: 0.35 })
    .roundRect(384, 586, 62, 5, 2)
    .fill(0x211f49)
    .rect(384, 586, 62, 1.4)
    .fill({ color: 0x9a8dbb, alpha: 0.28 })
    .rect(396, 597, 38, 3)
    .fill(0x1c1a40);
}

export function createBackdrop(): BackdropView {
  const container = new Container();

  const sky = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0x17173f },
      { offset: 0.38, color: 0x2b2e67 },
      { offset: 0.72, color: 0x474a86 },
      { offset: 1, color: 0x33325f },
    ],
  });
  container.addChild(
    new Graphics().rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill(sky)
  );

  const windowGlow = new Graphics();
  for (const window of LANCETS) {
    windowGlow
      .ellipse(
        window.cx,
        (window.top + window.bottom) / 2,
        window.width * 1.15,
        (window.bottom - window.top) * 0.48
      )
      .fill({ color: 0xffe4ad, alpha: 0.055 });
  }
  windowGlow
    .circle(ROSE_X, ROSE_Y, 136)
    .fill({ color: 0xffe3a3, alpha: 0.045 })
    .circle(ROSE_X, ROSE_Y, 108)
    .fill({ color: 0xffe3a3, alpha: 0.065 })
    .circle(ROSE_X, ROSE_Y, 88)
    .fill({ color: 0xffeec0, alpha: 0.1 });
  container.addChild(windowGlow);

  const lancets = new Graphics();
  for (const window of LANCETS) {
    drawLancetWindow(
      lancets,
      window.cx,
      window.top,
      window.bottom,
      window.width
    );
  }
  container.addChild(lancets);

  const roseGlow = new Graphics()
    .circle(ROSE_X, ROSE_Y, 104)
    .fill({ color: 0xffe3a3, alpha: 0.075 })
    .circle(ROSE_X, ROSE_Y, 86)
    .fill({ color: 0xffeec0, alpha: 0.12 });
  container.addChild(roseGlow);

  const roseWindow = new Graphics();
  drawRoseWindow(roseWindow, ROSE_X, ROSE_Y);
  container.addChild(roseWindow);

  const roseCore = new Graphics()
    .circle(ROSE_X, ROSE_Y, 10)
    .fill({ color: 0xfff6dd, alpha: 0.55 });
  container.addChild(roseCore);

  const beams: LightBeam[] = [];
  const beamDefs = [
    {
      points: [278, 110, 366, 112, 130, 548, -20, 560],
      color: 0xffe5a8,
      alpha: 0.065,
      speed: 0.55,
      phase: 0.2,
    },
    {
      points: [408, 120, 484, 122, 300, 560, 154, 560],
      color: 0xffe5a8,
      alpha: 0.05,
      speed: 0.48,
      phase: 1.7,
    },
    {
      points: [582, 150, 700, 150, 640, 470, 500, 470],
      color: 0xffd9c2,
      alpha: 0.035,
      speed: 0.42,
      phase: 3.1,
    },
    {
      points: [300, 130, 340, 130, 60, 540, 10, 540],
      color: 0xfff0c8,
      alpha: 0.035,
      speed: 0.6,
      phase: 4.2,
    },
    {
      points: [430, 136, 464, 136, 250, 540, 206, 540],
      color: 0xfff0c8,
      alpha: 0.03,
      speed: 0.52,
      phase: 5.3,
    },
  ];
  for (const definition of beamDefs) {
    const graphic = new Graphics()
      .poly(definition.points)
      .fill({ color: definition.color, alpha: definition.alpha });
    container.addChild(graphic);
    beams.push({
      graphic,
      baseAlpha: definition.alpha,
      speed: definition.speed,
      phase: definition.phase,
    });
  }

  const pillars = new Graphics();
  for (const pillar of PILLARS) {
    drawPillar(pillars, pillar.x, pillar.top, pillar.bottom, pillar.width);
  }
  container.addChild(pillars);

  const lowerWall = new Graphics();
  drawLowerWall(lowerWall);
  container.addChild(lowerWall);

  const stairArch = new Graphics();
  drawStairArch(stairArch);
  container.addChild(stairArch);

  const banners = new Graphics();
  drawBanner(banners, 198, 84, 34, 136, 0x3f4a9a, 0x18163d, 0xf0c76c);
  drawBanner(banners, 732, 78, 34, 150, 0x8f3b62, 0x3c1630, 0xf0c76c);
  container.addChild(banners);

  const motes: DustMote[] = [];
  const random = createRandom(0x5e71a1);
  for (let index = 0; index < 28; index += 1) {
    const baseX = 20 + random() * 760;
    const baseY = 80 + random() * 460;
    const radius = 0.8 + random() * 1.6;
    const baseAlpha = 0.14 + random() * 0.3;
    const graphic = new Graphics()
      .circle(0, 0, radius)
      .fill({ color: index % 3 === 0 ? 0xfff2c8 : 0xffe1a8 });
    graphic.position.set(baseX, baseY);
    graphic.alpha = baseAlpha;
    container.addChild(graphic);
    motes.push({
      graphic,
      baseX,
      baseY,
      baseAlpha,
      ampX: 6 + random() * 18,
      ampY: 4 + random() * 12,
      speed: 0.22 + random() * 0.5,
      phase: random() * Math.PI * 2,
    });
  }

  return {
    container,
    update(time: number): void {
      roseGlow.alpha = 0.85 + 0.15 * Math.sin(time * 0.9);
      roseCore.alpha = 0.45 + 0.3 * Math.sin(time * 1.3);

      for (const beam of beams) {
        beam.graphic.alpha =
          beam.baseAlpha *
          (0.85 + 0.15 * Math.sin(time * beam.speed + beam.phase));
      }

      for (const mote of motes) {
        mote.graphic.x =
          mote.baseX + Math.sin(time * mote.speed + mote.phase) * mote.ampX;
        mote.graphic.y =
          mote.baseY +
          Math.cos(time * mote.speed * 0.8 + mote.phase * 1.3) * mote.ampY;
        mote.graphic.alpha =
          mote.baseAlpha *
          (0.55 + 0.45 * Math.sin(time * mote.speed * 1.8 + mote.phase * 2.1));
      }
    },
  };
}
