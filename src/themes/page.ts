import type { ThemePagePalette } from './types';

export function applyPageTheme(
  page: ThemePagePalette,
  target: HTMLElement = document.documentElement
): void {
  target.style.setProperty('--page-background', page.background);
  target.style.setProperty('--canvas-shadow', page.canvasShadow);
}
