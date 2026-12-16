import { expect, test } from '@playwright/test';

test('selects a theme with ?theme and exposes the active theme id', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });

  await page.goto('/?theme=vestments');
  await page.waitForFunction(() => Boolean(window.__gameDebug));

  const themeId = await page.evaluate(() => window.__gameDebug?.activeThemeId);
  expect(themeId).toBe('vestments');
  await expect(page.locator('#gameCanvas')).toBeVisible();
  await expect(page.locator('#bootMessage')).toBeHidden();
  expect(errors).toEqual([]);
});

test('shows an error for an unknown theme without requesting theme assets', async ({
  page,
}) => {
  const themeRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/themes/')) {
      themeRequests.push(request.url());
    }
  });

  await page.goto('/?theme=missing');

  await expect(page.getByRole('alert')).toContainText(
    'Unknown theme "missing". Available themes: storybook, vestments.'
  );
  await expect(page.locator('#gameCanvas')).toBeHidden();
  expect(await page.evaluate(() => Boolean(window.__gameDebug))).toBe(false);
  expect(themeRequests).toEqual([]);
});

test('shows a visible error when a theme asset fails to load', async ({
  page,
}) => {
  await page.route('**/themes/vestments/wardrobe/body-base.svg', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'text/plain',
      body: 'missing',
    })
  );

  await page.goto('/');

  await expect(page.getByRole('alert')).toContainText(
    'Could not load theme "storybook": asset "/themes/vestments/wardrobe/body-base.svg" failed to load'
  );
  await expect(page.locator('#gameCanvas')).toBeHidden();
  expect(await page.evaluate(() => Boolean(window.__gameDebug))).toBe(false);
});

test('does not start the game until preloading completes', async ({ page }) => {
  let releaseAsset!: () => void;
  const assetGate = new Promise<void>((resolve) => {
    releaseAsset = resolve;
  });
  await page.route(
    '**/themes/vestments/wardrobe/body-base.svg',
    async (route) => {
      await assetGate;
      await route.continue();
    }
  );

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('#bootMessage')).toBeVisible();
  await expect(page.locator('#gameCanvas')).toBeHidden();
  expect(await page.evaluate(() => Boolean(window.__gameDebug))).toBe(false);

  await page.keyboard.down('KeyD');
  releaseAsset();
  await page.waitForFunction(() => Boolean(window.__gameDebug));
  await page.waitForTimeout(200);
  await page.keyboard.up('KeyD');

  const snapshot = await page.evaluate(() => window.__gameDebug?.getSnapshot());
  expect(snapshot?.player.x).toBe(64);
  await expect(page.locator('#gameCanvas')).toBeVisible();
  await expect(page.locator('#bootMessage')).toBeHidden();
});
