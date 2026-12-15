import type { Texture } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { preloadTheme, type ThemeAssetIO } from './preload';
import type { ThemeRegistryEntry } from './registry';
import type { ThemeDefinition } from './types';

function fakeTexture(src: string): Texture {
  return { src } as unknown as Texture;
}

function makeTheme(assets: Record<string, string>): ThemeDefinition {
  return { assets } as ThemeDefinition;
}

function makeEntry(
  theme: ThemeDefinition,
  load: () => Promise<ThemeDefinition> = () => Promise.resolve(theme)
): ThemeRegistryEntry {
  return { id: 'winter', name: 'Winter', load };
}

function makeUnload() {
  return vi.fn((_src: string) => Promise.resolve());
}

describe('preloadTheme', () => {
  it('loads and maps every declared asset, then unloads them once', async () => {
    const theme = makeTheme({
      ghost: '/ghost.svg',
      icon: '/icon.svg',
    });
    const textures = new Map<string, Texture>();
    const loadAsset = vi.fn((src: string) => {
      const texture = fakeTexture(src);
      textures.set(src, texture);
      return Promise.resolve(texture);
    });
    const unloadAsset = makeUnload();
    const assetIO: ThemeAssetIO = { load: loadAsset, unload: unloadAsset };
    const loadTheme = vi.fn(() => Promise.resolve(theme));
    const entry = makeEntry(theme, loadTheme);

    const preloaded = await preloadTheme('winter', {
      assetIO,
      themes: [entry],
    });

    expect(loadTheme).toHaveBeenCalledTimes(1);
    expect(loadAsset).toHaveBeenCalledTimes(2);
    expect(loadAsset).toHaveBeenCalledWith('/ghost.svg');
    expect(loadAsset).toHaveBeenCalledWith('/icon.svg');
    expect(preloaded.id).toBe('winter');
    expect(preloaded.theme).toBe(theme);
    expect(preloaded.assets.ghost).toBe(textures.get('/ghost.svg'));
    expect(preloaded.assets.icon).toBe(textures.get('/icon.svg'));
    expect(unloadAsset).not.toHaveBeenCalled();

    await preloaded.unload();

    expect(unloadAsset).toHaveBeenCalledTimes(2);
    expect(unloadAsset).toHaveBeenCalledWith('/ghost.svg');
    expect(unloadAsset).toHaveBeenCalledWith('/icon.svg');

    await preloaded.unload();
    expect(unloadAsset).toHaveBeenCalledTimes(2);
  });

  it('does not request assets until the theme module has loaded', async () => {
    const theme = makeTheme({ ghost: '/ghost.svg' });
    let resolveTheme: (value: ThemeDefinition) => void = () => {};
    const loadTheme = vi.fn(
      () =>
        new Promise<ThemeDefinition>((resolve) => {
          resolveTheme = resolve;
        })
    );
    const loadAsset = vi.fn((src: string) => Promise.resolve(fakeTexture(src)));
    const assetIO: ThemeAssetIO = {
      load: loadAsset,
      unload: makeUnload(),
    };

    const pending = preloadTheme('winter', {
      assetIO,
      themes: [makeEntry(theme, loadTheme)],
    });

    expect(loadTheme).toHaveBeenCalledTimes(1);
    expect(loadAsset).not.toHaveBeenCalled();

    await Promise.resolve();
    expect(loadAsset).not.toHaveBeenCalled();

    resolveTheme(theme);
    const preloaded = await pending;

    expect(loadAsset).toHaveBeenCalledTimes(1);
    expect(loadAsset).toHaveBeenCalledWith('/ghost.svg');
    expect(preloaded.assets.ghost).toBeDefined();
  });

  it('waits for delayed assets before resolving', async () => {
    const theme = makeTheme({
      ghost: '/ghost.svg',
      icon: '/icon.svg',
    });
    const slowTexture = fakeTexture('/icon.svg');
    let resolveSlow: (value: Texture) => void = () => {};
    const loadAsset = vi.fn((src: string) => {
      if (src === '/icon.svg') {
        return new Promise<Texture>((resolve) => {
          resolveSlow = resolve;
        });
      }
      return Promise.resolve(fakeTexture(src));
    });
    const assetIO: ThemeAssetIO = {
      load: loadAsset,
      unload: makeUnload(),
    };

    const pending = preloadTheme('winter', {
      assetIO,
      themes: [makeEntry(theme)],
    });
    let settled = false;
    void pending.then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      }
    );

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(loadAsset).toHaveBeenCalledTimes(2);
    expect(settled).toBe(false);

    resolveSlow(slowTexture);
    const preloaded = await pending;

    expect(settled).toBe(true);
    expect(preloaded.assets.icon).toBe(slowTexture);
  });

  it('rejects and unloads loaded assets when an asset fails', async () => {
    const theme = makeTheme({
      good: '/good.svg',
      bad: '/bad.svg',
    });
    const loadAsset = vi.fn((src: string) => {
      if (src === '/bad.svg') {
        return Promise.reject(new Error('404 Not Found'));
      }
      return Promise.resolve(fakeTexture(src));
    });
    const unloadAsset = makeUnload();
    const assetIO: ThemeAssetIO = { load: loadAsset, unload: unloadAsset };

    await expect(
      preloadTheme('winter', {
        assetIO,
        themes: [makeEntry(theme)],
      })
    ).rejects.toThrow(
      'Could not load theme "winter": asset "/bad.svg" failed to load: 404 Not Found'
    );

    expect(loadAsset).toHaveBeenCalledWith('/good.svg');
    expect(loadAsset).toHaveBeenCalledWith('/bad.svg');
    expect(unloadAsset).toHaveBeenCalledTimes(1);
    expect(unloadAsset).toHaveBeenCalledWith('/good.svg');
  });

  it('rejects without requesting assets when the theme module fails to load', async () => {
    const theme = makeTheme({ ghost: '/ghost.svg' });
    const loadAsset = vi.fn((src: string) => Promise.resolve(fakeTexture(src)));
    const assetIO: ThemeAssetIO = {
      load: loadAsset,
      unload: makeUnload(),
    };
    const loadTheme = vi.fn(() =>
      Promise.reject(new Error('theme chunk missing'))
    );

    await expect(
      preloadTheme('winter', {
        assetIO,
        themes: [makeEntry(theme, loadTheme)],
      })
    ).rejects.toThrow('Could not load theme "winter": theme chunk missing');

    expect(loadAsset).not.toHaveBeenCalled();
  });

  it('rejects unknown themes without requesting assets', async () => {
    const loadAsset = vi.fn((src: string) => Promise.resolve(fakeTexture(src)));
    const assetIO: ThemeAssetIO = {
      load: loadAsset,
      unload: makeUnload(),
    };

    await expect(
      preloadTheme('missing', {
        assetIO,
        themes: [makeEntry(makeTheme({ ghost: '/ghost.svg' }))],
      })
    ).rejects.toThrow('Unknown theme "missing". Available themes: winter.');

    expect(loadAsset).not.toHaveBeenCalled();
  });
});
