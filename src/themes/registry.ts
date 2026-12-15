import type { ThemeDefinition, ThemeMetadata } from './types';

export interface ThemeRegistryEntry extends ThemeMetadata {
  readonly load: () => Promise<ThemeDefinition>;
}

export const DEFAULT_THEME_ID = 'halloween';

const THEMES: readonly ThemeRegistryEntry[] = [
  {
    id: 'halloween',
    name: 'Halloween',
    load: async () => (await import('./halloween')).halloweenTheme,
  },
];

const THEME_METADATA: readonly ThemeMetadata[] = THEMES.map(({ id, name }) => ({
  id,
  name,
}));

export function listThemes(): readonly ThemeMetadata[] {
  return THEME_METADATA;
}

export function findThemeEntry(
  id: string,
  entries: readonly ThemeRegistryEntry[] = THEMES
): ThemeRegistryEntry | undefined {
  return entries.find((entry) => entry.id === id);
}
