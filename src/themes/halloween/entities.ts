import { Container, Graphics, type Texture } from 'pixi.js';
import type { Yarn } from '../../game/types';
import type { CollectiblePalette, CollectibleView, PlayerArt } from '../types';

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
  yarn: Yarn,
  index: number
): CollectibleView {
  const palette = COLLECTIBLE_PALETTES[index % COLLECTIBLE_PALETTES.length];
  const container = new Container();

  const glow = new Graphics()
    .circle(0, 0, 24)
    .fill({ color: palette.glow, alpha: 0.12 })
    .circle(0, 0, 15)
    .fill({ color: palette.light, alpha: 0.14 });

  const piece = new Graphics()
    .moveTo(9, 10)
    .quadraticCurveTo(18, 14, 15, 22)
    .quadraticCurveTo(13, 27, 23, 26)
    .stroke({
      width: 2.2,
      color: palette.dark,
      cap: 'round',
      join: 'round',
    })
    .circle(0, 0, 13)
    .fill(palette.main)
    .stroke({ width: 2.2, color: palette.dark })
    .ellipse(0, 0, 12, 4.5)
    .stroke({ width: 1.8, color: palette.dark, alpha: 0.65 })
    .arc(-1, -1, 9, -0.9, 1.1)
    .stroke({ width: 2, color: palette.dark, alpha: 0.7 })
    .arc(2, 1, 8.5, 2.1, 4.3)
    .stroke({ width: 2, color: palette.dark, alpha: 0.7 })
    .arc(-2, -2, 8.5, -2.4, -1.1)
    .stroke({ width: 2.2, color: palette.light, cap: 'round' })
    .circle(-6, -6, 2)
    .fill({ color: 0xffffff, alpha: 0.55 })
    .star(11, -15, 4, 4.5, 1.3)
    .fill({ color: 0xfff6df, alpha: 0.9 });

  container.addChild(glow, piece);
  return {
    container,
    glow,
    baseX: yarn.x,
    baseY: yarn.y,
    phase: index * 1.15,
    palette,
  };
}
