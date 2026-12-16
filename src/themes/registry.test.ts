import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_ID, findThemeEntry, listThemes } from './registry';

describe('theme registry', () => {
  it('exposes menu metadata without theme loaders', () => {
    const themes = listThemes();

    expect(DEFAULT_THEME_ID).toBe('storybook');
    expect(themes).toEqual([
      { id: 'storybook', name: 'Storybook' },
      { id: 'vestments', name: 'Vestments' },
    ]);
    expect('load' in themes[0]).toBe(false);
    expect('load' in themes[1]).toBe(false);
  });

  it('finds a registry entry by id', () => {
    expect(findThemeEntry('storybook')?.name).toBe('Storybook');
    expect(findThemeEntry('vestments')?.name).toBe('Vestments');
    expect(findThemeEntry('missing')).toBeUndefined();
  });
});
