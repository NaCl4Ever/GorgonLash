import { expect, test, type Page } from '@playwright/test';
import { PERKS } from '../src/game/perks';
import type { GameSnapshot } from '../src/game/types';
import {
  STARTER_OUTFIT,
  getWardrobeItem,
  isWardrobeItemEligible,
} from '../src/game/wardrobe';

const WORLD_WIDTH = 800;
const WORLD_HEIGHT = 600;

async function clickWorld(
  page: Page,
  worldX: number,
  worldY: number
): Promise<void> {
  const box = await page.locator('#gameCanvas').boundingBox();
  if (!box) {
    throw new Error('Canvas has no bounding box');
  }
  await page.locator('#gameCanvas').click({
    position: {
      x: (worldX / WORLD_WIDTH) * box.width,
      y: (worldY / WORLD_HEIGHT) * box.height,
    },
  });
}

async function clearStageWithDebug(page: Page): Promise<void> {
  await page.evaluate(() => {
    const hook = window.__gameDebug;
    if (!hook) {
      throw new Error('Game debug hook is not ready');
    }
    hook.endRound('all-yarn');
    let snapshot = hook.getSnapshot();
    if (snapshot.roundPhase === 'perk') {
      hook.choosePerk(snapshot.perkOffer[0]);
      snapshot = hook.getSnapshot();
    }
    for (const itemId of snapshot.rewardOffer) {
      if (hook.chooseReward(itemId)) {
        break;
      }
    }
    hook.continueRound();
  });
}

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
  expect(initial.stage).toBe(1);
  expect(initial.stageTotal).toBe(9);
  expect(initial.level).toBe(1);
  expect(initial.perks).toEqual([]);
  expect(initial.mascPercent).toBe(50);
  expect(initial.femPercent).toBe(50);
  expect(initial.dollStyle).toBe('masculine');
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
  expect(restarted.stage).toBe(1);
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

  const eligibleIndex = roundOver.rewardOffer.findIndex((itemId) =>
    isWardrobeItemEligible(getWardrobeItem(itemId)!, {
      mascPercent: roundOver.mascPercent,
      femPercent: roundOver.femPercent,
    })
  );
  expect(eligibleIndex).toBeGreaterThanOrEqual(0);
  const offeredId = roundOver.rewardOffer[eligibleIndex];
  const offeredItem = getWardrobeItem(offeredId);
  expect(offeredItem).toBeDefined();

  const cardCenters = [180, 400, 620];
  await clickWorld(page, cardCenters[eligibleIndex], 312);
  await page.waitForTimeout(120);

  const dressed = await readSnapshot(page);
  expect(dressed.selectedRewardId).toBe(offeredId);
  expect(dressed.outfit[offeredItem!.slot]).toBe(offeredId);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);

  const nextRound = await readSnapshot(page);
  expect(nextRound.status).toBe('playing');
  expect(nextRound.stage).toBe(2);
  expect(nextRound.outfit).toEqual(dressed.outfit);
  expect(nextRound.rewardOffer).toEqual([]);
  expect(nextRound.selectedRewardId).toBeNull();
  expect(nextRound.collectedYarnIds).toEqual([]);
  expect(nextRound.timeRemaining).toBeGreaterThan(nextRound.timeLimit - 2);

  expect(errors).toEqual([]);
});

test('starts a fresh run after a failed round', async ({ page }) => {
  const errors = await openGame(page);

  const lockedEquip = await page.evaluate(
    () => window.__gameDebug?.equipItem('vestment-gold') ?? true
  );
  expect(lockedEquip).toBe(false);

  await page.evaluate(() => {
    const hook = window.__gameDebug;
    if (!hook) {
      throw new Error('Game debug hook is not ready');
    }
    hook.grantPerk('devoted-stitch');
    hook.equipItem('vestment-gold');
    hook.endRound('time-up');
  });
  await page.waitForTimeout(120);

  const failed = await readSnapshot(page);
  expect(failed.status).toBe('round-over');
  expect(failed.roundResult).toBe('time-up');
  expect(failed.rewardOffer).toEqual([]);
  expect(failed.outfit.upperBody).toBe('vestment-gold');
  expect(failed.femPercent).toBe(62);
  expect(failed.dollStyle).toBe('feminine');

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(120);

  const freshRun = await readSnapshot(page);
  expect(freshRun.status).toBe('playing');
  expect(freshRun.stage).toBe(1);
  expect(freshRun.level).toBe(1);
  expect(freshRun.perks).toEqual([]);
  expect(freshRun.mascPercent).toBe(50);
  expect(freshRun.femPercent).toBe(50);
  expect(freshRun.dollStyle).toBe('masculine');
  expect(freshRun.outfit).toEqual(STARTER_OUTFIT);
  expect(freshRun.timeRemaining).toBeGreaterThan(freshRun.timeLimit - 2);

  expect(errors).toEqual([]);
});

test('opens the wardrobe, pauses the timer, and removes an outer layer to reveal an undergarment', async ({
  page,
}) => {
  const errors = await openGame(page);

  await page.evaluate(() => {
    const hook = window.__gameDebug;
    if (!hook) {
      throw new Error('Game debug hook is not ready');
    }
    hook.grantPerk('devoted-stitch');
    hook.equipItem('vestment-gold');
  });
  await page.waitForTimeout(80);
  const beforeMenu = await readSnapshot(page);
  expect(beforeMenu.perks).toEqual(['devoted-stitch']);
  expect(beforeMenu.femPercent).toBe(62);
  expect(beforeMenu.dollStyle).toBe('feminine');
  expect(beforeMenu.outfit.upperBody).toBe('vestment-gold');
  expect(beforeMenu.outfitLayers[0]).toBe('body-base-fem');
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

  // Upper Body row remove button, mapped from world coordinates to CSS pixels.
  await clickWorld(page, 708, 277);
  await page.waitForTimeout(100);

  const removed = await readSnapshot(page);
  expect(removed.outfit.upperBody).toBeUndefined();
  expect(removed.outfitLayers).toContain('tunic-linen');
  expect(removed.outfitLayers[0]).toBe('body-base-fem');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const closed = await readSnapshot(page);
  expect(closed.wardrobeOpen).toBe(false);

  expect(errors).toEqual([]);
});

test('levels up after stage 3 with a perk choice and requirement-gated rewards', async ({
  page,
}) => {
  const errors = await openGame(page);

  await clearStageWithDebug(page);
  await clearStageWithDebug(page);
  const stageThree = await readSnapshot(page);
  expect(stageThree.stage).toBe(3);
  expect(stageThree.level).toBe(1);

  await page.evaluate(() => window.__gameDebug?.endRound('all-yarn'));
  await page.waitForTimeout(100);
  const levelUp = await readSnapshot(page);
  expect(levelUp.roundPhase).toBe('perk');
  expect(levelUp.perkOffer).toHaveLength(3);
  expect(new Set(levelUp.perkOffer).size).toBe(3);
  expect(levelUp.rewardOffer).toEqual([]);

  const femPerk = levelUp.perkOffer.find(
    (perkId) => PERKS[perkId].presentationShift > 0
  );
  if (!femPerk) {
    throw new Error('Expected a feminine-leaning perk in the offer');
  }
  const chosen = await page.evaluate(
    (perkId) => window.__gameDebug?.choosePerk(perkId) ?? false,
    femPerk
  );
  expect(chosen).toBe(true);
  await page.waitForTimeout(100);

  const rewarded = await readSnapshot(page);
  expect(rewarded.roundPhase).toBe('reward');
  expect(rewarded.level).toBe(2);
  expect(rewarded.perks).toEqual([femPerk]);
  expect(rewarded.femPercent).toBeGreaterThan(50);
  expect(rewarded.dollStyle).toBe('feminine');
  expect(rewarded.outfitLayers[0]).toBe('body-base-fem');
  expect(rewarded.rewardOffer).toHaveLength(3);
  expect(
    rewarded.rewardOffer.some((itemId) =>
      isWardrobeItemEligible(getWardrobeItem(itemId)!, {
        mascPercent: rewarded.mascPercent,
        femPercent: rewarded.femPercent,
      })
    )
  ).toBe(true);

  const eligibleId = rewarded.rewardOffer.find((itemId) =>
    isWardrobeItemEligible(getWardrobeItem(itemId)!, {
      mascPercent: rewarded.mascPercent,
      femPercent: rewarded.femPercent,
    })
  )!;
  const picked = await page.evaluate(
    (itemId) => window.__gameDebug?.chooseReward(itemId) ?? false,
    eligibleId
  );
  expect(picked).toBe(true);
  await page.evaluate(() => window.__gameDebug?.continueRound());
  await page.waitForTimeout(100);

  const stageFour = await readSnapshot(page);
  expect(stageFour.status).toBe('playing');
  expect(stageFour.stage).toBe(4);
  expect(stageFour.level).toBe(2);
  expect(stageFour.perks).toEqual([femPerk]);
  expect(stageFour.outfit[getWardrobeItem(eligibleId)!.slot]).toBe(eligibleId);

  await page.keyboard.press('Tab');
  await page.waitForTimeout(100);
  const wardrobeOpen = await readSnapshot(page);
  expect(wardrobeOpen.wardrobeOpen).toBe(true);
  await page.keyboard.press('Escape');

  await page.evaluate(() => window.__gameDebug?.endRound('time-up'));
  await page.waitForTimeout(100);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(100);
  const fresh = await readSnapshot(page);
  expect(fresh.stage).toBe(1);
  expect(fresh.level).toBe(1);
  expect(fresh.perks).toEqual([]);
  expect(fresh.mascPercent).toBe(50);
  expect(fresh.femPercent).toBe(50);
  expect(fresh.dollStyle).toBe('masculine');
  expect(fresh.outfit).toEqual(STARTER_OUTFIT);

  expect(errors).toEqual([]);
});

test('toggles debug mode and previews score, perk, and clothing changes live', async ({
  page,
}) => {
  const errors = await openGame(page);

  await page.keyboard.press('Backquote');
  await page.waitForTimeout(100);
  const opened = await readSnapshot(page);
  expect(opened.debugOpen).toBe(true);
  const pausedAt = opened.timeRemaining;
  await page.waitForTimeout(250);
  const paused = await readSnapshot(page);
  expect(paused.timeRemaining).toBe(pausedAt);

  // +10 presentation button in the debug panel.
  await clickWorld(page, 221, 524);
  await page.waitForTimeout(100);
  const shifted = await readSnapshot(page);
  expect(shifted.debugScoreShift).toBe(10);
  expect(shifted.femPercent).toBe(60);
  expect(shifted.dollStyle).toBe('feminine');
  expect(shifted.outfitLayers[0]).toBe('body-base-fem');

  // First perk button in the debug panel (adds a masculine-leaning path).
  await clickWorld(page, 384, 332);
  await page.waitForTimeout(100);
  const toggledPerk = await readSnapshot(page);
  expect(toggledPerk.perks).toEqual(['devoted-stitch']);
  expect(toggledPerk.femPercent).toBe(72);
  expect(toggledPerk.dollStyle).toBe('feminine');

  // Body tab, then the Umber base-body item (second column).
  await clickWorld(page, 321, 134);
  await page.waitForTimeout(80);
  await clickWorld(page, 639, 201);
  await page.waitForTimeout(100);
  const rebody = await readSnapshot(page);
  expect(rebody.outfit.base).toBe('body-umber');
  expect(rebody.outfitLayers[0]).toBe('body-umber-fem');

  // Force-equip a requirement-gated garment regardless of score.
  const equipped = await page.evaluate(
    () => window.__gameDebug?.debugEquipItem('vestment-gold') ?? false
  );
  expect(equipped).toBe(true);
  await page.waitForTimeout(80);
  const forced = await readSnapshot(page);
  expect(forced.outfit.upperBody).toBe('vestment-gold');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const closed = await readSnapshot(page);
  expect(closed.debugOpen).toBe(false);
  expect(closed.timeRemaining).toBeLessThan(closed.timeLimit);

  expect(errors).toEqual([]);
});

test('clears all nine stages, claims a legendary reward, and reaches the victory screen', async ({
  page,
}) => {
  const errors = await openGame(page);

  await page.evaluate(() => {
    const hook = window.__gameDebug;
    if (!hook) {
      throw new Error('Game debug hook is not ready');
    }
    for (let stage = 1; stage <= 9; stage += 1) {
      hook.endRound('all-yarn');
      let snapshot = hook.getSnapshot();
      if (snapshot.roundPhase === 'perk') {
        hook.choosePerk(snapshot.perkOffer[0]);
        snapshot = hook.getSnapshot();
      }
      for (const itemId of snapshot.rewardOffer) {
        if (hook.chooseReward(itemId)) {
          break;
        }
      }
      hook.continueRound();
    }
  });
  await page.waitForTimeout(120);

  const victory = await readSnapshot(page);
  expect(victory.status).toBe('round-over');
  expect(victory.roundPhase).toBe('victory');
  expect(victory.stage).toBe(9);
  expect(victory.stageKind).toBe('boss');
  expect(victory.level).toBe(4);
  expect(victory.perks).toHaveLength(3);
  expect(victory.rewardOffer).toEqual([]);
  expect(victory.selectedRewardId).toBeNull();

  await page.keyboard.press('KeyR');
  await page.waitForTimeout(120);
  const fresh = await readSnapshot(page);
  expect(fresh.status).toBe('playing');
  expect(fresh.stage).toBe(1);
  expect(fresh.level).toBe(1);
  expect(fresh.perks).toEqual([]);
  expect(fresh.outfit).toEqual(STARTER_OUTFIT);

  expect(errors).toEqual([]);
});
