import { Container, FillGradient, Graphics, Sprite, type Texture } from 'pixi.js';
import {
  LAND_SQUASH_TIME,
  MOVE_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  RESPAWN_FLASH_TIME,
} from '../game/constants';
import type { Candy, GameState, Level, Platform, Rect } from '../game/types';

const GHOST_BASE_SCALE = 0.92;

export interface CandyPalette {
  main: number;
  dark: number;
  light: number;
  glow: number;
}

export const CANDY_PALETTES: readonly CandyPalette[] = [
  { main: 0xff7fbf, dark: 0x9c2b6b, light: 0xffd3ea, glow: 0xff8fc8 },
  { main: 0xffb347, dark: 0xa85a12, light: 0xffe1a6, glow: 0xffb347 },
  { main: 0x8de9ff, dark: 0x2c7e9e, light: 0xd3f8ff, glow: 0x8de9ff },
  { main: 0xc39bff, dark: 0x673c9e, light: 0xeadcff, glow: 0xc39bff },
  { main: 0xff8f6b, dark: 0xa83d2e, light: 0xffd8cb, glow: 0xff9f7a },
];

export interface GhostView {
  container: Container;
  sync(state: GameState): void;
}

export interface CandyView {
  container: Container;
  glow: Graphics;
  baseX: number;
  baseY: number;
  phase: number;
  palette: CandyPalette;
}

export interface PortalView {
  container: Container;
  centerX: number;
  centerY: number;
  sync(open: boolean, time: number): void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function createGhostView(texture: Texture): GhostView {
  const container = new Container();
  const shadow = new Graphics()
    .ellipse(0, 0, 19, 5.5)
    .fill({ color: 0x0b0619, alpha: 0.38 });
  const sprite = new Sprite({ texture, anchor: 0.5 });
  container.addChild(shadow, sprite);

  return {
    container,
    sync(state: GameState): void {
      const player = state.player;
      const centerX = player.x + PLAYER_WIDTH / 2;
      const centerY = player.y + PLAYER_HEIGHT / 2;
      const isPlaying = state.status === 'playing';
      const grounded = player.grounded && isPlaying;

      shadow.position.set(centerX, player.y + PLAYER_HEIGHT + 2);
      shadow.alpha = grounded
        ? 0.34 + 0.04 * Math.sin(state.time * 3.2)
        : 0;

      let spriteY =
        centerY + (grounded ? Math.sin(state.time * 3.2) * 1.8 : 0);
      let scaleMulX = 1;
      let scaleMulY = 1;
      let rotation = clamp(player.vx / MOVE_SPEED, -1, 1) * 0.14;

      if (!grounded && isPlaying) {
        const vyRatio = clamp(player.vy / 900, -0.25, 0.25);
        scaleMulY += vyRatio * 0.32;
        scaleMulX -= vyRatio * 0.18;
      }

      const landRatio = clamp(player.landSquashTimer / LAND_SQUASH_TIME, 0, 1);
      const squash = landRatio * landRatio;
      scaleMulX *= 1 + 0.18 * squash;
      scaleMulY *= 1 - 0.16 * squash;

      if (grounded) {
        const breath = Math.sin(state.time * 2.6);
        scaleMulY *= 1 + 0.015 * breath;
        scaleMulX *= 1 - 0.012 * breath;
      }

      let alpha = 1;
      if (state.respawnFlashTimer > 0) {
        const progress = 1 - state.respawnFlashTimer / RESPAWN_FLASH_TIME;
        alpha = 0.3 + 0.7 * progress;
      }

      if (state.status === 'won') {
        const winProgress = clamp(state.winTimer / 0.8, 0, 1);
        spriteY -= winProgress * 38;
        alpha = Math.min(alpha, Math.max(0, 1 - winProgress * 1.15));
        rotation += Math.sin(state.time * 9) * 0.05 * winProgress;
        const pop = 1 + 0.12 * Math.sin(winProgress * Math.PI);
        scaleMulX *= pop;
        scaleMulY *= pop;
      }

      sprite.position.set(centerX, spriteY);
      sprite.rotation = rotation;
      sprite.scale.set(
        player.facing * GHOST_BASE_SCALE * scaleMulX,
        GHOST_BASE_SCALE * scaleMulY
      );
      container.alpha = alpha;
    },
  };
}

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
  graphic
    .rect(x, y + 9, width, 3)
    .fill({ color: 0x4b3370, alpha: 0.8 });

  const tuftXs = [x + width * 0.18, x + width * 0.62, x + width * 0.86];
  for (const tuftX of tuftXs) {
    graphic
      .poly([tuftX - 5, y, tuftX - 2, y - 6, tuftX, y])
      .fill(0x4d9c8d);
    graphic
      .poly([tuftX, y, tuftX + 3, y - 8, tuftX + 6, y])
      .fill(0x63b7a0);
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
  body
    .ellipse(0, -15, 22, 17)
    .stroke({ width: 2, color: 0x8f3c16 });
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
      -12, -9, -8, -12, -4, -8, 0, -12, 4, -8, 8, -12, 13, -9, 10, -3, 6,
      0, 2, -4, -2, 0, -6, -4, -10, -4,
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

export function createCandyView(candy: Candy, index: number): CandyView {
  const palette = CANDY_PALETTES[index % CANDY_PALETTES.length];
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

export function syncCandyView(
  view: CandyView,
  collected: boolean,
  time: number
): void {
  view.container.visible = !collected;
  if (collected) {
    return;
  }
  const bob = Math.sin(time * 3 + view.phase) * 4;
  view.container.position.set(view.baseX, view.baseY + bob);
  view.container.rotation = Math.sin(time * 1.8 + view.phase) * 0.08;
  view.glow.alpha = 0.7 + 0.3 * Math.sin(time * 4 + view.phase);
}

export function createPortalView(portal: Rect): PortalView {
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

  const keystone = new Graphics()
    .star(0, top - 3, 4, 7.5, 2.5)
    .fill(0xffd27a);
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
