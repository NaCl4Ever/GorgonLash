import { expect, test } from '@playwright/test';

test('boots the game canvas without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });

  await page.goto('/');

  const canvas = page.locator('#gameCanvas');
  await expect(canvas).toBeVisible();
  // Pixi sets the canvas width/height once app.init() resolves.
  await expect(canvas).toHaveAttribute('width', '800');
  await expect(canvas).toHaveAttribute('height', '600');

  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      })
  );

  expect(errors).toEqual([]);
});
