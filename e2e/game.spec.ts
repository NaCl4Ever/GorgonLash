import { expect, test, type Page } from '@playwright/test';
import type { GameSnapshot } from '../src/game/types';

async function readSnapshot(page: Page): Promise<GameSnapshot> {
  return page.evaluate(() => {
    const hook = window.__ghostGame;
    if (!hook) {
      throw new Error('Ghostlight debug hook is not ready');
    }
    return hook.getSnapshot();
  });
}

test('moves, jumps, collects candy with WASD, and restarts with R', async ({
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

  await page.goto('/');
  await page.waitForFunction(() => Boolean(window.__ghostGame));

  const initial = await readSnapshot(page);
  expect(initial.status).toBe('playing');
  expect(initial.candiesTotal).toBe(5);
  expect(initial.collectedCandyIds).toEqual([]);
  expect(initial.player.x).toBe(64);
  expect(initial.player.facing).toBe(1);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(350);
  await page.keyboard.up('KeyD');
  const moved = await readSnapshot(page);
  expect(moved.player.x).toBeGreaterThan(initial.player.x + 30);
  expect(moved.player.facing).toBe(1);
  expect(moved.player.grounded).toBe(true);

  await page.keyboard.down('KeyW');
  await page.waitForTimeout(140);
  const jumping = await readSnapshot(page);
  await page.keyboard.up('KeyW');
  expect(jumping.player.y).toBeLessThan(moved.player.y - 10);
  expect(jumping.player.grounded).toBe(false);

  await page.waitForTimeout(900);
  const landed = await readSnapshot(page);
  expect(landed.player.grounded).toBe(true);
  expect(landed.player.y).toBeGreaterThan(jumping.player.y);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(400);
  await page.keyboard.up('KeyD');
  const collected = await readSnapshot(page);
  expect(collected.collectedCandyIds).toContain('candy-1');
  expect(collected.portalOpen).toBe(false);
  expect(collected.status).toBe('playing');

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(100);
  const restarted = await readSnapshot(page);
  expect(restarted.status).toBe('playing');
  expect(restarted.player.x).toBe(initial.player.x);
  expect(restarted.collectedCandyIds).toEqual([]);
  expect(restarted.respawnCount).toBe(0);

  expect(errors).toEqual([]);
});
