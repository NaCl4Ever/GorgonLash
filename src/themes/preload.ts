import type { Texture } from 'pixi.js';
import {
  findThemeEntry,
  listThemes,
  type ThemeRegistryEntry,
} from './registry';
import type { ThemeAssets, ThemeDefinition } from './types';

export interface ThemeAssetIO {
  load(src: string): Promise<Texture>;
  unload(src: string): Promise<void>;
}

export interface PreloadThemeOptions {
  assetIO?: ThemeAssetIO;
  themes?: readonly ThemeRegistryEntry[];
}

export interface PreloadedTheme {
  readonly id: string;
  readonly theme: ThemeDefinition;
  readonly assets: ThemeAssets;
  readonly unload: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function unloadSources(
  sources: readonly string[],
  assetIO: ThemeAssetIO
): Promise<void> {
  const results = await Promise.allSettled(
    sources.map(async (src) => assetIO.unload(src))
  );
  const failure = results.find(
    (result): result is PromiseRejectedResult => result.status === 'rejected'
  );
  if (failure) {
    throw failure.reason;
  }
}

async function cleanupAfterFailure(
  sources: readonly string[],
  assetIO: ThemeAssetIO
): Promise<void> {
  try {
    await unloadSources(sources, assetIO);
  } catch {
    // Preserve the original load failure.
  }
}

async function resolveAssetIO(
  id: string,
  options: PreloadThemeOptions
): Promise<ThemeAssetIO> {
  if (options.assetIO) {
    return options.assetIO;
  }
  try {
    const { pixiThemeAssetIO } = await import('./pixiAssets');
    return pixiThemeAssetIO;
  } catch (error) {
    throw new Error(`Could not load theme "${id}": ${getErrorMessage(error)}`, {
      cause: error,
    });
  }
}

export async function preloadTheme(
  id: string,
  options: PreloadThemeOptions = {}
): Promise<PreloadedTheme> {
  const entry = findThemeEntry(id, options.themes);
  if (!entry) {
    const available = (options.themes ?? listThemes())
      .map((theme) => theme.id)
      .join(', ');
    throw new Error(
      `Unknown theme "${id}". Available themes: ${available || 'none'}.`
    );
  }

  let theme: ThemeDefinition;
  try {
    theme = await entry.load();
  } catch (error) {
    throw new Error(`Could not load theme "${id}": ${getErrorMessage(error)}`, {
      cause: error,
    });
  }

  const assetIO = await resolveAssetIO(id, options);
  const sources = [...new Set(Object.values(theme.assets))];
  const settled = await Promise.allSettled(
    sources.map(async (src) => ({
      src,
      texture: await assetIO.load(src),
    }))
  );

  const loaded = new Map<string, Texture>();
  let failedSource: string | null = null;
  let failureReason: unknown;

  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    if (result.status === 'fulfilled') {
      loaded.set(result.value.src, result.value.texture);
    } else if (failedSource === null) {
      failedSource = sources[index];
      failureReason = result.reason;
    }
  }

  if (failedSource !== null) {
    await cleanupAfterFailure([...loaded.keys()], assetIO);
    throw new Error(
      `Could not load theme "${id}": asset "${failedSource}" failed to load: ${getErrorMessage(failureReason)}`,
      { cause: failureReason }
    );
  }

  const assets: Record<string, Texture> = {};
  for (const [name, src] of Object.entries(theme.assets)) {
    const texture = loaded.get(src);
    if (!texture) {
      await cleanupAfterFailure([...loaded.keys()], assetIO);
      throw new Error(
        `Could not load theme "${id}": asset "${src}" was not loaded.`
      );
    }
    assets[name] = texture;
  }

  let unloaded = false;

  return {
    id: entry.id,
    theme,
    assets,
    unload: async (): Promise<void> => {
      if (unloaded) {
        return;
      }
      unloaded = true;
      await unloadSources(sources, assetIO);
    },
  };
}
