import { halloweenTheme } from './halloween';
import type { ThemeDefinition } from './types';

export const DEFAULT_THEME_ID = 'halloween';

const THEMES: readonly ThemeDefinition[] = [halloweenTheme];

export function listThemes(): readonly ThemeDefinition[] {
  return THEMES;
}

export function getTheme(id: string): ThemeDefinition {
  const theme = THEMES.find((candidate) => candidate.id === id);
  if (!theme) {
    throw new Error(`Unknown theme: "${id}"`);
  }
  return theme;
}
