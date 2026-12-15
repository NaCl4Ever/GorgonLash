import { DEFAULT_THEME_ID } from './registry';

export function getRequestedThemeId(search: string): string {
  const requested = new URLSearchParams(search).get('theme')?.trim();
  return requested ? requested : DEFAULT_THEME_ID;
}
