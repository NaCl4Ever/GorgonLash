import type { PlayerArt, ThemeAssets } from '../types';

// Storybook ink & wash player art settings
// Matches the character rig aesthetic
// Warm skin tones with dark plum outlines

export function createPlayerArt(assets: ThemeAssets): PlayerArt {
  return {
    textures: assets,
    baseScale: 0.9, // Slightly larger than vestments theme
    anchor: { x: 0.5, y: 0.95 }, // Anchor near feet
    shadowColor: 0x5a3348, // Dark plum shadow
  };
}
