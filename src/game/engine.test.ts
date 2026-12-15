import { describe, expect, it } from 'vitest';
import {
  COYOTE_TIME,
  FIXED_STEP,
  JUMP_CUT_SPEED,
  JUMP_SPEED,
  LAND_SQUASH_TIME,
  MOVE_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  RESPAWN_FLASH_TIME,
  WORLD_WIDTH,
} from './constants';
import {
  advanceRound,
  choosePerk,
  chooseReward,
  createInitialState,
  debugEquipItem,
  endRound,
  getPresentation,
  grantPerk,
  resetDebugScoreShift,
  resetGame,
  setDebugOpen,
  setDebugPerk,
  setDebugScoreShift,
  snapshotGame,
  stepGame,
  toggleWardrobe,
  unequipSlot,
} from './engine';
import { LEVEL } from './level';
import { getPresentationForPerks } from './perks';
import { STAGES, getStageLevel } from './stages';
import type { GameInput, GameState, Level } from './types';
import {
  STARTER_OUTFIT,
  equipWardrobeItem,
  getWardrobeItem,
  isWardrobeItemEligible,
} from './wardrobe';

const FLOOR_TOP = 500;
const FLOOR_Y = FLOOR_TOP - PLAYER_HEIGHT;

const idleInput: GameInput = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
  down: false,
  downPressed: false,
  restart: false,
  wardrobe: false,
  confirm: false,
  cancel: false,
  rewardChoice: null,
};

function input(overrides: Partial<GameInput> = {}): GameInput {
  return { ...idleInput, ...overrides };
}

function floorLevel(overrides: Partial<Level> = {}): Level {
  return {
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      {
        id: 'floor',
        x: 0,
        y: FLOOR_TOP,
        width: 800,
        height: 100,
        oneWay: false,
      },
    ],
    yarn: [],
    timeLimit: 45,
    ...overrides,
  };
}

function run(
  state: GameState,
  gameInput: GameInput,
  seconds: number,
  level: Level
): void {
  const steps = Math.round(seconds / FIXED_STEP);
  for (let index = 0; index < steps; index += 1) {
    stepGame(state, gameInput, level);
  }
}

function settle(state: GameState, level: Level): void {
  run(state, idleInput, 4 * FIXED_STEP, level);
}

describe('Core physics', () => {
  it('lands on the floor when spawned just above it', () => {
    const level = floorLevel();
    const state = createInitialState(level);

    settle(state, level);

    expect(state.player.grounded).toBe(true);
    expect(state.player.groundPlatformId).toBe('floor');
    expect(state.player.y).toBeCloseTo(FLOOR_Y);
    expect(state.player.vy).toBe(0);
    expect(state.status).toBe('playing');
  });

  it('moves with A/D, faces the direction of travel, and stops cleanly', () => {
    const level = floorLevel({ spawn: { x: 200, y: FLOOR_Y } });
    const state = createInitialState(level);
    settle(state, level);

    run(state, input({ right: true }), 0.4, level);
    expect(state.player.x).toBeGreaterThan(270);
    expect(state.player.vx).toBeCloseTo(MOVE_SPEED);
    expect(state.player.facing).toBe(1);

    run(state, input({ left: true }), 0.25, level);
    expect(state.player.vx).toBeLessThan(-200);
    expect(state.player.facing).toBe(-1);

    run(state, idleInput, 0.2, level);
    expect(state.player.vx).toBe(0);
    expect(state.player.grounded).toBe(true);
  });

  it('keeps the player inside the world edges', () => {
    const leftLevel = floorLevel({ spawn: { x: 2, y: FLOOR_Y } });
    const leftState = createInitialState(leftLevel);
    settle(leftState, leftLevel);
    run(leftState, input({ left: true }), 0.2, leftLevel);
    expect(leftState.player.x).toBe(0);
    expect(leftState.player.vx).toBe(0);

    const rightLevel = floorLevel({
      spawn: { x: WORLD_WIDTH - PLAYER_WIDTH - 2, y: FLOOR_Y },
    });
    const rightState = createInitialState(rightLevel);
    settle(rightState, rightLevel);
    run(rightState, input({ right: true }), 0.2, rightLevel);
    expect(rightState.player.x).toBe(WORLD_WIDTH - PLAYER_WIDTH);
    expect(rightState.player.vx).toBe(0);
  });

  it('jumps with W and falls back to the floor', () => {
    const level = floorLevel();
    const state = createInitialState(level);
    settle(state, level);
    const startY = state.player.y;

    stepGame(state, input({ jump: true, jumpPressed: true }), level);
    expect(state.player.vy).toBeLessThan(0);
    expect(state.player.grounded).toBe(false);

    let highestY = state.player.y;
    for (let index = 0; index < 20; index += 1) {
      stepGame(state, input({ jump: true }), level);
      highestY = Math.min(highestY, state.player.y);
    }

    const jumpHeight = startY - highestY;
    expect(jumpHeight).toBeGreaterThan(100);
    expect(jumpHeight).toBeLessThan(125);

    run(state, idleInput, 0.8, level);
    expect(state.player.grounded).toBe(true);
    expect(state.player.y).toBeCloseTo(startY);
    expect(state.player.groundPlatformId).toBe('floor');
  });

  it('cuts a jump short when W is released early', () => {
    function measureHeight(holdSteps: number): number {
      const level = floorLevel();
      const state = createInitialState(level);
      settle(state, level);
      const startY = state.player.y;
      let highestY = startY;

      for (let index = 0; index < 45; index += 1) {
        const holding = index < holdSteps;
        stepGame(
          state,
          input({
            jump: holding,
            jumpPressed: index === 0,
          }),
          level
        );
        highestY = Math.min(highestY, state.player.y);
      }
      return startY - highestY;
    }

    const tapHeight = measureHeight(1);
    const fullHeight = measureHeight(40);
    expect(tapHeight).toBeLessThan(fullHeight - 40);
    expect(tapHeight).toBeGreaterThan(0);
  });

  it('buffers a jump pressed just before landing', () => {
    const level = floorLevel({ spawn: { x: 200, y: FLOOR_Y } });
    const state = createInitialState(level);
    settle(state, level);

    state.player.y = FLOOR_Y - 24;
    state.player.vy = 210;
    state.player.grounded = false;
    state.player.groundPlatformId = null;
    state.player.coyoteTimer = 0;

    stepGame(state, input({ jump: true, jumpPressed: true }), level);
    expect(state.player.vy).toBeGreaterThan(0);
    expect(state.player.grounded).toBe(false);

    let highestY = state.player.y;
    for (let index = 0; index < 24; index += 1) {
      stepGame(state, input({ jump: true }), level);
      highestY = Math.min(highestY, state.player.y);
    }

    expect(highestY).toBeLessThan(FLOOR_Y - 25);
  });

  it('allows a coyote jump shortly after walking off a ledge', () => {
    const level = floorLevel({
      spawn: { x: 132, y: FLOOR_Y },
      platforms: [
        {
          id: 'ledge',
          x: 0,
          y: FLOOR_TOP,
          width: 180,
          height: 100,
          oneWay: false,
        },
      ],
    });
    const state = createInitialState(level);
    settle(state, level);

    for (let step = 0; step < 120 && state.player.grounded; step += 1) {
      stepGame(state, input({ right: true }), level);
    }
    expect(state.player.grounded).toBe(false);

    stepGame(state, input({ jump: true, jumpPressed: true }), level);
    expect(state.player.vy).toBeLessThan(0);
    expect(state.player.vy).toBeGreaterThan(-JUMP_SPEED);
  });

  it('refuses a jump once coyote time has expired', () => {
    const level = floorLevel({
      spawn: { x: 132, y: FLOOR_Y },
      platforms: [
        {
          id: 'ledge',
          x: 0,
          y: FLOOR_TOP,
          width: 180,
          height: 100,
          oneWay: false,
        },
      ],
    });
    const state = createInitialState(level);
    settle(state, level);

    for (let step = 0; step < 120 && state.player.grounded; step += 1) {
      stepGame(state, input({ right: true }), level);
    }
    run(state, input({ right: true }), COYOTE_TIME + 0.05, level);
    expect(state.player.grounded).toBe(false);

    stepGame(
      state,
      input({ right: true, jump: true, jumpPressed: true }),
      level
    );
    expect(state.player.vy).toBeGreaterThan(0);
  });

  it('lands on a one-way platform from above but passes through going up', () => {
    const level = floorLevel({
      spawn: { x: 150, y: FLOOR_Y },
      platforms: [
        {
          id: 'floor',
          x: 0,
          y: FLOOR_TOP,
          width: 800,
          height: 100,
          oneWay: false,
        },
        { id: 'bridge', x: 100, y: 420, width: 180, height: 14, oneWay: true },
      ],
    });
    const state = createInitialState(level);
    settle(state, level);

    stepGame(state, input({ jump: true, jumpPressed: true }), level);
    for (let step = 0; step < 60 && !state.player.grounded; step += 1) {
      stepGame(state, input({ jump: true }), level);
    }

    expect(state.player.grounded).toBe(true);
    expect(state.player.groundPlatformId).toBe('bridge');
    expect(state.player.y).toBeCloseTo(420 - PLAYER_HEIGHT);
    expect(state.player.vy).toBe(0);
  });

  it('drops through one-way platforms with S but not through solid ground', () => {
    const solidLevel = floorLevel();
    const solidState = createInitialState(solidLevel);
    settle(solidState, solidLevel);
    const solidY = solidState.player.y;

    stepGame(solidState, input({ down: true, downPressed: true }), solidLevel);
    expect(solidState.player.grounded).toBe(true);
    expect(solidState.player.dropThroughTimer).toBe(0);
    expect(solidState.player.y).toBeCloseTo(solidY);

    const bridgeLevel = floorLevel({
      spawn: { x: 160, y: 440 - PLAYER_HEIGHT },
      platforms: [
        { id: 'bridge', x: 100, y: 440, width: 200, height: 14, oneWay: true },
      ],
    });
    const bridgeState = createInitialState(bridgeLevel);
    settle(bridgeState, bridgeLevel);
    expect(bridgeState.player.grounded).toBe(true);
    expect(bridgeState.player.groundPlatformId).toBe('bridge');

    stepGame(
      bridgeState,
      input({ down: true, downPressed: true }),
      bridgeLevel
    );
    expect(bridgeState.player.grounded).toBe(false);
    expect(bridgeState.player.dropThroughTimer).toBeGreaterThan(0);
    expect(bridgeState.player.y).toBeGreaterThan(440 - PLAYER_HEIGHT);

    run(bridgeState, input({ down: true }), 0.2, bridgeLevel);
    expect(bridgeState.player.grounded).toBe(false);
    expect(bridgeState.player.y).toBeGreaterThan(470);
    expect(bridgeState.player.dropThroughTimer).toBeCloseTo(0);
  });

  it('falls faster with S held', () => {
    const level = floorLevel();

    function fallDistance(down: boolean): number {
      const state = createInitialState(level);
      settle(state, level);
      state.player.x = 20;
      state.player.y = 100;
      state.player.vy = 0;
      state.player.grounded = false;
      state.player.groundPlatformId = null;
      const startY = state.player.y;

      run(state, input({ down }), 0.25, level);
      return state.player.y - startY;
    }

    const normalFall = fallDistance(false);
    const fastFall = fallDistance(true);
    expect(fastFall).toBeGreaterThan(normalFall + 30);
  });

  it('stops horizontal movement against solid walls and jumping against ceilings', () => {
    const wallLevel = floorLevel({
      spawn: { x: 150, y: FLOOR_Y },
      platforms: [
        {
          id: 'floor',
          x: 0,
          y: FLOOR_TOP,
          width: 800,
          height: 100,
          oneWay: false,
        },
        { id: 'wall', x: 220, y: 300, width: 40, height: 200, oneWay: false },
      ],
    });
    const wallState = createInitialState(wallLevel);
    settle(wallState, wallLevel);
    run(wallState, input({ right: true }), 0.6, wallLevel);
    expect(wallState.player.x).toBeCloseTo(220 - PLAYER_WIDTH);
    expect(wallState.player.vx).toBe(0);
    expect(wallState.player.grounded).toBe(true);

    const ceilingLevel = floorLevel({
      spawn: { x: 150, y: FLOOR_Y },
      platforms: [
        {
          id: 'floor',
          x: 0,
          y: FLOOR_TOP,
          width: 800,
          height: 100,
          oneWay: false,
        },
        { id: 'ceiling', x: 0, y: 340, width: 800, height: 40, oneWay: false },
      ],
    });
    const ceilingState = createInitialState(ceilingLevel);
    settle(ceilingState, ceilingLevel);

    stepGame(
      ceilingState,
      input({ jump: true, jumpPressed: true }),
      ceilingLevel
    );
    let highestY = ceilingState.player.y;
    for (let index = 0; index < 30; index += 1) {
      stepGame(ceilingState, input({ jump: true }), ceilingLevel);
      highestY = Math.min(highestY, ceilingState.player.y);
    }
    expect(highestY).toBeGreaterThanOrEqual(380 - 0.01);
    expect(highestY).toBeLessThan(380.5);
  });

  it('triggers landing squash after a real fall', () => {
    const level = floorLevel();
    const state = createInitialState(level);
    settle(state, level);

    state.player.y = FLOOR_Y - 80;
    state.player.vy = 0;
    state.player.grounded = false;
    state.player.groundPlatformId = null;

    for (let step = 0; step < 60 && !state.player.grounded; step += 1) {
      stepGame(state, idleInput, level);
    }

    expect(state.player.grounded).toBe(true);
    expect(state.player.landSquashTimer).toBeGreaterThan(0);
    expect(state.player.landSquashTimer).toBeLessThanOrEqual(LAND_SQUASH_TIME);
  });
});

describe('Timed yarn rounds', () => {
  const yarnLevel = (overrides: Partial<Level> = {}): Level =>
    floorLevel({
      spawn: { x: 20, y: FLOOR_Y },
      yarn: [{ id: 'y1', x: 250, y: 470 }],
      timeLimit: 10,
      ...overrides,
    });

  it('counts down while playing', () => {
    const level = floorLevel();
    const state = createInitialState(level);
    const initialTime = state.timeRemaining;
    expect(initialTime).toBe(level.timeLimit);

    run(state, idleInput, 0.5, level);

    expect(state.timeRemaining).toBeCloseTo(initialTime - 0.5, 4);
    expect(state.status).toBe('playing');
  });

  it('ends the round immediately when the last yarn is collected', () => {
    const level = yarnLevel();
    const state = createInitialState(level);
    settle(state, level);

    run(state, input({ right: true }), 0.5, level);
    expect(state.collectedYarnIds).toEqual([]);
    expect(state.status).toBe('playing');

    run(state, input({ right: true }), 0.7, level);
    const snapshot = snapshotGame(state, level);
    expect(snapshot.status).toBe('round-over');
    expect(snapshot.roundResult).toBe('all-yarn');
    expect(snapshot.collectedYarnIds).toEqual(['y1']);
    expect(snapshot.yarnTotal).toBe(1);
    expect(snapshot.timeRemaining).toBeGreaterThan(8);
    expect(snapshot.roundOverTimer).toBeGreaterThan(0);

    snapshot.collectedYarnIds.push('not-real');
    expect(state.collectedYarnIds).toEqual(['y1']);

    const frozenX = state.player.x;
    const frozenTime = state.timeRemaining;
    const roundOverTimerBefore = state.roundOverTimer;
    stepGame(state, idleInput, level);
    expect(state.player.x).toBe(frozenX);
    expect(state.timeRemaining).toBe(frozenTime);
    expect(state.roundOverTimer).toBeCloseTo(roundOverTimerBefore + FIXED_STEP);
  });

  it('ends the round when the timer expires with partial yarn and stops the clock', () => {
    const level = yarnLevel({
      yarn: [
        { id: 'near', x: 250, y: 470 },
        { id: 'far', x: 760, y: 470 },
      ],
      timeLimit: 1.5,
    });
    const state = createInitialState(level);
    settle(state, level);

    run(state, input({ right: true }), 1, level);
    expect(state.status).toBe('playing');
    expect(state.collectedYarnIds).toEqual(['near']);

    run(state, idleInput, 0.5, level);
    const snapshot = snapshotGame(state, level);
    expect(snapshot.status).toBe('round-over');
    expect(snapshot.roundResult).toBe('time-up');
    expect(snapshot.collectedYarnIds).toEqual(['near']);
    expect(snapshot.yarnTotal).toBe(2);
    expect(snapshot.timeRemaining).toBe(0);

    const frozenX = state.player.x;
    const roundOverTimerBefore = state.roundOverTimer;
    stepGame(state, input({ right: true }), level);
    expect(state.player.x).toBe(frozenX);
    expect(state.timeRemaining).toBe(0);
    expect(state.roundOverTimer).toBeCloseTo(roundOverTimerBefore + FIXED_STEP);
  });

  it('respawns after falling off the map, keeps yarn, and lets the clock run', () => {
    const level = floorLevel({
      spawn: { x: 60, y: FLOOR_Y },
      platforms: [
        {
          id: 'ledge',
          x: 0,
          y: FLOOR_TOP,
          width: 150,
          height: 100,
          oneWay: false,
        },
      ],
      yarn: [
        { id: 'y1', x: 120, y: 470 },
        { id: 'y2', x: 760, y: 470 },
      ],
    });
    const state = createInitialState(level);
    settle(state, level);
    const timeBeforeFall = state.timeRemaining;

    let steps = 0;
    while (state.respawnCount === 0 && steps < 240) {
      stepGame(state, input({ right: true }), level);
      steps += 1;
    }

    expect(steps).toBeLessThan(240);
    expect(state.respawnCount).toBe(1);
    expect(state.player.x).toBe(level.spawn.x);
    expect(state.player.y).toBe(level.spawn.y);
    expect(state.player.vx).toBe(0);
    expect(state.player.vy).toBe(0);
    expect(state.collectedYarnIds).toEqual(['y1']);
    expect(state.respawnFlashTimer).toBeCloseTo(RESPAWN_FLASH_TIME);
    expect(state.status).toBe('playing');
    expect(state.timeRemaining).toBeLessThan(timeBeforeFall);
    expect(state.timeRemaining).toBeGreaterThan(0);
  });

  it('restarts the current round when R is pressed during play, keeping the outfit', () => {
    const state = createInitialState(LEVEL);
    run(state, input({ right: true }), 0.4, LEVEL);
    state.collectedYarnIds = ['yarn-1', 'yarn-2'];
    state.respawnCount = 2;
    state.outfit = equipWardrobeItem(state.outfit, 'vestment-gold');
    state.outfit = equipWardrobeItem(state.outfit, 'cape-rose');

    stepGame(state, input({ restart: true }), LEVEL);

    const snapshot = snapshotGame(state, LEVEL);
    expect(snapshot.status).toBe('playing');
    expect(snapshot.stage).toBe(1);
    expect(snapshot.outfit).toMatchObject({
      upperBody: 'vestment-gold',
      accessory: 'cape-rose',
    });
    expect(snapshot.collectedYarnIds).toEqual([]);
    expect(snapshot.timeRemaining).toBe(LEVEL.timeLimit);
    expect(snapshot.roundResult).toBeNull();
    expect(snapshot.roundOverTimer).toBe(0);
    expect(snapshot.respawnCount).toBe(0);
    expect(snapshot.time).toBe(0);
  });

  it('only offers rewards on a successful all-yarn round', () => {
    const level = yarnLevel();
    const state = createInitialState(level);
    settle(state, level);

    run(state, input({ right: true }), 1.2, level);

    const success = snapshotGame(state, level);
    expect(success.status).toBe('round-over');
    expect(success.roundResult).toBe('all-yarn');
    expect(success.rewardOffer).toHaveLength(3);
    expect(success.selectedRewardId).toBeNull();

    const failed = createInitialState(level);
    settle(failed, level);
    failed.timeRemaining = FIXED_STEP;
    stepGame(failed, idleInput, level);

    const failure = snapshotGame(failed, level);
    expect(failure.status).toBe('round-over');
    expect(failure.roundResult).toBe('time-up');
    expect(failure.rewardOffer).toEqual([]);
    expect(failure.selectedRewardId).toBeNull();
  });

  it('applies one reward to its slot and starts the next round with the outfit intact', () => {
    const level = yarnLevel();
    const state = createInitialState(level);
    settle(state, level);
    run(state, input({ right: true }), 1.2, level);

    const offered = state.rewardOffer.find((itemId) =>
      isWardrobeItemEligible(getWardrobeItem(itemId)!, getPresentation(state))
    )!;
    const item = getWardrobeItem(offered);
    expect(item).toBeDefined();
    expect(chooseReward(state, offered)).toBe(true);
    expect(chooseReward(state, state.rewardOffer[1])).toBe(false);

    const dressed = snapshotGame(state, level);
    expect(dressed.selectedRewardId).toBe(offered);
    expect(dressed.outfit[item!.slot]).toBe(offered);

    stepGame(state, input({ confirm: true }), level);

    const nextRound = snapshotGame(state, level);
    expect(nextRound.status).toBe('playing');
    expect(nextRound.stage).toBe(2);
    expect(nextRound.outfit[item!.slot]).toBe(offered);
    expect(nextRound.rewardOffer).toEqual([]);
    expect(nextRound.selectedRewardId).toBeNull();
    expect(nextRound.collectedYarnIds).toEqual([]);
    expect(nextRound.timeRemaining).toBe(getStageLevel(2).timeLimit);
  });

  it('replaces an item already occupying a reward slot', () => {
    const state = createInitialState(LEVEL);
    state.status = 'round-over';
    state.roundResult = 'all-yarn';
    state.roundPhase = 'reward';
    state.rewardOffer = ['trousers-slate'];

    expect(chooseReward(state, 'trousers-slate')).toBe(true);
    expect(state.outfit.lowerBody).toBe('trousers-slate');
    expect(state.outfit.underUpper).toBe('tunic-linen');
  });

  it('starts a fresh run after a failed round', () => {
    const state = createInitialState(LEVEL);
    state.outfit = equipWardrobeItem(state.outfit, 'vestment-gold');
    endRound(state, 'time-up');

    expect(state.roundResult).toBe('time-up');
    expect(state.rewardOffer).toEqual([]);

    stepGame(state, input({ restart: true }), LEVEL);

    const snapshot = snapshotGame(state, LEVEL);
    expect(snapshot.status).toBe('playing');
    expect(snapshot.stage).toBe(1);
    expect(snapshot.level).toBe(1);
    expect(snapshot.perks).toEqual([]);
    expect(snapshot.mascPercent).toBe(50);
    expect(snapshot.femPercent).toBe(50);
    expect(snapshot.dollStyle).toBe('masculine');
    expect(snapshot.outfit).toEqual(STARTER_OUTFIT);
    expect(snapshot.timeRemaining).toBe(LEVEL.timeLimit);
  });

  it('pauses the round timer and movement while the wardrobe is open', () => {
    const state = createInitialState(LEVEL);
    settle(state, LEVEL);
    const timeBefore = state.timeRemaining;
    const xBefore = state.player.x;

    toggleWardrobe(state);
    expect(state.wardrobeOpen).toBe(true);
    run(state, input({ right: true }), 0.5, LEVEL);

    expect(state.timeRemaining).toBeCloseTo(timeBefore);
    expect(state.player.x).toBeCloseTo(xBefore);

    toggleWardrobe(state);
    run(state, input({ right: true }), 0.2, LEVEL);
    expect(state.wardrobeOpen).toBe(false);
    expect(state.timeRemaining).toBeLessThan(timeBefore);
    expect(state.player.x).toBeGreaterThan(xBefore);
  });

  it('unequips outer layers so covered undergarments can show', () => {
    const state = createInitialState(LEVEL);
    state.outfit = equipWardrobeItem(state.outfit, 'vestment-gold');
    expect(snapshotGame(state, LEVEL).outfitLayers).not.toContain(
      'tunic-linen'
    );

    unequipSlot(state, 'upperBody');
    expect(snapshotGame(state, LEVEL).outfitLayers).toContain('tunic-linen');
  });

  it('resetGame restores a fresh run without replacing the object reference', () => {
    const state = createInitialState(LEVEL);
    run(state, input({ right: true }), 0.3, LEVEL);
    state.collectedYarnIds.push('yarn-1');
    state.outfit = equipWardrobeItem(state.outfit, 'boots-pilgrim');

    resetGame(state, LEVEL);

    expect(state.collectedYarnIds).toEqual([]);
    expect(state.outfit).toEqual(STARTER_OUTFIT);
    expect(state.stage).toBe(1);
    expect(state.perks).toEqual([]);
    expect(state.player.x).toBe(LEVEL.spawn.x);
    expect(state.time).toBe(0);
    expect(state.timeRemaining).toBe(LEVEL.timeLimit);
  });
});

describe('Phase 1 progression, perks, and presentation', () => {
  it('advances a normal stage clear through reward selection to the next stage', () => {
    const state = createInitialState(LEVEL);
    endRound(state, 'all-yarn', () => 0.2);

    expect(state.stage).toBe(1);
    expect(state.roundPhase).toBe('reward');
    expect(state.rewardOffer).toHaveLength(3);

    const offered = state.rewardOffer.find((itemId) =>
      isWardrobeItemEligible(getWardrobeItem(itemId)!, getPresentation(state))
    )!;
    const item = getWardrobeItem(offered)!;
    expect(chooseReward(state, offered)).toBe(true);
    expect(advanceRound(state)).toBe(true);

    const snapshot = snapshotGame(state, getStageLevel(2));
    expect(snapshot.status).toBe('playing');
    expect(snapshot.stage).toBe(2);
    expect(snapshot.level).toBe(1);
    expect(snapshot.perks).toEqual([]);
    expect(snapshot.outfit[item.slot]).toBe(offered);
    expect(snapshot.mascPercent).toBe(50);
    expect(snapshot.femPercent).toBe(50);
    expect(snapshot.dollStyle).toBe('masculine');
    expect(snapshot.collectedYarnIds).toEqual([]);
    expect(snapshot.timeRemaining).toBe(getStageLevel(2).timeLimit);
  });

  it('offers a perk after stage 3, levels up on selection, and evaluates rewards with the new score', () => {
    const state = createInitialState(LEVEL);
    state.stage = 3;
    endRound(state, 'all-yarn', () => 0.2);

    expect(state.roundPhase).toBe('perk');
    expect(state.rewardOffer).toEqual([]);
    expect(state.perkOffer).toHaveLength(3);
    const femPerk = state.perkOffer.find(
      (perkId) => (getPresentationForPerks([perkId]).femPercent ?? 50) > 50
    );
    expect(femPerk).toBeDefined();
    expect(choosePerk(state, femPerk!)).toBe(true);

    expect(state.level).toBe(2);
    expect(state.perks).toContain(femPerk);
    expect(state.roundPhase).toBe('reward');
    expect(state.rewardOffer).toHaveLength(3);
    expect(state.selectedPerkId).toBe(femPerk);

    const snapshot = snapshotGame(state, getStageLevel(3));
    expect(snapshot.femPercent).toBeGreaterThan(50);
    expect(snapshot.mascPercent).toBeLessThan(50);
    expect(snapshot.dollStyle).toBe('feminine');
    expect(snapshot.outfitLayers[0]).toBe('body-base-fem');
  });

  it('levels up again after stages 6 and 9 and finishes with legendary reward and victory', () => {
    const state = createInitialState(LEVEL);
    state.stage = 9;
    state.level = 3;
    state.perks = ['devoted-stitch', 'iron-thread'];
    endRound(state, 'all-yarn', () => 0.2);

    expect(state.roundPhase).toBe('perk');
    expect(state.perkOffer).toHaveLength(3);
    expect(choosePerk(state, state.perkOffer[0], () => 0.2)).toBe(true);
    expect(state.level).toBe(4);
    expect(state.stage).toBe(9);
    expect(state.roundPhase).toBe('reward');

    const legendaryOffer = state.rewardOffer;
    expect(legendaryOffer.length).toBeGreaterThan(0);
    for (const itemId of legendaryOffer) {
      expect(getWardrobeItem(itemId)?.legendary).toBe(true);
    }

    expect(chooseReward(state, legendaryOffer[0])).toBe(true);
    expect(state.outfit[getWardrobeItem(legendaryOffer[0])!.slot]).toBe(
      legendaryOffer[0]
    );
    expect(advanceRound(state)).toBe(true);
    expect(state.roundPhase).toBe('victory');
    expect(state.rewardOffer).toEqual([]);

    stepGame(state, input({ confirm: true }), getStageLevel(9));
    const fresh = snapshotGame(state, getStageLevel(1));
    expect(fresh.status).toBe('playing');
    expect(fresh.stage).toBe(1);
    expect(fresh.level).toBe(1);
    expect(fresh.perks).toEqual([]);
    expect(fresh.outfit).toEqual(STARTER_OUTFIT);
    expect(fresh.mascPercent).toBe(50);
    expect(fresh.femPercent).toBe(50);
    expect(fresh.dollStyle).toBe('masculine');
  });

  it('gates reward selection by clothing requirements while keeping equipped items', () => {
    const state = createInitialState(LEVEL);
    state.status = 'round-over';
    state.roundResult = 'all-yarn';
    state.roundPhase = 'reward';
    state.rewardOffer = ['vestment-gold', 'chemise-linen'];

    expect(chooseReward(state, 'vestment-gold')).toBe(false);
    expect(state.outfit.upperBody).toBeUndefined();
    expect(chooseReward(state, 'chemise-linen')).toBe(true);
    expect(state.outfit.underUpper).toBe('chemise-linen');

    expect(grantPerk(state, 'devoted-stitch')).toBe(true);
    expect(getPresentationForPerks(state.perks).femPercent).toBe(62);
    expect(state.dollStyle).toBe('feminine');

    const rewarded = createInitialState(LEVEL);
    rewarded.status = 'round-over';
    rewarded.roundResult = 'all-yarn';
    rewarded.roundPhase = 'reward';
    rewarded.perks = ['devoted-stitch'];
    rewarded.rewardOffer = ['vestment-gold'];
    expect(chooseReward(rewarded, 'vestment-gold')).toBe(true);
    expect(rewarded.outfit.upperBody).toBe('vestment-gold');

    rewarded.perks = ['devoted-stitch', 'iron-thread', 'stone-weave'];
    expect(getPresentationForPerks(rewarded.perks).mascPercent).toBe(56);
    expect(rewarded.outfit.upperBody).toBe('vestment-gold');
  });

  it('keeps the current doll inside the deadband when perks balance out', () => {
    const state = createInitialState(LEVEL);
    expect(grantPerk(state, 'devoted-stitch')).toBe(true);
    expect(state.dollStyle).toBe('feminine');

    expect(grantPerk(state, 'grit-knot')).toBe(true);
    const balanced = getPresentationForPerks(state.perks);
    expect(balanced.mascPercent).toBe(50);
    expect(balanced.femPercent).toBe(50);
    expect(state.dollStyle).toBe('feminine');

    expect(grantPerk(state, 'stone-weave')).toBe(true);
    expect(state.dollStyle).toBe('masculine');
  });

  it('lets debug mode shift the score, toggle perks, and force-equip locked garments', () => {
    const state = createInitialState(LEVEL);

    setDebugScoreShift(state, 10);
    expect(getPresentation(state)).toEqual({
      mascPercent: 40,
      femPercent: 60,
    });
    expect(state.dollStyle).toBe('feminine');

    expect(debugEquipItem(state, 'vestment-gold')).toBe(true);
    expect(state.outfit.upperBody).toBe('vestment-gold');

    expect(setDebugPerk(state, 'grit-knot', true)).toBe(true);
    expect(state.perks).toEqual(['grit-knot']);
    expect(getPresentation(state)).toEqual({
      mascPercent: 52,
      femPercent: 48,
    });
    expect(state.dollStyle).toBe('masculine');

    resetDebugScoreShift(state);
    expect(state.debugScoreShift).toBe(0);
    expect(getPresentation(state).mascPercent).toBe(62);

    expect(setDebugPerk(state, 'grit-knot', false)).toBe(true);
    expect(state.perks).toEqual([]);
    expect(state.dollStyle).toBe('masculine');
    setDebugScoreShift(state, 10);
    expect(state.dollStyle).toBe('feminine');
    setDebugScoreShift(state, 0);
    expect(state.dollStyle).toBe('feminine');
    expect(setDebugPerk(state, 'unknown-perk', true)).toBe(false);
    expect(debugEquipItem(state, 'unknown-item')).toBe(false);
  });

  it('pauses the timer while debug mode is open and closes with cancel', () => {
    const state = createInitialState(LEVEL);
    toggleWardrobe(state);
    expect(state.wardrobeOpen).toBe(true);

    setDebugOpen(state, true);
    expect(state.debugOpen).toBe(true);
    expect(state.wardrobeOpen).toBe(false);

    const before = state.timeRemaining;
    stepGame(state, input({}), LEVEL, 1);
    expect(state.timeRemaining).toBe(before);

    stepGame(state, input({ cancel: true }), LEVEL, 1);
    expect(state.debugOpen).toBe(false);
  });

  it('resets stage, level, perks, outfit, and score after a time-up on a later stage', () => {
    const state = createInitialState(LEVEL);
    state.stage = 5;
    state.level = 2;
    state.perks = ['devoted-stitch'];
    state.dollStyle = 'feminine';
    state.outfit = equipWardrobeItem(state.outfit, 'vestment-gold');

    endRound(state, 'time-up');
    expect(state.roundPhase).toBe('failure');
    expect(state.rewardOffer).toEqual([]);

    stepGame(state, input({ restart: true }), getStageLevel(5));
    const fresh = snapshotGame(state, getStageLevel(1));
    expect(fresh.status).toBe('playing');
    expect(fresh.stage).toBe(1);
    expect(fresh.level).toBe(1);
    expect(fresh.perks).toEqual([]);
    expect(fresh.outfit).toEqual(STARTER_OUTFIT);
    expect(fresh.mascPercent).toBe(50);
    expect(fresh.femPercent).toBe(50);
    expect(fresh.dollStyle).toBe('masculine');
    expect(STAGES).toHaveLength(9);
  });
});

describe('Level data', () => {
  it('ships five unique yarn collectibles, a positive time limit, and no portal', () => {
    expect(LEVEL.yarn).toHaveLength(5);
    expect(new Set(LEVEL.yarn.map((yarn) => yarn.id)).size).toBe(5);
    expect(LEVEL.timeLimit).toBeGreaterThan(0);
    expect('portal' in LEVEL).toBe(false);
    for (const yarn of LEVEL.yarn) {
      expect(yarn.x).toBeGreaterThanOrEqual(0);
      expect(yarn.x).toBeLessThanOrEqual(WORLD_WIDTH);
    }
    expect(JUMP_CUT_SPEED).toBeLessThan(JUMP_SPEED);
  });
});
