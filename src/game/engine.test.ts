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
  createInitialState,
  resetGame,
  snapshotGame,
  stepGame,
} from './engine';
import { LEVEL } from './level';
import type { GameInput, GameState, Level } from './types';
import { STARTER_OUTFIT, equipWardrobeItem } from './wardrobe';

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

  it('restarts the whole round when R is pressed', () => {
    const state = createInitialState(LEVEL);
    run(state, input({ right: true }), 0.4, LEVEL);
    state.collectedYarnIds = ['yarn-1', 'yarn-2'];
    state.status = 'round-over';
    state.roundResult = 'time-up';
    state.roundOverTimer = 1.2;
    state.timeRemaining = 0;
    state.respawnCount = 2;
    state.outfit = equipWardrobeItem(state.outfit, 'vestment-gold');
    state.outfit = equipWardrobeItem(state.outfit, 'cape-rose');

    stepGame(state, input({ restart: true }), LEVEL);

    const snapshot = snapshotGame(state, LEVEL);
    expect(snapshot.status).toBe('playing');
    expect(snapshot.outfit).toEqual(STARTER_OUTFIT);
    expect(snapshot.outfitLayers).toEqual([
      'body-base',
      'trousers-wool',
      'sandals-straw',
      'tunic-linen',
      'hair-short',
    ]);
    expect(snapshot.collectedYarnIds).toEqual([]);
    expect(snapshot.yarnTotal).toBe(5);
    expect(snapshot.timeLimit).toBe(LEVEL.timeLimit);
    expect(snapshot.timeRemaining).toBe(LEVEL.timeLimit);
    expect(snapshot.roundResult).toBeNull();
    expect(snapshot.roundOverTimer).toBe(0);
    expect(snapshot.respawnCount).toBe(0);
    expect(snapshot.time).toBe(0);
    expect(state.player.x).toBe(LEVEL.spawn.x);
    expect(state.player.y).toBe(LEVEL.spawn.y);
    expect(state.player.grounded).toBe(false);
    expect(state.player.facing).toBe(1);
  });

  it('resetGame restores a fresh state without replacing the object reference', () => {
    const state = createInitialState(LEVEL);
    run(state, input({ right: true }), 0.3, LEVEL);
    state.collectedYarnIds.push('yarn-1');
    state.outfit = equipWardrobeItem(state.outfit, 'boots-pilgrim');

    resetGame(state, LEVEL);

    expect(state.collectedYarnIds).toEqual([]);
    expect(state.outfit).toEqual(STARTER_OUTFIT);
    expect(state.player.x).toBe(LEVEL.spawn.x);
    expect(state.time).toBe(0);
    expect(state.timeRemaining).toBe(LEVEL.timeLimit);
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
