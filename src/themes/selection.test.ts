import { describe, expect, it } from 'vitest';
import { getRequestedThemeId } from './selection';

describe('getRequestedThemeId', () => {
  it('uses the requested theme id when present', () => {
    expect(getRequestedThemeId('?theme=winter')).toBe('winter');
  });

  it('falls back to the default theme', () => {
    expect(getRequestedThemeId('')).toBe('storybook');
    expect(getRequestedThemeId('?theme=')).toBe('storybook');
    expect(getRequestedThemeId('?theme=%20%20')).toBe('storybook');
  });
});
