import { WARDROBE_LAYER_KEYS } from '../../game/wardrobe';
import { Container, Graphics } from 'pixi.js';
import type { ThemeDefinition } from '../types';
import { createBackdrop } from './backdrop';
import { createCollectibleView } from './entities';
import { storybookHud } from './hud';
import { createPlayerArt } from './player';
import { createDecor, createPlatformsView } from './scenery';
import { storybookCopy, storybookPalette } from './tokens';

// Storybook ink & wash theme
// Soft, hand-painted aesthetic with warm parchment tones
// Dark plum ink lines, gold/rose/indigo accents
// Matches the character rig art direction

const wardrobeAssets = Object.fromEntries(
  WARDROBE_LAYER_KEYS.map((asset) => [
    asset,
    `/themes/vestments/wardrobe/${asset}.svg`,
  ])
);

export const storybookTheme: ThemeDefinition = {
  assets: wardrobeAssets,
  copy: storybookCopy,
  palette: storybookPalette,
  hud: storybookHud,
  createBackdrop: () => createBackdrop(),
  createPlatforms: (level) => createPlatformsView(level),
  createDecor: () => createDecor(),
  createPlayer: (assets) => createPlayerArt(assets),
  createCollectible: (yarn, index) => createCollectibleView(yarn, index),
  createHudIcon: () => {
    const container = new Container();
    const icon = new Graphics()
      .circle(0, 0, 12)
      .fill(0xf2c96b)
      .stroke({ width: 2, color: 0x5a3348 });
    container.addChild(icon);
    return container;
  },
};
