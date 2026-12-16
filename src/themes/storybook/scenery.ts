import { Container, Graphics } from 'pixi.js';
import type { Level, Platform } from '../../game/types';

// Storybook ink & wash platforms
// Soft cel shading with tapered dark plum lines
// Warm parchment tones with subtle shadows

function drawGroundPlatform(graphic: Graphics, platform: Platform): void {
  const { x, y, width, height } = platform;

  // Main platform body with soft gradient
  graphic
    .rect(x, y, width, height)
    .fill(0xe8d5b8) // Warm shadow
    .rect(x, y, width, height - 8)
    .fill(0xf5e6d3); // Parchment top

  // Top edge - thick tapered ink line
  graphic
    .moveTo(x, y + 2)
    .lineTo(x + width, y + 2)
    .stroke({ width: 3, color: 0x5a3348, cap: 'round' }); // Dark plum

  // Bottom edge - thinner line
  graphic
    .moveTo(x, y + height - 2)
    .lineTo(x + width, y + height - 2)
    .stroke({ width: 1.5, color: 0x5a3348, alpha: 0.6 });

  // Side edges - tapered
  graphic
    .moveTo(x + 1, y)
    .lineTo(x + 1, y + height)
    .stroke({ width: 2, color: 0x5a3348, alpha: 0.7 });

  graphic
    .moveTo(x + width - 1, y)
    .lineTo(x + width - 1, y + height)
    .stroke({ width: 2, color: 0x5a3348, alpha: 0.7 });

  // Soft shadow underneath
  graphic
    .rect(x + 4, y + height, width - 8, 6)
    .fill({ color: 0x5a3348, alpha: 0.15 });

  // Subtle ink texture dots
  for (let i = 0; i < width; i += 24) {
    const dotX = x + i + 12;
    const dotY = y + 8;
    graphic.circle(dotX, dotY, 1.5).fill({ color: 0x5a3348, alpha: 0.2 });
  }
}

function drawOneWayPlatform(graphic: Graphics, platform: Platform): void {
  const { x, y, width, height } = platform;

  // Soft rounded platform with ink wash feel
  graphic
    .roundRect(x, y, width, height, 4)
    .fill(0xf5e6d3) // Parchment
    .stroke({ width: 2.5, color: 0x5a3348 }); // Dark plum outline

  // Top highlight - soft gold
  graphic
    .roundRect(x + 3, y + 2, width - 6, 3, 1.5)
    .fill({ color: 0xf2c96b, alpha: 0.5 });

  // Bottom shadow line
  graphic
    .roundRect(x + 3, y + height - 4, width - 6, 2, 1)
    .fill({ color: 0x5a3348, alpha: 0.2 });

  // Dashed line indicator (for one-way platforms)
  const dashWidth = 8;
  const dashGap = 6;
  const lineY = y + height / 2;

  for (let dashX = x + 8; dashX < x + width - 8; dashX += dashWidth + dashGap) {
    graphic
      .rect(dashX, lineY - 0.5, dashWidth, 1)
      .fill({ color: 0x5a3348, alpha: 0.4 });
  }
}

export function createPlatformsView(level: Level): Container {
  const container = new Container();

  for (const platform of level.platforms) {
    const graphic = new Graphics();

    if (platform.oneWay) {
      drawOneWayPlatform(graphic, platform);
    } else {
      drawGroundPlatform(graphic, platform);
    }

    container.addChild(graphic);
  }

  return container;
}

// Decorative elements - storybook style
function createInkFlourish(x: number, y: number, scale: number): Container {
  const container = new Container();
  container.position.set(x, y);
  container.scale.set(scale);

  const graphic = new Graphics();

  // Flowing ink line flourish
  graphic
    .moveTo(0, 0)
    .quadraticCurveTo(15, -8, 30, 0)
    .quadraticCurveTo(45, 8, 60, 0)
    .stroke({ width: 2, color: 0x5a3348, cap: 'round' });

  // Small decorative dots
  graphic.circle(15, -6, 2).fill({ color: 0xd66f92, alpha: 0.6 }); // Rose
  graphic.circle(45, 6, 2).fill({ color: 0x6a84d6, alpha: 0.6 }); // Indigo
  graphic.circle(30, 0, 1.5).fill({ color: 0xf2c96b, alpha: 0.8 }); // Gold

  container.addChild(graphic);
  return container;
}

function createScrollDecoration(x: number, y: number): Container {
  const container = new Container();
  container.position.set(x, y);

  const graphic = new Graphics();

  // Scroll body
  graphic
    .roundRect(-20, -15, 40, 30, 6)
    .fill(0xfff8e7) // Light cream
    .stroke({ width: 2, color: 0x5a3348 });

  // Scroll rolls at ends
  graphic
    .ellipse(-20, 0, 4, 15)
    .fill(0xe8d5b8)
    .stroke({ width: 1.5, color: 0x5a3348 });

  graphic
    .ellipse(20, 0, 4, 15)
    .fill(0xe8d5b8)
    .stroke({ width: 1.5, color: 0x5a3348 });

  // Decorative lines on scroll
  graphic
    .moveTo(-12, -6)
    .lineTo(12, -6)
    .moveTo(-12, 0)
    .lineTo(12, 0)
    .moveTo(-12, 6)
    .lineTo(8, 6)
    .stroke({ width: 1, color: 0x5a3348, alpha: 0.4 });

  container.addChild(graphic);
  return container;
}

export function createDecor(): Container {
  const container = new Container();

  // Add decorative flourishes
  container.addChild(createInkFlourish(100, 100, 1.2));
  container.addChild(createInkFlourish(650, 150, 1));
  container.addChild(createInkFlourish(350, 80, 0.8));

  // Add scroll decorations
  container.addChild(createScrollDecoration(50, 500));
  container.addChild(createScrollDecoration(750, 480));

  return container;
}
