import { Container, FillGradient, Graphics } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../../game/constants';
import type { BackdropView } from '../types';

// Storybook ink & wash backdrop
// Soft parchment background with subtle ink wash clouds
// Warm, inviting, hand-painted feel

export function createBackdrop(): BackdropView {
  const container = new Container();

  // Base parchment background with soft gradient
  const parchment = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0xfff8e7 }, // Light cream top
      { offset: 0.3, color: 0xf5e6d3 }, // Warm parchment
      { offset: 0.7, color: 0xe8d5b8 }, // Slightly darker
      { offset: 1, color: 0xd4c4a8 }, // Warm shadow bottom
    ],
  });

  container.addChild(
    new Graphics().rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill(parchment)
  );

  // Soft ink wash clouds - top layer
  const inkWashTop = new Graphics();

  // Large soft cloud top-left
  inkWashTop.ellipse(180, 120, 220, 80).fill({ color: 0xd66f92, alpha: 0.08 }); // Rose wash

  // Cloud top-right
  inkWashTop.ellipse(620, 90, 180, 70).fill({ color: 0x6a84d6, alpha: 0.07 }); // Indigo wash

  // Mid-left cloud
  inkWashTop.ellipse(100, 280, 160, 60).fill({ color: 0xf2c96b, alpha: 0.06 }); // Gold wash

  container.addChild(inkWashTop);

  // Subtle ink splatter dots - like ink wash texture
  const inkSplatter = new Graphics();
  const splatterPositions = [
    { x: 120, y: 150, r: 3, color: 0x5a3348, alpha: 0.15 },
    { x: 680, y: 180, r: 2.5, color: 0x5a3348, alpha: 0.12 },
    { x: 240, y: 320, r: 2, color: 0x5a3348, alpha: 0.1 },
    { x: 560, y: 260, r: 3.5, color: 0x5a3348, alpha: 0.13 },
    { x: 400, y: 140, r: 2.8, color: 0x5a3348, alpha: 0.11 },
    { x: 720, y: 340, r: 2.2, color: 0x5a3348, alpha: 0.09 },
    { x: 80, y: 400, r: 3, color: 0x5a3348, alpha: 0.14 },
    { x: 500, y: 380, r: 2.6, color: 0x5a3348, alpha: 0.12 },
  ];

  for (const dot of splatterPositions) {
    inkSplatter.circle(dot.x, dot.y, dot.r).fill({
      color: dot.color,
      alpha: dot.alpha,
    });
  }

  container.addChild(inkSplatter);

  // Soft vignette edges - darker at corners
  const vignette = new Graphics();

  // Top-left corner vignette
  vignette.ellipse(-50, -50, 300, 200).fill({ color: 0x5a3348, alpha: 0.08 });

  // Top-right corner vignette
  vignette
    .ellipse(WORLD_WIDTH + 50, -50, 300, 200)
    .fill({ color: 0x5a3348, alpha: 0.08 });

  // Bottom corners vignette
  vignette
    .ellipse(-50, WORLD_HEIGHT + 50, 350, 250)
    .fill({ color: 0x5a3348, alpha: 0.1 });

  vignette
    .ellipse(WORLD_WIDTH + 50, WORLD_HEIGHT + 50, 350, 250)
    .fill({ color: 0x5a3348, alpha: 0.1 });

  container.addChild(vignette);

  // Subtle horizontal ink wash line - like a horizon
  const horizonLine = new Graphics();
  horizonLine
    .moveTo(0, 480)
    .quadraticCurveTo(400, 470, WORLD_WIDTH, 485)
    .stroke({ width: 1.5, color: 0x5a3348, alpha: 0.08 });

  container.addChild(horizonLine);

  // Floating dust motes - soft sparkles
  const motes: Array<{
    graphic: Graphics;
    baseX: number;
    baseY: number;
    baseAlpha: number;
    ampX: number;
    ampY: number;
    speed: number;
    phase: number;
  }> = [];

  const moteCount = 18;
  for (let i = 0; i < moteCount; i++) {
    const x = 80 + (i * 640) / moteCount;
    const y = 100 + (i % 5) * 80;
    const radius = 1.2 + (i % 3) * 0.8;

    const graphic = new Graphics()
      .circle(0, 0, radius)
      .fill({ color: 0xf2c96b, alpha: 0.4 });

    graphic.position.set(x, y);
    container.addChild(graphic);

    motes.push({
      graphic,
      baseX: x,
      baseY: y,
      baseAlpha: 0.4,
      ampX: 8 + (i % 4) * 4,
      ampY: 6 + (i % 3) * 3,
      speed: 0.3 + (i % 5) * 0.1,
      phase: i * 0.7,
    });
  }

  return {
    container,
    update(time: number): void {
      // Animate dust motes - gentle floating motion
      for (const mote of motes) {
        mote.graphic.x =
          mote.baseX + Math.sin(time * mote.speed + mote.phase) * mote.ampX;
        mote.graphic.y =
          mote.baseY +
          Math.cos(time * mote.speed * 0.8 + mote.phase * 1.3) * mote.ampY;
        mote.graphic.alpha =
          mote.baseAlpha *
          (0.6 + 0.4 * Math.sin(time * mote.speed * 1.5 + mote.phase * 2));
      }
    },
  };
}
