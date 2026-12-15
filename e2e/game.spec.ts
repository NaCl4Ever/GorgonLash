import { expect, test, type Page } from '@playwright/test';
import type { GameSnapshot } from '../src/game/types';
import { STARTER_OUTFIT, getWardrobeItem } from '../src/game/wardrobe';

async function readSnapshot(page: Page): Promise<GameSnapshot> {
  return page.evaluate(() => {
    const hook = window.__gameDebug;
    if (!hook) {
      throw new Error('Game debug hook is not ready');
    }
    return hook.getSnapshot();
  });
}

async function openGame(page: Page): Promise<string[]> {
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
  await page.waitForFunction(() => Boolean(window.__gameDebug));
  return errors;
}

test('moves, jumps, collects yarn against the clock, and restarts with R', async ({
  page,
}) => {
  const errors = await openGame(page);

  const initial = await readSnapshot(page);
  expect(initial.status).toBe('playing');
  expect(initial.round).toBe(1);
  expect(initial.yarnTotal).toBe(5);
  expect(initial.collectedYarnIds).toEqual([]);
  expect(initial.timeLimit).toBeGreaterThan(0);
  expect(initial.timeRemaining).toBeGreaterThan(0);
  expect(initial.timeRemaining).toBeLessThanOrEqual(initial.timeLimit);
  expect(initial.roundResult).toBeNull();
  expect(initial.rewardOffer).toEqual([]);
  expect(initial.selectedRewardId).toBeNull();
  expect(initial.wardrobeOpen).toBe(false);
  expect(initial.player.x).toBe(64);
  expect(initial.player.facing).toBe(1);
  expect(initial.outfit).toEqual(STARTER_OUTFIT);
  expect(initial.outfitLayers).toEqual([
    'body-base',
    'trousers-wool',
    'sandals-straw',
    'tunic-linen',
    'hair-short',
  ]);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(350);
  await page.keyboard.up('KeyD');
  const moved = await readSnapshot(page);
  expect(moved.player.x).toBeGreaterThan(initial.player.x + 30);
  expect(moved.player.facing).toBe(1);
  expect(moved.player.grounded).toBe(true);
  expect(moved.timeRemaining).toBeLessThan(initial.timeRemaining);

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
  expect(collected.collectedYarnIds).toContain('yarn-1');
  expect(collected.status).toBe('playing');
  expect(collected.roundResult).toBeNull();
  expect(collected.timeRemaining).toBeGreaterThan(0);

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(100);
  const restarted = await readSnapshot(page);
  expect(restarted.status).toBe('playing');
  expect(restarted.round).toBe(1);
  expect(restarted.player.x).toBe(initial.player.x);
  expect(restarted.collectedYarnIds).toEqual([]);
  expect(restarted.roundResult).toBeNull();
  expect(restarted.roundOverTimer).toBe(0);
  expect(restarted.timeRemaining).toBeGreaterThan(restarted.timeLimit - 2);
  expect(restarted.respawnCount).toBe(0);

  expect(errors).toEqual([]);
});

test('selects a reward from the round-over screen and carries it into the next round', async ({
  page,
}) => {
  const errors = await openGame(page);

  await page.evaluate(() => window.__gameDebug?.endRound('all-yarn'));
  await page.waitForTimeout(120);

  const roundOver = await readSnapshot(page);
  expect(roundOver.status).toBe('round-over');
  expect(roundOver.roundResult).toBe('all-yarn');
  expect(roundOver.rewardOffer).toHaveLength(3);
  expect(roundOver.selectedRewardId).toBeNull();

  const offeredId = roundOver.rewardOffer[0];
  const offeredItem = getWardrobeItem(offeredId);
  expect(offeredItem).toBeDefined();

  await page.locator('#gameCanvas').click({ position: { x: 180, y: 312 } });
  await page.waitForTimeout(120);

  const dressed = await readSnapshot(page);
  expect(dressed.selectedRewardId).toBe(offeredId);
  expect(dressed.outfit[offeredItem!.slot]).toBe(offeredId);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);

  const nextRound = await readSnapshot(page);
  expect(nextRound.status).toBe('playing');
  expect(nextRound.round).toBe(2);
  expect(nextRound.outfit).toEqual(dressed.outfit);
  expect(nextRound.rewardOffer).toEqual([]);
  expect(nextRound.selectedRewardId).toBeNull();
  expect(nextRound.collectedYarnIds).toEqual([]);
  expect(nextRound.timeRemaining).toBeGreaterThan(nextRound.timeLimit - 2);

  expect(errors).toEqual([]);
});

test('starts a fresh run after a failed round', async ({ page }) => {
  const errors = await openGame(page);

  await page.evaluate(() => {
    window.__gameDebug?.equipItem('vestment-gold');
    window.__gameDebug?.endRound('time-up');
  });
  await page.waitForTimeout(120);

  const failed = await readSnapshot(page);
  expect(failed.status).toBe('round-over');
  expect(failed.roundResult).toBe('time-up');
  expect(failed.rewardOffer).toEqual([]);

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(120);

  const freshRun = await readSnapshot(page);
  expect(freshRun.status).toBe('playing');
  expect(freshRun.round).toBe(1);
  expect(freshRun.outfit).toEqual(STARTER_OUTFIT);
  expect(freshRun.timeRemaining).toBeGreaterThan(freshRun.timeLimit - 2);

  expect(errors).toEqual([]);
});

test('opens the wardrobe, pauses the timer, and removes an outer layer to reveal an undergarment', async ({
  page,
}) => {
  const errors = await openGame(page);

  await page.evaluate(() => window.__gameDebug?.equipItem('vestment-gold'));
  await page.waitForTimeout(80);
  const beforeMenu = await readSnapshot(page);
  expect(beforeMenu.outfit.upperBody).toBe('vestment-gold');
  expect(beforeMenu.outfitLayers).not.toContain('tunic-linen');

  await page.keyboard.press('Tab');
  await page.waitForTimeout(100);
  const opened = await readSnapshot(page);
  expect(opened.wardrobeOpen).toBe(true);

  await page.waitForTimeout(300);
  const paused = await readSnapshot(page);
  expect(paused.wardrobeOpen).toBe(true);
  expect(Math.abs(paused.timeRemaining - opened.timeRemaining)).toBeLessThan(
    0.05
  );

  await page.locator('#gameCanvas').click({ position: { x: 655, y: 214 } });
  await page.waitForTimeout(100);

  const removed = await readSnapshot(page);
  expect(removed.outfit.upperBody).toBeUndefined();
  expect(removed.outfitLayers).toContain('tunic-linen');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const closed = await readSnapshot(page);
  expect(closed.wardrobeOpen).toBe(false);

  expect(errors).toEqual([]);
});
