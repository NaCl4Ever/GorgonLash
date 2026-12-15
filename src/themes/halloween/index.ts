import { WARDROBE_LAYER_KEYS } from '../../game/wardrobe';
import type { ThemeDefinition } from '../types';
import { createBackdrop } from './backdrop';
import { createCollectibleView } from './entities';
import { createHudIcon } from './hud';
import { createHumanArt } from './player';
import { createPlatformsView, createPumpkinDecor } from './scenery';
import { halloweenCopy, halloweenHud, halloweenPalette } from './tokens';

const wardrobeAssets = Object.fromEntries(
  WARDROBE_LAYER_KEYS.map((asset) => [
    asset,
    `/themes/halloween/wardrobe/${asset}.svg`,
  ])
);

export const halloweenTheme: ThemeDefinition = {
  assets: wardrobeAssets,
  copy: halloweenCopy,
  palette: halloweenPalette,
  hud: halloweenHud,
  createBackdrop: () => createBackdrop(),
  createPlatforms: (level) => createPlatformsView(level),
  createDecor: () => createPumpkinDecor(),
  createPlayer: (assets) => createHumanArt(assets),
  createCollectible: (yarn, index) => createCollectibleView(yarn, index),
  createHudIcon: () => createHudIcon(),
};
