import type { ThemeDefinition, ThemeMetadata } from './types';

export interface ThemeRegistryEntry extends ThemeMetadata {
  readonly load: () => Promise<ThemeDefinition>;
}

export const DEFAULT_THEME_ID = 'storybook';

const THEMES: readonly ThemeRegistryEntry[] = [
  {
    id: 'storybook',
    name: 'Storybook',
    load: async () => (await import('./storybook')).storybookTheme,
  },
  {
    id: 'vestments',
    name: 'Vestments',
    load: async () => (await import('./vestments')).vestmentsTheme,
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
