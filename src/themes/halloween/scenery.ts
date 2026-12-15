import { Container, Graphics } from 'pixi.js';
import type { Level, Platform } from '../../game/types';

function drawGroundPlatform(graphic: Graphics, platform: Platform): void {
  const { x, y, width, height } = platform;

  graphic.rect(x, y, width, height).fill(0x241a41);
  graphic.rect(x, y + 16, width, height - 16).fill(0x1a1132);
  graphic.rect(x, y, 4, height).fill({ color: 0x120c26, alpha: 0.35 });
  graphic
    .rect(x + width - 4, y, 4, height)
    .fill({ color: 0x120c26, alpha: 0.35 });

  const pebbleRatios = [0.1, 0.28, 0.5, 0.72, 0.9];
  pebbleRatios.forEach((ratio, index) => {
    const pebbleWidth = 10 + (index % 3) * 4;
    graphic
      .roundRect(
        x + width * ratio - pebbleWidth / 2,
        y + 25 + (index % 2) * 11,
        pebbleWidth,
        7,
        3.5
      )
      .fill({ color: 0x38285c, alpha: 0.85 });
  });

  graphic.rect(x, y, width, 9).fill(0x6f4f9b);
  graphic.rect(x, y, width, 3).fill(0xa586d6);
  graphic.rect(x, y + 9, width, 3).fill({ color: 0x4b3370, alpha: 0.8 });

  const tuftXs = [x + width * 0.18, x + width * 0.62, x + width * 0.86];
  for (const tuftX of tuftXs) {
    graphic.poly([tuftX - 5, y, tuftX - 2, y - 6, tuftX, y]).fill(0x4d9c8d);
    graphic.poly([tuftX, y, tuftX + 3, y - 8, tuftX + 6, y]).fill(0x63b7a0);
  }
}

function drawOneWayPlatform(graphic: Graphics, platform: Platform): void {
  const { x, y, width, height } = platform;
  const radius = Math.min(7, height / 2);

  graphic
    .roundRect(x, y, width, height, radius)
    .fill(0x3c2452)
    .stroke({ width: 2, color: 0x201132 });
  graphic.roundRect(x + 2, y + 2, width - 4, 3, 1.5).fill(0xffa64d);
  graphic
    .roundRect(x + 3, y + 2, width - 6, 1.2, 0.6)
    .fill({ color: 0xffe4b3, alpha: 0.8 });
  graphic
    .roundRect(x + 3, y + height - 4, width - 6, 2, 1)
    .fill({ color: 0x1c1030, alpha: 0.75 });
  graphic.circle(x + 11, y + height / 2 + 1, 2).fill(0x201132);
  graphic.circle(x + width - 11, y + height / 2 + 1, 2).fill(0x201132);

  graphic
    .moveTo(x + 22, y + height / 2 + 2)
    .lineTo(x + width * 0.36, y + height / 2 + 2)
    .moveTo(x + width * 0.62, y + height / 2 + 2)
    .lineTo(x + width - 22, y + height / 2 + 2)
    .stroke({ width: 1.2, color: 0x5d3c79, alpha: 0.65 });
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

function createPumpkin(x: number, y: number, scale: number): Container {
  const container = new Container();
  container.position.set(x, y);
  container.scale.set(scale);

  const glow = new Graphics()
    .ellipse(0, -16, 30, 26)
    .fill({ color: 0xffa23c, alpha: 0.09 })
    .ellipse(0, -16, 19, 16)
    .fill({ color: 0xffc35a, alpha: 0.08 });

  const body = new Graphics();
  body.ellipse(0, -15, 22, 17).fill(0xc9571c);
  body.ellipse(-8, -15, 11, 16).fill(0xe57422);
  body.ellipse(8, -15, 11, 16).fill(0xe57422);
  body.ellipse(0, -15, 10, 16.5).fill(0xff9a3c);
  body.ellipse(0, -15, 22, 17).stroke({ width: 2, color: 0x8f3c16 });
  body
    .roundRect(-4, -36, 8, 12, 3)
    .fill(0x4c7c53)
    .roundRect(-4, -36, 8, 4, 2)
    .fill({ color: 0x78a36a, alpha: 0.7 });

  body.poly([-10, -20, -5, -26, 0, -20]).fill(0xffe08a);
  body.poly([3, -20, 8, -26, 13, -20]).fill(0xffe08a);
  body.poly([-1, -14, 3, -19, 7, -14]).fill(0xffe08a);
  body
    .poly([
      -12, -9, -8, -12, -4, -8, 0, -12, 4, -8, 8, -12, 13, -9, 10, -3, 6, 0, 2,
      -4, -2, 0, -6, -4, -10, -4,
    ])
    .fill(0xffe08a);

  container.addChild(glow, body);
  return container;
}

export function createPumpkinDecor(): Container {
  const container = new Container();
  container.addChild(
    createPumpkin(22, 553, 0.9),
    createPumpkin(566, 552, 0.78)
  );
  return container;
}
