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
import {
  BOSS_STAGE,
  STAGE_COUNT,
  getStage,
  getStageLevel,
  isLevelUpStage,
} from './stages';
import {
  getDollForPerks,
  getPerk,
  getPerkShiftSum,
  rollPerkOffer,
  type PerkId,
} from './perks';
import { createPresentationScore } from './presentation';
import {
  rollLegendaryRewardOffer,
  rollRewardOffer,
  type RandomSource,
} from './rewards';
import {
  STARTER_OUTFIT,
  cloneOutfit,
  equipWardrobeItem,
  getWardrobeItem,
  isWardrobeItemIdEligible,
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

export function getPresentation(state: GameState) {
  return createPresentationScore(
    getPerkShiftSum(state.perks) + state.debugScoreShift
  );
}

function refreshDollStyle(state: GameState): void {
  state.dollStyle = getDollForPerks(
    state.dollStyle,
    state.perks,
    state.debugScoreShift
  );
}

function createPerkOffer(state: GameState, rng: RandomSource): void {
  state.perkOffer = rollPerkOffer(state.perks, rng);
  state.selectedPerkId = null;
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
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.coyoteTimer = 0;
  state.player.jumpBufferTimer = 0;
  state.selectedRewardId = null;
  state.selectedPerkId = null;

  if (result !== 'all-yarn') {
    state.roundPhase = 'failure';
    state.perkOffer = [];
    state.rewardOffer = [];
    return;
  }

  if (isLevelUpStage(state.stage)) {
    state.roundPhase = 'perk';
    state.rewardOffer = [];
    createPerkOffer(state, rng);
    return;
  }

  state.roundPhase = 'reward';
  state.perkOffer = [];
  state.rewardOffer = rollRewardOffer(
    state.outfit,
    getPresentation(state),
    rng
  );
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

export function createInitialState(level: Level = getStageLevel(1)): GameState {
  return {
    player: createPlayerState(level),
    outfit: cloneOutfit(STARTER_OUTFIT),
    collectedYarnIds: [],
    status: 'playing',
    roundResult: null,
    roundPhase: null,
    stage: 1,
    level: 1,
    perks: [],
    perkOffer: [],
    selectedPerkId: null,
    dollStyle: 'masculine',
    rewardOffer: [],
    selectedRewardId: null,
    wardrobeOpen: false,
    debugOpen: false,
    debugScoreShift: 0,
    time: 0,
    timeRemaining: level.timeLimit,
    roundOverTimer: 0,
    respawnCount: 0,
    respawnFlashTimer: 0,
  };
}

export function resetGame(
  state: GameState,
  level: Level = getStageLevel(1)
): void {
  Object.assign(state, createInitialState(level));
}

function resetStageState(state: GameState, nextStage: number): void {
  const level = getStageLevel(nextStage);
  const outfit = state.outfit;
  const perks = state.perks;
  const characterLevel = state.level;
  const dollStyle = state.dollStyle;
  const debugScoreShift = state.debugScoreShift;

  state.player = createPlayerState(level);
  state.outfit = outfit;
  state.collectedYarnIds = [];
  state.status = 'playing';
  state.roundResult = null;
  state.roundPhase = null;
  state.stage = nextStage;
  state.level = characterLevel;
  state.perks = perks;
  state.perkOffer = [];
  state.selectedPerkId = null;
  state.dollStyle = dollStyle;
  state.rewardOffer = [];
  state.selectedRewardId = null;
  state.wardrobeOpen = false;
  state.debugOpen = false;
  state.debugScoreShift = debugScoreShift;
  state.time = 0;
  state.timeRemaining = level.timeLimit;
  state.roundOverTimer = 0;
  state.respawnCount = 0;
  state.respawnFlashTimer = 0;
}

export function restartRun(state: GameState): void {
  Object.assign(state, createInitialState(getStageLevel(1)));
}

export function restartRound(
  state: GameState,
  level: Level = getStageLevel(state.stage)
): void {
  resetStageState(state, state.stage);
  state.player = createPlayerState(level);
  state.timeRemaining = level.timeLimit;
}

export function choosePerk(
  state: GameState,
  perkId: string,
  rng: RandomSource = Math.random
): boolean {
  if (
    state.status !== 'round-over' ||
    state.roundPhase !== 'perk' ||
    state.selectedPerkId !== null ||
    !state.perkOffer.includes(perkId as PerkId)
  ) {
    return false;
  }
  const perk = getPerk(perkId);
  if (!perk) {
    return false;
  }

  state.perks = [...state.perks, perk.id as PerkId];
  state.selectedPerkId = perk.id as PerkId;
  refreshDollStyle(state);

  if (isLevelUpStage(state.stage)) {
    state.level = Math.min(STAGE_COUNT, state.level + 1);
  }

  state.roundPhase = 'reward';
  state.rewardOffer =
    state.stage === BOSS_STAGE
      ? rollLegendaryRewardOffer(state.outfit, rng)
      : rollRewardOffer(state.outfit, getPresentation(state), rng);
  state.selectedRewardId = null;
  return true;
}

export function advanceRound(state: GameState): boolean {
  if (state.status !== 'round-over') {
    return false;
  }

  if (state.roundPhase === 'failure') {
    restartRun(state);
    return true;
  }

  if (state.roundPhase === 'victory') {
    restartRun(state);
    return true;
  }

  if (state.roundPhase === 'perk') {
    return false;
  }

  if (state.roundPhase !== 'reward') {
    return false;
  }

  if (state.rewardOffer.length > 0 && state.selectedRewardId === null) {
    return false;
  }

  if (state.stage === BOSS_STAGE) {
    state.roundPhase = 'victory';
    state.rewardOffer = [];
    state.selectedRewardId = null;
    return true;
  }

  const nextStage = state.stage + 1;
  resetStageState(state, nextStage);
  return true;
}

export function chooseReward(state: GameState, itemId: string): boolean {
  if (
    state.status !== 'round-over' ||
    state.roundPhase !== 'reward' ||
    state.selectedRewardId !== null ||
    !state.rewardOffer.includes(itemId as GameState['rewardOffer'][number])
  ) {
    return false;
  }
  if (!isWardrobeItemIdEligible(itemId, getPresentation(state))) {
    return false;
  }
  state.outfit = equipWardrobeItem(state.outfit, itemId);
  state.selectedRewardId = itemId as GameState['rewardOffer'][number];
  return true;
}

export function grantPerk(state: GameState, perkId: string): boolean {
  const perk = getPerk(perkId);
  if (!perk || state.perks.includes(perk.id as PerkId)) {
    return false;
  }
  state.perks = [...state.perks, perk.id as PerkId];
  refreshDollStyle(state);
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

export function setDebugOpen(state: GameState, open: boolean): void {
  state.debugOpen = open;
  if (open) {
    state.wardrobeOpen = false;
  }
}

export function toggleDebug(state: GameState): void {
  setDebugOpen(state, !state.debugOpen);
}

export function setDebugScoreShift(state: GameState, shift: number): void {
  state.debugScoreShift = clamp(Math.round(shift), -100, 100);
  refreshDollStyle(state);
}

export function resetDebugScoreShift(state: GameState): void {
  state.debugScoreShift = 0;
  refreshDollStyle(state);
}

export function setDebugPerk(
  state: GameState,
  perkId: string,
  enabled: boolean
): boolean {
  const perk = getPerk(perkId);
  if (!perk) {
    return false;
  }
  const id = perk.id as PerkId;
  const hasPerk = state.perks.includes(id);
  if (enabled && !hasPerk) {
    state.perks = [...state.perks, id];
  } else if (!enabled && hasPerk) {
    state.perks = state.perks.filter((selected) => selected !== id);
  } else {
    return true;
  }
  refreshDollStyle(state);
  return true;
}

export function debugEquipItem(state: GameState, itemId: string): boolean {
  const item = getWardrobeItem(itemId);
  if (!item) {
    return false;
  }
  let outfit = state.outfit;
  if (item.slot === 'underUpper' && outfit.upperBody) {
    outfit = unequipWardrobeItem(outfit, 'upperBody');
  } else if (item.slot === 'underLower' && outfit.lowerBody) {
    outfit = unequipWardrobeItem(outfit, 'lowerBody');
  }
  state.outfit = equipWardrobeItem(outfit, item.id);
  return true;
}

export function stepGame(
  state: GameState,
  input: GameInput,
  level: Level = getStageLevel(state.stage),
  dt: number = FIXED_STEP,
  rng: RandomSource = Math.random
): void {
  state.time += dt;
  state.respawnFlashTimer = Math.max(0, state.respawnFlashTimer - dt);

  if (state.debugOpen) {
    if (input.cancel) {
      state.debugOpen = false;
    }
    return;
  }

  if (input.wardrobe && state.status === 'playing') {
    state.wardrobeOpen = !state.wardrobeOpen;
  }
  if (state.wardrobeOpen) {
    if (input.cancel) {
      state.wardrobeOpen = false;
    }
    return;
  }

  if (state.status === 'round-over') {
    if (input.restart) {
      if (state.roundPhase === 'reward' || state.roundPhase === 'victory') {
        advanceRound(state);
      } else if (state.roundPhase === 'failure') {
        restartRun(state);
      }
      return;
    }

    state.roundOverTimer += dt;

    if (state.roundPhase === 'perk' && input.rewardChoice !== null) {
      const perkId = state.perkOffer[input.rewardChoice - 1];
      if (perkId) {
        choosePerk(state, perkId, rng);
      }
    } else if (state.roundPhase === 'reward' && input.rewardChoice !== null) {
      const itemId = state.rewardOffer[input.rewardChoice - 1];
      if (itemId) {
        chooseReward(state, itemId);
      }
    }

    if (input.confirm) {
      if (state.roundPhase === 'victory' || state.roundPhase === 'failure') {
        restartRun(state);
      } else if (state.roundPhase === 'reward') {
        advanceRound(state);
      }
    }
    return;
  }

  if (input.restart) {
    restartRound(state, level);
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
  level: Level = getStageLevel(state.stage)
): GameSnapshot {
  const presentation = getPresentation(state);
  const stage = getStage(state.stage);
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
    outfitLayers: resolveOutfit(state.outfit, {
      dollStyle: state.dollStyle,
    }).map((layer) => layer.asset),
    collectedYarnIds: [...state.collectedYarnIds],
    yarnTotal: level.yarn.length,
    timeLimit: level.timeLimit,
    timeRemaining: state.timeRemaining,
    roundResult: state.roundResult,
    roundPhase: state.roundPhase,
    stage: state.stage,
    stageTotal: STAGE_COUNT,
    stageName: stage.name,
    stageKind: stage.kind,
    level: state.level,
    perks: [...state.perks],
    perkOffer: [...state.perkOffer],
    selectedPerkId: state.selectedPerkId,
    mascPercent: presentation.mascPercent,
    femPercent: presentation.femPercent,
    dollStyle: state.dollStyle,
    rewardOffer: [...state.rewardOffer],
    selectedRewardId: state.selectedRewardId,
    wardrobeOpen: state.wardrobeOpen,
    debugOpen: state.debugOpen,
    debugScoreShift: state.debugScoreShift,
    roundOverTimer: state.roundOverTimer,
    respawnCount: state.respawnCount,
    time: state.time,
  };
}
