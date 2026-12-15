import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_ID, findThemeEntry, listThemes } from './registry';

describe('theme registry', () => {
  it('exposes menu metadata without theme loaders', () => {
    const themes = listThemes();

    expect(DEFAULT_THEME_ID).toBe('halloween');
    expect(themes).toEqual([{ id: 'halloween', name: 'Halloween' }]);
    expect('load' in themes[0]).toBe(false);
  });

  it('finds a registry entry by id', () => {
    expect(findThemeEntry('halloween')?.name).toBe('Halloween');
    expect(findThemeEntry('missing')).toBeUndefined();
  });
});
