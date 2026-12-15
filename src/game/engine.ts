import {
  AIR_ACCELERATION,
  YARN_PICKUP_RADIUS,
  COYOTE_TIME,
  DROP_THROUGH_NUDGE,
  DROP_THROUGH_TIME,
  FAST_FALL_MAX_SPEED,
  FAST_FALL_MULTIPLIER,
  FIXED_STEP,
  GRAVITY,
  GROUND_ACCELERATION,
  GROUND_DECELERATION,
  JUMP_BUFFER_TIME,
  JUMP_CUT_SPEED,
  JUMP_SPEED,
  LAND_SQUASH_MIN_SPEED,
  LAND_SQUASH_TIME,
  MAX_FALL_SPEED,
  MOVE_SPEED,
  PLAYER_FALL_LIMIT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  RESPAWN_FLASH_TIME,
  WORLD_WIDTH,
} from './constants';
import { LEVEL } from './level';
import { rollRewardOffer, type RandomSource } from './rewards';
import {
  STARTER_OUTFIT,
  cloneOutfit,
  equipWardrobeItem,
  resolveOutfit,
  unequipWardrobeItem,
  type WardrobeSlot,
} from './wardrobe';
import type {
  GameInput,
  GameSnapshot,
  GameState,
  Level,
  Platform,
  PlayerState,
  RoundResult,
} from './types';

const EPSILON = 0.001;
const DROP_THROUGH_KICK = 90;

interface VerticalResult {
  landed: boolean;
  platform: Platform | null;
  hitCeiling: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function moveToward(current: number, target: number, maxDelta: number): number {
  if (current < target) {
    return Math.min(current + maxDelta, target);
  }
  if (current > target) {
    return Math.max(current - maxDelta, target);
  }
  return current;
}

function overlapsHorizontally(
  x: number,
  width: number,
  platform: Platform
): boolean {
  return x + width > platform.x && x < platform.x + platform.width;
}

function rectsOverlap(
  x: number,
  y: number,
  width: number,
  height: number,
  rect: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    x < rect.x + rect.width &&
    x + width > rect.x &&
    y < rect.y + rect.height &&
    y + height > rect.y
  );
}

function circleIntersectsRect(
  circleX: number,
  circleY: number,
  radius: number,
  rectX: number,
  rectY: number,
  rectWidth: number,
  rectHeight: number
): boolean {
  const closestX = clamp(circleX, rectX, rectX + rectWidth);
  const closestY = clamp(circleY, rectY, rectY + rectHeight);
  const dx = circleX - closestX;
  const dy = circleY - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

function moveHorizontally(
  player: PlayerState,
  amount: number,
  level: Level
): void {
  player.x += amount;

  for (const platform of level.platforms) {
    if (platform.oneWay) {
      continue;
    }
    if (
      !rectsOverlap(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT, platform)
    ) {
      continue;
    }

    if (amount > 0) {
      player.x = platform.x - PLAYER_WIDTH;
    } else if (amount < 0) {
      player.x = platform.x + platform.width;
    } else {
      continue;
    }
    player.vx = 0;
  }

  if (player.x < 0) {
    player.x = 0;
    player.vx = Math.max(player.vx, 0);
  }
  const rightLimit = WORLD_WIDTH - PLAYER_WIDTH;
  if (player.x > rightLimit) {
    player.x = rightLimit;
    player.vx = Math.min(player.vx, 0);
  }
}

function moveVertically(
  player: PlayerState,
  amount: number,
  level: Level
): VerticalResult {
  const previousY = player.y;
  player.y += amount;

  if (player.vy >= 0) {
    const previousBottom = previousY + PLAYER_HEIGHT;
    const currentBottom = player.y + PLAYER_HEIGHT;
    let landing: Platform | null = null;

    for (const platform of level.platforms) {
      if (platform.oneWay && player.dropThroughTimer > 0) {
        continue;
      }
      if (!overlapsHorizontally(player.x, PLAYER_WIDTH, platform)) {
        continue;
      }
      if (
        previousBottom <= platform.y + EPSILON &&
        currentBottom >= platform.y &&
        player.y < platform.y &&
        (!landing || platform.y < landing.y)
      ) {
        landing = platform;
      }
    }

    if (landing) {
      player.y = landing.y - PLAYER_HEIGHT;
      return { landed: true, platform: landing, hitCeiling: false };
    }
    return { landed: false, platform: null, hitCeiling: false };
  }

  for (const platform of level.platforms) {
    if (platform.oneWay) {
      continue;
    }
    if (!overlapsHorizontally(player.x, PLAYER_WIDTH, platform)) {
      continue;
    }

    const ceilingY = platform.y + platform.height;
    if (
      previousY >= ceilingY - EPSILON &&
      player.y < ceilingY &&
      player.y + PLAYER_HEIGHT > platform.y
    ) {
      player.y = ceilingY;
      return { landed: false, platform: null, hitCeiling: true };
    }
  }

  return { landed: false, platform: null, hitCeiling: false };
}

function allYarnCollected(state: GameState, level: Level): boolean {
  return (
    level.yarn.length > 0 && state.collectedYarnIds.length >= level.yarn.length
  );
}

function collectYarn(state: GameState, level: Level): void {
  const player = state.player;

  for (const yarn of level.yarn) {
    if (state.collectedYarnIds.includes(yarn.id)) {
      continue;
    }
    if (
      circleIntersectsRect(
        yarn.x,
        yarn.y,
        YARN_PICKUP_RADIUS,
        player.x,
        player.y,
        PLAYER_WIDTH,
        PLAYER_HEIGHT
      )
    ) {
      state.collectedYarnIds.push(yarn.id);
    }
  }
}

function createPlayerState(level: Level): PlayerState {
  return {
    x: level.spawn.x,
    y: level.spawn.y,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    groundPlatformId: null,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    dropThroughTimer: 0,
    landSquashTimer: 0,
  };
}

export function endRound(
  state: GameState,
  result: RoundResult,
  rng: RandomSource = Math.random
): void {
  state.status = 'round-over';
  state.roundResult = result;
  state.roundOverTimer = 0;
  state.wardrobeOpen = false;
  state.rewardOffer =
    result === 'all-yarn' ? rollRewardOffer(state.outfit, rng) : [];
  state.selectedRewardId = null;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.coyoteTimer = 0;
  state.player.jumpBufferTimer = 0;
}

function respawnPlayer(state: GameState, level: Level): void {
  const player = state.player;
  player.x = level.spawn.x;
  player.y = level.spawn.y;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.grounded = false;
  player.groundPlatformId = null;
  player.coyoteTimer = 0;
  player.jumpBufferTimer = 0;
  player.dropThroughTimer = 0;
  player.landSquashTimer = 0;
  state.respawnCount += 1;
  state.respawnFlashTimer = RESPAWN_FLASH_TIME;
}

export function createInitialState(level: Level = LEVEL): GameState {
  return {
    player: createPlayerState(level),
    outfit: cloneOutfit(STARTER_OUTFIT),
    collectedYarnIds: [],
    status: 'playing',
    roundResult: null,
    round: 1,
    rewardOffer: [],
    selectedRewardId: null,
    wardrobeOpen: false,
    time: 0,
    timeRemaining: level.timeLimit,
    roundOverTimer: 0,
    respawnCount: 0,
    respawnFlashTimer: 0,
  };
}

export function resetGame(state: GameState, level: Level = LEVEL): void {
  Object.assign(state, createInitialState(level));
}

function resetRoundState(
  state: GameState,
  level: Level,
  incrementRound: boolean
): void {
  const outfit = state.outfit;
  const round = state.round + (incrementRound ? 1 : 0);

  state.player = createPlayerState(level);
  state.outfit = outfit;
  state.collectedYarnIds = [];
  state.status = 'playing';
  state.roundResult = null;
  state.round = round;
  state.rewardOffer = [];
  state.selectedRewardId = null;
  state.wardrobeOpen = false;
  state.time = 0;
  state.timeRemaining = level.timeLimit;
  state.roundOverTimer = 0;
  state.respawnCount = 0;
  state.respawnFlashTimer = 0;
}

export function restartRun(state: GameState, level: Level = LEVEL): void {
  Object.assign(state, createInitialState(level));
}

export function restartRound(state: GameState, level: Level = LEVEL): void {
  resetRoundState(state, level, false);
}

export function advanceRound(state: GameState, level: Level = LEVEL): boolean {
  if (state.status !== 'round-over') {
    return false;
  }
  if (state.roundResult !== 'all-yarn') {
    restartRun(state, level);
    return true;
  }
  if (state.rewardOffer.length > 0 && state.selectedRewardId === null) {
    return false;
  }
  resetRoundState(state, level, true);
  return true;
}

export function chooseReward(state: GameState, itemId: string): boolean {
  if (
    state.status !== 'round-over' ||
    state.roundResult !== 'all-yarn' ||
    state.selectedRewardId !== null ||
    !state.rewardOffer.includes(itemId as GameState['rewardOffer'][number])
  ) {
    return false;
  }
  state.outfit = equipWardrobeItem(state.outfit, itemId);
  state.selectedRewardId = itemId as GameState['rewardOffer'][number];
  return true;
}

export function unequipSlot(state: GameState, slot: WardrobeSlot): void {
  state.outfit = unequipWardrobeItem(state.outfit, slot);
}

export function toggleWardrobe(state: GameState): void {
  if (state.status === 'playing') {
    state.wardrobeOpen = !state.wardrobeOpen;
  }
}

export function stepGame(
  state: GameState,
  input: GameInput,
  level: Level = LEVEL,
  dt: number = FIXED_STEP,
  rng: RandomSource = Math.random
): void {
  state.time += dt;
  state.respawnFlashTimer = Math.max(0, state.respawnFlashTimer - dt);

  if (input.wardrobe && state.status === 'playing') {
    state.wardrobeOpen = !state.wardrobeOpen;
  }
  if (state.wardrobeOpen) {
    if (input.cancel) {
      state.wardrobeOpen = false;
    }
    return;
  }

  if (input.restart) {
    if (state.status !== 'round-over') {
      restartRound(state, level);
    } else if (state.roundResult === 'all-yarn') {
      advanceRound(state, level);
    } else {
      restartRun(state, level);
    }
    return;
  }

  if (state.status === 'round-over') {
    state.roundOverTimer += dt;
    if (input.rewardChoice !== null) {
      const itemId = state.rewardOffer[input.rewardChoice - 1];
      if (itemId) {
        chooseReward(state, itemId);
      }
    }
    if (input.confirm) {
      advanceRound(state, level);
    }
    return;
  }

  state.timeRemaining = Math.max(0, state.timeRemaining - dt);

  const player = state.player;

  player.landSquashTimer = Math.max(0, player.landSquashTimer - dt);
  player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);

  if (player.grounded) {
    player.coyoteTimer = COYOTE_TIME;
    player.vy = 0;
  }
  if (input.jumpPressed) {
    player.jumpBufferTimer = JUMP_BUFFER_TIME;
  }

  let dropped = false;
  if (input.downPressed && player.grounded) {
    const ground = level.platforms.find(
      (platform) => platform.id === player.groundPlatformId
    );
    if (ground?.oneWay) {
      player.dropThroughTimer = DROP_THROUGH_TIME;
      player.grounded = false;
      player.groundPlatformId = null;
      player.coyoteTimer = 0;
      player.y += DROP_THROUGH_NUDGE;
      player.vy = Math.max(player.vy, DROP_THROUGH_KICK);
      dropped = true;
    }
  }

  let jumped = false;
  if (!dropped && player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = -JUMP_SPEED;
    player.grounded = false;
    player.groundPlatformId = null;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    jumped = true;
  }

  const moveDirection = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDirection !== 0) {
    player.facing = moveDirection > 0 ? 1 : -1;
  }
  const targetVelocity = moveDirection * MOVE_SPEED;
  const acceleration = player.grounded
    ? moveDirection !== 0
      ? GROUND_ACCELERATION
      : GROUND_DECELERATION
    : AIR_ACCELERATION;
  player.vx = moveToward(player.vx, targetVelocity, acceleration * dt);

  if (!input.jump && !jumped && player.vy < JUMP_CUT_SPEED) {
    player.vy = JUMP_CUT_SPEED;
  }

  if (player.grounded) {
    player.vy = 0;
  } else {
    const fastFalling = input.down && player.vy >= 0;
    const gravity = GRAVITY * (fastFalling ? FAST_FALL_MULTIPLIER : 1);
    const maxFallSpeed = fastFalling ? FAST_FALL_MAX_SPEED : MAX_FALL_SPEED;
    player.vy = Math.min(player.vy + gravity * dt, maxFallSpeed);
  }

  moveHorizontally(player, player.vx * dt, level);
  const vertical = moveVertically(player, player.vy * dt, level);

  if (vertical.landed && vertical.platform) {
    if (!player.grounded && player.vy >= LAND_SQUASH_MIN_SPEED) {
      player.landSquashTimer = LAND_SQUASH_TIME;
    }
    player.grounded = true;
    player.groundPlatformId = vertical.platform.id;
    player.vy = 0;
  } else {
    if (vertical.hitCeiling) {
      player.vy = 0;
    }
    player.grounded = false;
    player.groundPlatformId = null;
  }

  if (player.y > PLAYER_FALL_LIMIT) {
    respawnPlayer(state, level);
  } else {
    collectYarn(state, level);
  }

  if (allYarnCollected(state, level)) {
    endRound(state, 'all-yarn', rng);
  } else if (state.timeRemaining <= 0) {
    endRound(state, 'time-up', rng);
  }
}

export function snapshotGame(
  state: GameState,
  level: Level = LEVEL
): GameSnapshot {
  return {
    status: state.status,
    player: {
      x: state.player.x,
      y: state.player.y,
      vx: state.player.vx,
      vy: state.player.vy,
      facing: state.player.facing,
      grounded: state.player.grounded,
    },
    outfit: cloneOutfit(state.outfit),
    outfitLayers: resolveOutfit(state.outfit).map((layer) => layer.asset),
    collectedYarnIds: [...state.collectedYarnIds],
    yarnTotal: level.yarn.length,
    timeLimit: level.timeLimit,
    timeRemaining: state.timeRemaining,
    roundResult: state.roundResult,
    round: state.round,
    rewardOffer: [...state.rewardOffer],
    selectedRewardId: state.selectedRewardId,
    wardrobeOpen: state.wardrobeOpen,
    roundOverTimer: state.roundOverTimer,
    respawnCount: state.respawnCount,
    time: state.time,
  };
}
