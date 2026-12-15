import { WARDROBE_LAYER_KEYS } from '../../game/wardrobe';
import type { ThemeDefinition } from '../types';
import { createBackdrop } from './backdrop';
import { createCollectibleView } from './entities';
import { createHudIcon } from './hud';
import { createHumanArt } from './player';
import { createPlatformsView, createVestryDecor } from './scenery';
import { vestmentsCopy, vestmentsHud, vestmentsPalette } from './tokens';

const wardrobeAssets = Object.fromEntries(
  WARDROBE_LAYER_KEYS.map((asset) => [
    asset,
    `/themes/vestments/wardrobe/${asset}.svg`,
  ])
);

export const vestmentsTheme: ThemeDefinition = {
  assets: wardrobeAssets,
  copy: vestmentsCopy,
  palette: vestmentsPalette,
  hud: vestmentsHud,
  createBackdrop: () => createBackdrop(),
  createPlatforms: (level) => createPlatformsView(level),
  createDecor: () => createVestryDecor(),
  createPlayer: (assets) => createHumanArt(assets),
  createCollectible: (yarn, index) => createCollectibleView(yarn, index),
  createHudIcon: () => createHudIcon(),
};
