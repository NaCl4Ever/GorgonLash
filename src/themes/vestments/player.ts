import type { PlayerArt, ThemeAssets } from '../types';

const HUMANOID_FRAME_HEIGHT = 104;
const HUMANOID_FOOT_BASELINE = 100;

export function createHumanArt(assets: ThemeAssets): PlayerArt {
  return {
    textures: assets,
    baseScale: 0.86,
    anchor: {
      x: 0.5,
      y: HUMANOID_FOOT_BASELINE / HUMANOID_FRAME_HEIGHT,
    },
    shadowColor: 0x11102c,
  };
}
