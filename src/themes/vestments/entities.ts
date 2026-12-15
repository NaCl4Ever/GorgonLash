import { Container, Graphics } from 'pixi.js';
import type { Yarn } from '../../game/types';
import type { CollectiblePalette, CollectibleView } from '../types';

const COLLECTIBLE_PALETTES: readonly CollectiblePalette[] = [
  { main: 0xe46a92, dark: 0x7f2f55, light: 0xffd0df, glow: 0xff9db8 },
  { main: 0xeab24c, dark: 0x805519, light: 0xffe6ad, glow: 0xffcf6e },
  { main: 0x55b8b0, dark: 0x21686c, light: 0xd2f7f2, glow: 0x8ee0d9 },
  { main: 0x9275df, dark: 0x49338a, light: 0xe5d8ff, glow: 0xb8a0ff },
  { main: 0xee8468, dark: 0x873b30, light: 0xffd5c8, glow: 0xffa68a },
];

export function createCollectibleView(
  yarn: Yarn,
  index: number
): CollectibleView {
  const palette = COLLECTIBLE_PALETTES[index % COLLECTIBLE_PALETTES.length];
  const container = new Container();

  const glow = new Graphics()
    .circle(0, 0, 24)
    .fill({ color: palette.glow, alpha: 0.16 })
    .circle(0, 0, 15)
    .fill({ color: palette.light, alpha: 0.2 });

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
    .fill({ color: 0xffffff, alpha: 0.6 })
    .star(11, -15, 4, 4.5, 1.3)
    .fill({ color: 0xfff6df, alpha: 0.92 });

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
