import { Container, FillGradient, Graphics, type Texture } from 'pixi.js';
import type { Candy, Rect } from '../../game/types';
import type {
  CollectiblePalette,
  CollectibleView,
  GateView,
  PlayerArt,
} from '../types';

const COLLECTIBLE_PALETTES: readonly CollectiblePalette[] = [
  { main: 0xff7fbf, dark: 0x9c2b6b, light: 0xffd3ea, glow: 0xff8fc8 },
  { main: 0xffb347, dark: 0xa85a12, light: 0xffe1a6, glow: 0xffb347 },
  { main: 0x8de9ff, dark: 0x2c7e9e, light: 0xd3f8ff, glow: 0x8de9ff },
  { main: 0xc39bff, dark: 0x673c9e, light: 0xeadcff, glow: 0xc39bff },
  { main: 0xff8f6b, dark: 0xa83d2e, light: 0xffd8cb, glow: 0xff9f7a },
];

export function createGhostArt(texture: Texture): PlayerArt {
  return {
    texture,
    baseScale: 0.92,
    shadowColor: 0x0b0619,
  };
}

export function createCollectibleView(
  candy: Candy,
  index: number
): CollectibleView {
  const palette = COLLECTIBLE_PALETTES[index % COLLECTIBLE_PALETTES.length];
  const container = new Container();

  const glow = new Graphics()
    .circle(0, 0, 22)
    .fill({ color: palette.glow, alpha: 0.12 })
    .circle(0, 0, 13)
    .fill({ color: palette.light, alpha: 0.14 });

  const piece = new Graphics();
  piece
    .poly([-13, -8, -22, -12, -22, 12, -13, 8])
    .fill(palette.main)
    .stroke({ width: 2, color: palette.dark })
    .poly([13, -8, 22, -12, 22, 12, 13, 8])
    .fill(palette.main)
    .stroke({ width: 2, color: palette.dark })
    .circle(0, 0, 11)
    .fill(palette.main)
    .stroke({ width: 2.2, color: palette.dark })
    .roundRect(-3, -10, 6, 20, 3)
    .fill({ color: palette.light, alpha: 0.58 })
    .ellipse(-4.5, -4.5, 3.2, 2)
    .fill({ color: 0xffffff, alpha: 0.68 })
    .star(11, -15, 4, 4.5, 1.3)
    .fill({ color: 0xfff6df, alpha: 0.9 });

  container.addChild(glow, piece);
  return {
    container,
    glow,
    baseX: candy.x,
    baseY: candy.y,
    phase: index * 1.15,
    palette,
  };
}

export function createGateView(portal: Rect): GateView {
  const centerX = portal.x + portal.width / 2;
  const bottom = portal.y + portal.height;
  const top = -portal.height;
  const archCenterY = top + 26;
  const openingCenterY = top / 2;

  const container = new Container();
  container.position.set(centerX, bottom);

  const glow = new Graphics()
    .circle(0, -78, 76)
    .fill({ color: 0x9b6dff, alpha: 0.11 })
    .circle(0, -72, 54)
    .fill({ color: 0x8cf0ff, alpha: 0.1 });
  container.addChild(glow);

  const frame = new Graphics();
  frame
    .moveTo(-40, 0)
    .lineTo(-40, archCenterY)
    .arc(0, archCenterY, 40, Math.PI, 0, false)
    .lineTo(40, 0)
    .closePath()
    .fill(0x352458)
    .stroke({ width: 3, color: 0x7658ab });

  const opening = new FillGradient({
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    colorStops: [
      { offset: 0, color: 0x120a2b },
      { offset: 0.55, color: 0x2c1456 },
      { offset: 1, color: 0x532486 },
    ],
  });
  frame
    .moveTo(-26, 0)
    .lineTo(-26, archCenterY)
    .arc(0, archCenterY, 26, Math.PI, 0, false)
    .lineTo(26, 0)
    .closePath()
    .fill(opening)
    .stroke({ width: 2, color: 0x180c30 });

  frame
    .ellipse(0, openingCenterY + 4, 18, 54)
    .fill({ color: 0x9cf2ff, alpha: 0.1 });

  frame
    .roundRect(-46, -18, 18, 20, 5)
    .fill(0x433066)
    .stroke({ width: 2, color: 0x7658ab })
    .roundRect(28, -18, 18, 20, 5)
    .fill(0x433066)
    .stroke({ width: 2, color: 0x7658ab });

  frame
    .moveTo(-28, -92)
    .lineTo(-28, -66)
    .moveTo(28, -92)
    .lineTo(28, -66)
    .stroke({ width: 2, color: 0x56408a, alpha: 0.75 });

  container.addChild(frame);

  const keystone = new Graphics().star(0, top - 3, 4, 7.5, 2.5).fill(0xffd27a);
  container.addChild(keystone);

  const swirl = new Container();
  swirl.position.set(0, openingCenterY);

  const coreGlow = new Graphics()
    .circle(0, 0, 23)
    .fill({ color: 0x7a4dff, alpha: 0.4 })
    .circle(0, 0, 16)
    .fill({ color: 0x8cf0ff, alpha: 0.32 });

  const swirlA = new Container();
  swirlA.addChild(
    new Graphics()
      .arc(0, 0, 20, 0, Math.PI * 1.15)
      .stroke({ width: 3.2, color: 0xb8fff4, cap: 'round' }),
    new Graphics()
      .ellipse(0, 0, 20, 8)
      .stroke({ width: 2, color: 0xff9bd2, alpha: 0.9 })
  );

  const swirlB = new Container();
  swirlB.addChild(
    new Graphics()
      .arc(0, 0, 13.5, Math.PI * 0.5, Math.PI * 1.7)
      .stroke({ width: 2.6, color: 0xff9bd2, cap: 'round' }),
    new Graphics()
      .ellipse(0, 0, 17, 7)
      .stroke({ width: 1.8, color: 0xfff3d6, alpha: 0.8 })
  );

  const orb = new Graphics().circle(0, 0, 4.4).fill(0xfff6e0);
  swirl.addChild(coreGlow, swirlA, swirlB, orb);
  container.addChild(swirl);

  const bars = new Graphics();
  bars
    .roundRect(-14, top + 10, 7, portal.height - 24, 3.5)
    .fill(0x1a1130)
    .stroke({ width: 1.5, color: 0x5a4685 });
  bars
    .roundRect(7, top + 10, 7, portal.height - 24, 3.5)
    .fill(0x1a1130)
    .stroke({ width: 1.5, color: 0x5a4685 });
  bars
    .roundRect(-24, -68, 48, 7, 3.5)
    .fill(0x1a1130)
    .stroke({ width: 1.5, color: 0x5a4685 });
  bars
    .roundRect(-8, -76, 16, 13, 4)
    .fill(0xf0aa4c)
    .stroke({ width: 1.5, color: 0x7a4515 });
  bars
    .arc(0, -76, 5, Math.PI, 0, false)
    .stroke({ width: 2.4, color: 0xffd58a });
  bars.circle(0, -70, 1.7).fill(0x5a3212);
  container.addChild(bars);

  return {
    container,
    centerX,
    centerY: bottom + openingCenterY,
    sync(open: boolean, time: number): void {
      bars.visible = !open;
      glow.alpha = open ? 0.82 + 0.18 * Math.sin(time * 4.2) : 0.22;
      glow.scale.set(open ? 1 + 0.04 * Math.sin(time * 3.1) : 0.92);
      swirl.alpha = open ? 1 : 0.34;
      const spinSpeed = open ? 1.75 : 0.28;
      swirlA.rotation = time * spinSpeed;
      swirlB.rotation = -time * spinSpeed * 1.35;
      const pulse = open ? 1 + 0.045 * Math.sin(time * 4.5) : 0.9;
      swirl.scale.set(pulse);
      keystone.alpha = open ? 0.8 + 0.2 * Math.sin(time * 5) : 0.55;
    },
  };
}
