import { Assets, type Texture } from 'pixi.js';
import type { ThemeAssetIO } from './preload';

export const pixiThemeAssetIO: ThemeAssetIO = {
  async load(src: string): Promise<Texture> {
    return Assets.load<Texture>({
      src,
      data: { resolution: 2 },
    });
  },
  async unload(src: string): Promise<void> {
    await Assets.unload(src);
  },
};
