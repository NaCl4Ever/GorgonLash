import { Container, FillGradient, Graphics } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';

const MOON_X = 646;
const MOON_Y = 122;

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

interface TwinkleStar {
  graphic: Graphics;
  speed: number;
  phase: number;
}

interface FogLayer {
  graphic: Graphics;
  baseX: number;
  amplitude: number;
  speed: number;
  phase: number;
}

interface Bat {
  graphic: Graphics;
  baseX: number;
  baseY: number;
  range: number;
  speed: number;
  phase: number;
  scale: number;
}

export interface BackdropView {
  container: Container;
  update(time: number): void;
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createStars(): Star[] {
  const random = createRandom(0x1a11a0);
  const stars: Star[] = [];
  for (let i = 0; i < 74; i += 1) {
    const x = random() * WORLD_WIDTH;
    const y = 10 + random() * 380;
    const dx = x - MOON_X;
    const dy = y - MOON_Y;
    if (dx * dx + dy * dy < 92 * 92) {
      continue;
    }
    stars.push({
      x,
      y,
      radius: 0.6 + random() * 1.5,
      alpha: 0.35 + random() * 0.6,
    });
  }
  return stars;
}

function createFogBlob(
  width: number,
  height: number,
  alpha: number,
  color: number
): Graphics {
  const fill = { color, alpha };
  return new Graphics()
    .ellipse(0, 0, width, height)
    .fill(fill)
    .ellipse(-width * 0.42, height * 0.2, width * 0.56, height * 0.72)
    .fill(fill)
    .ellipse(width * 0.45, height * 0.15, width * 0.6, height * 0.78)
    .fill(fill);
}

function createBatGraphic(color: number): Graphics {
  return new Graphics()
    .moveTo(0, 0)
    .quadraticCurveTo(-8, -10, -16, -7)
    .quadraticCurveTo(-24, -5, -30, 2)
    .quadraticCurveTo(-24, 0, -20, 3)
    .quadraticCurveTo(-16, 1, -12, 6)
    .quadraticCurveTo(-8, 3, -4, 8)
    .closePath()
    .fill(color)
    .moveTo(0, 0)
    .quadraticCurveTo(8, -10, 16, -7)
    .quadraticCurveTo(24, -5, 30, 2)
    .quadraticCurveTo(24, 0, 20, 3)
    .quadraticCurveTo(16, 1, 12, 6)
    .quadraticCurveTo(8, 3, 4, 8)
    .closePath()
    .fill(color)
    .ellipse(0, 1, 4.5, 7)
    .fill(color)
    .poly([-3.5, -4, -5, -11, -0.5, -6.5])
    .fill(color)
    .poly([3.5, -4, 5, -11, 0.5, -6.5])
    .fill(color);
}

function drawRoundTombstone(
  graphic: Graphics,
  x: number,
  baseY: number,
  width: number,
  height: number,
  color: number,
  highlight: number
): void {
  const radius = width / 2;
  const top = baseY - height;
  graphic
    .moveTo(x - radius, baseY)
    .lineTo(x - radius, top + radius)
    .arc(x, top + radius, radius, Math.PI, 0, false)
    .lineTo(x + radius, baseY)
    .closePath()
    .fill(color)
    .roundRect(
      x - radius * 0.28,
      top + radius * 0.9,
      radius * 0.56,
      height * 0.14,
      1.5
    )
    .fill({ color: highlight, alpha: 0.7 })
    .roundRect(
      x - radius * 0.45,
      top + radius * 1.4,
      radius * 0.9,
      height * 0.09,
      1.5
    )
    .fill({ color: highlight, alpha: 0.5 });
}

function drawCrossTombstone(
  graphic: Graphics,
  x: number,
  baseY: number,
  width: number,
  height: number,
  color: number,
  highlight: number
): void {
  const armY = baseY - height * 0.7;
  graphic
    .roundRect(x - 4, baseY - height, 8, height, 2)
    .fill(color)
    .roundRect(x - width / 2, armY, width, 7, 2)
    .fill(color)
    .roundRect(x - 2, baseY - height + 4, 2, height * 0.5, 1)
    .fill({ color: highlight, alpha: 0.55 });
}

export function createBackdrop(): BackdropView {
  const container = new Container();

  const sky = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0x0c0827 },
      { offset: 0.42, color: 0x22124e },
      { offset: 0.78, color: 0x4a226d },
      { offset: 1, color: 0x7a3c7c },
    ],
  });
  container.addChild(
    new Graphics().rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill(sky)
  );

  const starfield = new Graphics();
  for (const star of createStars()) {
    starfield.circle(star.x, star.y, star.radius).fill({
      color: 0xfff4d8,
      alpha: star.alpha,
    });
  }
  container.addChild(starfield);

  const twinkles: TwinkleStar[] = [];
  const twinkleDefs = [
    { x: 104, y: 96, size: 6, speed: 2.4, phase: 0.2 },
    { x: 268, y: 66, size: 4.5, speed: 3.1, phase: 1.7 },
    { x: 392, y: 152, size: 5, speed: 2.1, phase: 3.2 },
    { x: 512, y: 58, size: 5.5, speed: 2.8, phase: 4.4 },
    { x: 724, y: 222, size: 4.5, speed: 2.6, phase: 5.1 },
  ];
  for (const definition of twinkleDefs) {
    const graphic = new Graphics()
      .star(
        definition.x,
        definition.y,
        4,
        definition.size,
        definition.size * 0.26
      )
      .fill(0xfff1b8);
    container.addChild(graphic);
    twinkles.push({
      graphic,
      speed: definition.speed,
      phase: definition.phase,
    });
  }

  const moonGlow = new Graphics()
    .circle(MOON_X, MOON_Y, 128)
    .fill({ color: 0xffe4a3, alpha: 0.045 })
    .circle(MOON_X, MOON_Y, 96)
    .fill({ color: 0xffe4a3, alpha: 0.065 })
    .circle(MOON_X, MOON_Y, 72)
    .fill({ color: 0xffe9b5, alpha: 0.11 });
  container.addChild(moonGlow);

  const moon = new Graphics()
    .circle(MOON_X, MOON_Y, 56)
    .fill(0xffe8aa)
    .circle(MOON_X - 4, MOON_Y - 4, 52)
    .fill(0xfff0c2)
    .circle(MOON_X - 20, MOON_Y - 16, 11)
    .fill({ color: 0xf0ca7c, alpha: 0.5 })
    .circle(MOON_X + 15, MOON_Y + 11, 8)
    .fill({ color: 0xf0ca7c, alpha: 0.45 })
    .circle(MOON_X - 5, MOON_Y + 22, 5)
    .fill({ color: 0xf0ca7c, alpha: 0.4 })
    .circle(MOON_X + 24, MOON_Y - 20, 4)
    .fill({ color: 0xf0ca7c, alpha: 0.38 });
  container.addChild(moon);

  const farHills = new Graphics()
    .moveTo(0, 505)
    .quadraticCurveTo(90, 425, 190, 476)
    .quadraticCurveTo(300, 402, 430, 474)
    .quadraticCurveTo(560, 420, 680, 466)
    .quadraticCurveTo(750, 448, WORLD_WIDTH, 480)
    .lineTo(WORLD_WIDTH, WORLD_HEIGHT)
    .lineTo(0, WORLD_HEIGHT)
    .closePath()
    .fill(0x1a103d);
  container.addChild(farHills);

  const bats: Bat[] = [];
  const batDefs = [
    { baseX: 262, baseY: 154, range: 58, speed: 0.36, phase: 0.2, scale: 0.95 },
    { baseX: 508, baseY: 94, range: 66, speed: 0.3, phase: 2.1, scale: 0.72 },
    { baseX: 378, baseY: 232, range: 44, speed: 0.48, phase: 4.1, scale: 0.58 },
  ];
  for (const definition of batDefs) {
    const graphic = createBatGraphic(0x120b2a);
    graphic.position.set(definition.baseX, definition.baseY);
    graphic.scale.set(definition.scale);
    container.addChild(graphic);
    bats.push({ graphic, ...definition });
  }

  const nearHills = new Graphics()
    .moveTo(0, 532)
    .quadraticCurveTo(110, 478, 232, 512)
    .quadraticCurveTo(362, 468, 502, 514)
    .quadraticCurveTo(640, 478, WORLD_WIDTH, 518)
    .lineTo(WORLD_WIDTH, WORLD_HEIGHT)
    .lineTo(0, WORLD_HEIGHT)
    .closePath()
    .fill(0x211547);
  container.addChild(nearHills);

  const graveyard = new Graphics();
  const stone = 0x2c1b54;
  const stoneLight = 0x483178;
  drawRoundTombstone(graveyard, 334, 508, 24, 32, stone, stoneLight);
  drawCrossTombstone(graveyard, 368, 503, 22, 36, stone, stoneLight);
  drawRoundTombstone(graveyard, 402, 512, 18, 24, stone, stoneLight);
  drawRoundTombstone(graveyard, 548, 506, 28, 38, stone, stoneLight);
  drawCrossTombstone(graveyard, 588, 502, 24, 42, stone, stoneLight);
  drawRoundTombstone(graveyard, 622, 508, 18, 26, stone, stoneLight);
  container.addChild(graveyard);

  const treeTrunk = new Graphics()
    .moveTo(26, 560)
    .quadraticCurveTo(38, 505, 29, 438)
    .quadraticCurveTo(24, 382, 38, 318)
    .moveTo(29, 462)
    .quadraticCurveTo(12, 424, 8, 372)
    .moveTo(31, 430)
    .quadraticCurveTo(48, 400, 62, 386)
    .moveTo(36, 354)
    .quadraticCurveTo(20, 334, 18, 310)
    .stroke({ width: 11, color: 0x120b2a, cap: 'round', join: 'round' });
  const treeTwigs = new Graphics()
    .moveTo(26, 448)
    .quadraticCurveTo(44, 430, 56, 412)
    .moveTo(48, 408)
    .quadraticCurveTo(58, 413, 72, 400)
    .moveTo(50, 424)
    .quadraticCurveTo(62, 418, 68, 406)
    .moveTo(16, 418)
    .quadraticCurveTo(2, 406, 2, 390)
    .moveTo(61, 388)
    .quadraticCurveTo(72, 374, 84, 370)
    .moveTo(58, 388)
    .quadraticCurveTo(60, 370, 54, 354)
    .moveTo(27, 370)
    .quadraticCurveTo(42, 346, 46, 326)
    .moveTo(29, 342)
    .quadraticCurveTo(14, 334, 12, 320)
    .moveTo(34, 326)
    .quadraticCurveTo(46, 310, 50, 300)
    .stroke({ width: 4.5, color: 0x120b2a, cap: 'round', join: 'round' });
  container.addChild(treeTrunk, treeTwigs);

  const fogLayers: FogLayer[] = [];
  const fogDefs = [
    {
      x: 150,
      y: 527,
      width: 280,
      height: 30,
      alpha: 0.07,
      amplitude: 34,
      speed: 0.22,
      phase: 0.3,
    },
    {
      x: 610,
      y: 520,
      width: 270,
      height: 26,
      alpha: 0.055,
      amplitude: 42,
      speed: 0.18,
      phase: 2.4,
    },
    {
      x: 360,
      y: 338,
      width: 230,
      height: 20,
      alpha: 0.04,
      amplitude: 30,
      speed: 0.26,
      phase: 4.2,
    },
    {
      x: 690,
      y: 256,
      width: 190,
      height: 15,
      alpha: 0.035,
      amplitude: 24,
      speed: 0.3,
      phase: 1.4,
    },
  ];
  for (const definition of fogDefs) {
    const graphic = createFogBlob(
      definition.width,
      definition.height,
      definition.alpha,
      0xc7b3ff
    );
    graphic.position.set(definition.x, definition.y);
    container.addChild(graphic);
    fogLayers.push({
      graphic,
      baseX: definition.x,
      amplitude: definition.amplitude,
      speed: definition.speed,
      phase: definition.phase,
    });
  }

  return {
    container,
    update(time: number): void {
      moonGlow.alpha = 0.86 + 0.14 * Math.sin(time * 1.25);

      for (const twinkle of twinkles) {
        twinkle.graphic.alpha =
          0.35 +
          0.65 * (0.5 + 0.5 * Math.sin(time * twinkle.speed + twinkle.phase));
      }

      for (const layer of fogLayers) {
        layer.graphic.x =
          layer.baseX +
          Math.sin(time * layer.speed + layer.phase) * layer.amplitude;
      }

      for (const bat of bats) {
        bat.graphic.x =
          bat.baseX + Math.sin(time * bat.speed + bat.phase) * bat.range;
        bat.graphic.y =
          bat.baseY + Math.cos(time * bat.speed * 1.4 + bat.phase) * 10;
        const flap = 0.55 + 0.45 * Math.abs(Math.sin(time * 8 + bat.phase));
        bat.graphic.scale.set(bat.scale, bat.scale * flap);
      }
    },
  };
}
