import { Container, Graphics } from 'pixi.js';
import type { Level, Platform } from '../../game/types';

function drawDiamond(
  graphic: Graphics,
  x: number,
  y: number,
  radius: number
): void {
  graphic.poly([x, y - radius, x + radius, y, x, y + radius, x - radius, y]);
}

function drawGroundPlatform(graphic: Graphics, platform: Platform): void {
  const { x, y, width, height } = platform;

  graphic
    .rect(x, y + 13, width, height - 13)
    .fill(0x2b295a)
    .rect(x, y + 27, width, height - 27)
    .fill(0x211f49);

  const rowBounds = [
    { top: y + 13, bottom: y + 25.5, offset: 25, step: 46 },
    { top: y + 26.5, bottom: y + 39.5, offset: 4, step: 46 },
    { top: y + 40.5, bottom: y + height, offset: 25, step: 46 },
  ];
  for (const row of rowBounds) {
    graphic
      .rect(x, row.top, width, 1.5)
      .fill({ color: 0x15132f, alpha: 0.55 })
      .rect(x, row.top + 1.5, width, 1)
      .fill({ color: 0x6a63a2, alpha: 0.16 });

    for (let seamX = x + row.offset; seamX < x + width - 2; seamX += row.step) {
      if (seamX <= x + 2) {
        continue;
      }
      graphic
        .rect(seamX, row.top, 1.6, row.bottom - row.top)
        .fill({ color: 0x15132f, alpha: 0.55 })
        .rect(seamX + 1.6, row.top, 1, row.bottom - row.top)
        .fill({ color: 0x6a63a2, alpha: 0.16 });
    }
  }

  graphic
    .rect(x, y + 13, 4, height - 13)
    .fill({ color: 0x100f2b, alpha: 0.32 })
    .rect(x + width - 4, y + 13, 4, height - 13)
    .fill({ color: 0x100f2b, alpha: 0.32 });

  graphic
    .rect(x, y, width, 10)
    .fill(0xe9d9b9)
    .rect(x, y, width, 2.5)
    .fill(0xfff4dc)
    .rect(x, y + 10, width, 2.5)
    .fill(0xd2a554)
    .rect(x, y + 12.5, width, 2)
    .fill({ color: 0x161432, alpha: 0.55 });

  for (let studX = x + 26; studX < x + width - 10; studX += 52) {
    drawDiamond(graphic, studX, y + 5.4, 2.2);
    graphic.fill({ color: 0xe3b661, alpha: 0.9 });
  }
}

function drawOneWayPlatform(graphic: Graphics, platform: Platform): void {
  const { x, y, width, height } = platform;
  const radius = Math.min(6, height / 2);
  const midX = x + width / 2;
  const centerY = y + height / 2 + 1;

  graphic
    .roundRect(x, y, width, height, radius)
    .fill(0x5b3e4d)
    .stroke({ width: 2, color: 0x241a3a });
  graphic
    .roundRect(x + 2, y + 2, width - 4, 3, 1.5)
    .fill(0xf0c76c)
    .roundRect(x + 3, y + 2, width - 6, 1.2, 0.6)
    .fill({ color: 0xfff2cc, alpha: 0.85 });
  graphic
    .roundRect(x + 3, y + height - 4, width - 6, 2.2, 1)
    .fill({ color: 0x1e1330, alpha: 0.8 });

  graphic
    .moveTo(midX - 26, centerY)
    .lineTo(midX - 9, centerY)
    .moveTo(midX + 9, centerY)
    .lineTo(midX + 26, centerY)
    .stroke({ width: 1.4, color: 0xa07d62, alpha: 0.7 });

  drawDiamond(graphic, midX, centerY, 3.6);
  graphic.fill(0xe8c576).stroke({ width: 1, color: 0x3a2230 });

  graphic
    .circle(x + 11, centerY, 1.8)
    .fill(0xf4d27c)
    .stroke({ width: 1.1, color: 0x6e4b25 })
    .circle(x + width - 11, centerY, 1.8)
    .fill(0xf4d27c)
    .stroke({ width: 1.1, color: 0x6e4b25 });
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

function createSewingBasket(x: number, y: number): Container {
  const container = new Container();
  container.position.set(x, y);

  const graphic = new Graphics();

  // Yarn balls peek over the basket rim.
  graphic
    .circle(-10, -22, 7)
    .fill(0xe46a92)
    .stroke({ width: 1.6, color: 0x7f2f55 })
    .circle(2, -25, 7.5)
    .fill(0xeab24c)
    .stroke({ width: 1.6, color: 0x805519 })
    .circle(11, -21, 6.5)
    .fill(0x55b8b0)
    .stroke({ width: 1.6, color: 0x21686c });

  graphic
    .arc(-10, -22, 5.5, -1, 1.2)
    .stroke({ width: 1.2, color: 0xffd0df, alpha: 0.75 })
    .arc(2, -25, 6, -2.2, -0.7)
    .stroke({ width: 1.2, color: 0xffe6ad, alpha: 0.75 })
    .arc(11, -21, 5, -1.1, 1.2)
    .stroke({ width: 1.2, color: 0xd2f7f2, alpha: 0.75 });

  graphic
    .moveTo(2, -32)
    .quadraticCurveTo(8, -39, 13, -34)
    .quadraticCurveTo(17, -30, 20, -35)
    .stroke({ width: 1.5, color: 0xeab24c, cap: 'round' });

  // Wicker basket body and rim.
  graphic
    .moveTo(-17, -18)
    .lineTo(17, -18)
    .lineTo(13, 0)
    .quadraticCurveTo(0, 3, -13, 0)
    .closePath()
    .fill(0x9a6a44)
    .stroke({ width: 2, color: 0x3f2618 });

  graphic
    .moveTo(-14, -12)
    .quadraticCurveTo(0, -9, 14, -12)
    .moveTo(-12, -6)
    .quadraticCurveTo(0, -3, 12, -6)
    .stroke({ width: 1.3, color: 0x5f3a22, alpha: 0.8 });

  for (const weaveX of [-9, 0, 9]) {
    graphic
      .moveTo(weaveX, -18)
      .lineTo(weaveX * 0.8, -1.5)
      .stroke({ width: 1.2, color: 0x6b4428, alpha: 0.55 });
  }

  graphic
    .roundRect(-19, -21, 38, 5, 2.5)
    .fill(0xc38f5c)
    .stroke({ width: 1.6, color: 0x3f2618 });

  container.addChild(graphic);
  return container;
}

function createDressForm(x: number, y: number): Container {
  const container = new Container();
  container.position.set(x, y);

  const graphic = new Graphics();

  // Tripod stand.
  graphic
    .moveTo(0, -8)
    .lineTo(-10, -1)
    .moveTo(0, -8)
    .lineTo(10, -1)
    .moveTo(0, -8)
    .lineTo(0, 0)
    .stroke({ width: 2, color: 0x4a3238, cap: 'round' });
  graphic
    .roundRect(-1.6, -34, 3.2, 28, 1.6)
    .fill(0x5a3d44)
    .stroke({ width: 1.2, color: 0x281722 });

  // Neck knob and linen dress form.
  graphic
    .circle(0, -62, 3.2)
    .fill(0xd9b48a)
    .stroke({ width: 1.5, color: 0x3b2330 })
    .moveTo(-11, -58)
    .quadraticCurveTo(0, -62, 11, -58)
    .quadraticCurveTo(15, -50, 10, -42)
    .quadraticCurveTo(13, -34, 9, -30)
    .lineTo(-9, -30)
    .quadraticCurveTo(-13, -34, -10, -42)
    .quadraticCurveTo(-15, -50, -11, -58)
    .closePath()
    .fill(0xefe2c7)
    .stroke({ width: 1.8, color: 0x5a4a66 });

  // Half-draped rose vestment with gold trim and pins.
  graphic
    .moveTo(-11, -55)
    .quadraticCurveTo(-2, -52, 4, -45)
    .lineTo(9, -30)
    .lineTo(2, -31)
    .lineTo(-4, -44)
    .quadraticCurveTo(-9, -49, -11, -55)
    .closePath()
    .fill(0x8f3b62)
    .stroke({ width: 1.4, color: 0x3c1630 });

  graphic
    .moveTo(-8, -52)
    .quadraticCurveTo(-1, -47, 4, -36)
    .stroke({ width: 1.3, color: 0xf0c76c, alpha: 0.9 });

  graphic
    .circle(-3.5, -53, 1.1)
    .fill(0xf4d27c)
    .stroke({ width: 0.8, color: 0x7a5528 })
    .circle(2.5, -48, 1.1)
    .fill(0xf4d27c)
    .stroke({ width: 0.8, color: 0x7a5528 })
    .circle(-1.5, -40, 1.1)
    .fill(0xf4d27c)
    .stroke({ width: 0.8, color: 0x7a5528 });

  container.addChild(graphic);
  return container;
}

export function createVestryDecor(): Container {
  const container = new Container();
  container.addChild(createSewingBasket(22, 552), createDressForm(590, 552));
  return container;
}
