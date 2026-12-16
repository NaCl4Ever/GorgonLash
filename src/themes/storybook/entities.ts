import { Container, Graphics } from 'pixi.js';
import type { Yarn } from '../../game/types';
import type { CollectiblePalette, CollectibleView } from '../types';

// Storybook ink & wash yarn collectibles
// Soft, hand-painted yarn balls with tapered ink lines
// Warm, inviting colors with subtle cel shading

const COLLECTIBLE_PALETTES: readonly CollectiblePalette[] = [
  {
    main: 0xd66f92, // Rose
    dark: 0x5a3348, // Dark plum
    light: 0xf2a0bd, // Light rose
    glow: 0xf28fb4, // Rose glow
  },
  {
    main: 0xf2c96b, // Gold
    dark: 0x5a3348,
    light: 0xffeedc, // Cream
    glow: 0xf2c96b,
  },
  {
    main: 0x6a84d6, // Indigo
    dark: 0x5a3348,
    light: 0xb8cce8, // Light indigo
    glow: 0x6a84d6,
  },
  {
    main: 0xb89be8, // Purple
    dark: 0x5a3348,
    light: 0xe5d8ff, // Light purple
    glow: 0xb89be8,
  },
  {
    main: 0x8fe0da, // Teal
    dark: 0x5a3348,
    light: 0xd2f7f2, // Light teal
    glow: 0x8fe0da,
  },
];

export function createCollectibleView(
  yarn: Yarn,
  index: number
): CollectibleView {
  const palette = COLLECTIBLE_PALETTES[index % COLLECTIBLE_PALETTES.length];
  const container = new Container();

  // Soft glow - larger, more diffuse
  const glow = new Graphics()
    .circle(0, 0, 28)
    .fill({ color: palette.glow, alpha: 0.2 })
    .circle(0, 0, 18)
    .fill({ color: palette.light, alpha: 0.25 });

  // Yarn ball body - soft, rounded with cel shading
  const piece = new Graphics();

  // Main ball shape with soft shadow
  piece
    .circle(0, 2, 14) // Shadow offset
    .fill({ color: palette.dark, alpha: 0.3 })
    .circle(0, 0, 13)
    .fill(palette.main);

  // Yarn strands - flowing curves with tapered lines
  piece
    .moveTo(9, 10)
    .quadraticCurveTo(18, 14, 15, 22)
    .quadraticCurveTo(13, 27, 23, 26)
    .stroke({
      width: 2.2,
      color: palette.dark,
      cap: 'round',
      join: 'round',
    });

  // Circular wrap lines
  piece
    .ellipse(0, 0, 12, 5)
    .stroke({ width: 1.8, color: palette.dark, alpha: 0.7 });

  piece
    .arc(-1, -1, 9, -0.9, 1.1)
    .stroke({ width: 2, color: palette.dark, alpha: 0.7 });

  piece
    .arc(2, 1, 8.5, 2.1, 4.3)
    .stroke({ width: 2, color: palette.dark, alpha: 0.7 });

  // Highlight arc - soft cel shading
  piece
    .arc(-2, -2, 8.5, -2.4, -1.1)
    .stroke({ width: 2.5, color: palette.light, cap: 'round' });

  // Sparkle highlight
  piece.circle(-6, -6, 2.5).fill({ color: 0xffffff, alpha: 0.7 });

  // Small star sparkle
  piece.star(11, -15, 4, 4.5, 1.3).fill({ color: 0xffeedc, alpha: 0.95 });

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
