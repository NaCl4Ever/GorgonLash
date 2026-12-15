import type { ThemeDefinition } from '../types';
import { createBackdrop } from './backdrop';
import {
  createCollectibleView,
  createGateView,
  createGhostArt,
} from './entities';
import { createHudIcon } from './hud';
import { createPlatformsView, createPumpkinDecor } from './scenery';
import { halloweenCopy, halloweenHud, halloweenPalette } from './tokens';

export const halloweenTheme: ThemeDefinition = {
  id: 'halloween',
  name: 'Halloween',
  assets: {
    ghost: '/themes/halloween/ghost.svg',
  },
  copy: halloweenCopy,
  palette: halloweenPalette,
  hud: halloweenHud,
  createBackdrop: () => createBackdrop(),
  createPlatforms: (level) => createPlatformsView(level),
  createDecor: () => createPumpkinDecor(),
  createPlayer: (assets) => createGhostArt(assets.ghost),
  createCollectible: (candy, index) => createCollectibleView(candy, index),
  createGate: (portal) => createGateView(portal),
  createHudIcon: () => createHudIcon(),
};
