import type { Level, Platform, Yarn } from './types';

export type StageKind = 'standard' | 'boss';

export interface StageDefinition {
  readonly number: number;
  readonly id: string;
  readonly name: string;
  readonly kind: StageKind;
  readonly level: Level;
  /** Placeholder for future enemy spawns. */
  readonly enemies: readonly never[];
  /** Placeholder for future stage hazards. */
  readonly hazards: readonly never[];
}

export const STAGE_COUNT = 9;
export const BOSS_STAGE = 9;
export const LEVEL_UP_STAGES = new Set([3, 6, 9]);

const GROUND_TOP = 548;
const SPAWN_Y = GROUND_TOP - 42;

function ground(id: string, x: number, width: number, height = 52): Platform {
  return { id, x, y: GROUND_TOP, width, height, oneWay: false };
}

function ledge(id: string, x: number, y: number, width = 100): Platform {
  return { id, x, y, width, height: 14, oneWay: true };
}

function yarn(id: string, x: number, y: number): Yarn {
  return { id, x, y };
}

const stageOneLevel: Level = {
  spawn: { x: 64, y: SPAWN_Y },
  platforms: [
    ground('ground-left', 0, 300),
    ground('ground-right', 530, 270),
    ledge('ledge-left-low', 44, 448, 124),
    ledge('ledge-left-high', 188, 356, 112),
    ledge('step-mid-low', 314, 484, 98),
    ledge('step-mid-high', 428, 424, 96),
    ledge('ledge-right-low', 552, 460, 96),
    ledge('ledge-right-high', 612, 380, 96),
  ],
  yarn: [
    yarn('yarn-1', 200, 510),
    yarn('yarn-2', 106, 412),
    yarn('yarn-3', 244, 320),
    yarn('yarn-4', 476, 388),
    yarn('yarn-5', 660, 344),
  ],
  timeLimit: 45,
};

const stageTwoLevel: Level = {
  spawn: { x: 60, y: SPAWN_Y },
  platforms: [
    ground('s2-ground-left', 0, 270),
    ground('s2-ground-right', 500, 300),
    ledge('s2-low-a', 56, 456, 118),
    ledge('s2-high-a', 208, 372, 104),
    ledge('s2-mid-a', 292, 476, 92),
    ledge('s2-mid-b', 380, 404, 96),
    ledge('s2-right-low', 556, 452, 104),
    ledge('s2-right-high', 628, 368, 96),
  ],
  yarn: [
    yarn('yarn-1', 184, 512),
    yarn('yarn-2', 112, 420),
    yarn('yarn-3', 260, 336),
    yarn('yarn-4', 428, 368),
    yarn('yarn-5', 676, 332),
  ],
  timeLimit: 44,
};

const stageThreeLevel: Level = {
  spawn: { x: 70, y: SPAWN_Y },
  platforms: [
    ground('s3-ground-left', 0, 240),
    ground('s3-ground-right', 470, 330),
    ledge('s3-step-1', 250, 480, 88),
    ledge('s3-step-2', 336, 414, 88),
    ledge('s3-left-mid', 60, 444, 112),
    ledge('s3-left-high', 178, 354, 108),
    ledge('s3-right-low', 532, 460, 104),
    ledge('s3-right-high', 612, 366, 112),
  ],
  yarn: [
    yarn('yarn-1', 196, 510),
    yarn('yarn-2', 118, 408),
    yarn('yarn-3', 232, 318),
    yarn('yarn-4', 380, 378),
    yarn('yarn-5', 668, 330),
  ],
  timeLimit: 44,
};

const stageFourLevel: Level = {
  spawn: { x: 56, y: SPAWN_Y },
  platforms: [
    ground('s4-ground-left', 0, 210),
    ground('s4-ground-right', 480, 320),
    ledge('s4-step-1', 196, 490, 86),
    ledge('s4-step-2', 292, 426, 86),
    ledge('s4-step-3', 388, 478, 84),
    ledge('s4-left-high', 118, 366, 104),
    ledge('s4-right-low', 544, 444, 98),
    ledge('s4-right-high', 632, 350, 110),
    ledge('s4-top', 320, 332, 104),
  ],
  yarn: [
    yarn('yarn-1', 168, 512),
    yarn('yarn-2', 170, 330),
    yarn('yarn-3', 480, 294),
    yarn('yarn-4', 576, 408),
    yarn('yarn-5', 688, 314),
  ],
  timeLimit: 43,
};

const stageFiveLevel: Level = {
  spawn: { x: 72, y: SPAWN_Y },
  platforms: [
    ground('s5-ground-left', 0, 260),
    ground('s5-ground-right', 520, 280),
    ledge('s5-bridge-low', 272, 482, 104),
    ledge('s5-bridge-mid', 372, 418, 104),
    ledge('s5-bridge-high', 476, 474, 96),
    ledge('s5-left-low', 68, 452, 104),
    ledge('s5-left-high', 190, 362, 108),
    ledge('s5-right-mid', 574, 454, 96),
    ledge('s5-right-high', 644, 352, 106),
  ],
  yarn: [
    yarn('yarn-1', 190, 512),
    yarn('yarn-2', 120, 416),
    yarn('yarn-3', 244, 326),
    yarn('yarn-4', 424, 382),
    yarn('yarn-5', 694, 316),
  ],
  timeLimit: 42,
};

const stageSixLevel: Level = {
  spawn: { x: 64, y: SPAWN_Y },
  platforms: [
    ground('s6-ground-left', 0, 230),
    ground('s6-ground-right', 510, 290),
    ledge('s6-a', 230, 484, 94),
    ledge('s6-b', 318, 416, 92),
    ledge('s6-c', 410, 474, 90),
    ledge('s6-left-low', 52, 440, 112),
    ledge('s6-left-high', 162, 352, 104),
    ledge('s6-right-low', 560, 450, 102),
    ledge('s6-right-high', 648, 360, 102),
    ledge('s6-high-mid', 428, 330, 104),
  ],
  yarn: [
    yarn('yarn-1', 178, 512),
    yarn('yarn-2', 104, 404),
    yarn('yarn-3', 212, 316),
    yarn('yarn-4', 480, 292),
    yarn('yarn-5', 698, 324),
  ],
  timeLimit: 42,
};

const stageSevenLevel: Level = {
  spawn: { x: 58, y: SPAWN_Y },
  platforms: [
    ground('s7-ground-left', 0, 200),
    ground('s7-ground-right', 470, 330),
    ledge('s7-a', 186, 492, 86),
    ledge('s7-b', 274, 430, 86),
    ledge('s7-c', 362, 478, 86),
    ledge('s7-d', 452, 412, 94),
    ledge('s7-left-high', 108, 368, 104),
    ledge('s7-right-low', 566, 462, 96),
    ledge('s7-right-high', 640, 366, 112),
    ledge('s7-top-mid', 300, 336, 104),
  ],
  yarn: [
    yarn('yarn-1', 160, 512),
    yarn('yarn-2', 160, 332),
    yarn('yarn-3', 344, 300),
    yarn('yarn-4', 522, 376),
    yarn('yarn-5', 696, 330),
  ],
  timeLimit: 41,
};

const stageEightLevel: Level = {
  spawn: { x: 66, y: SPAWN_Y },
  platforms: [
    ground('s8-ground-left', 0, 220),
    ground('s8-ground-right', 500, 300),
    ledge('s8-a', 220, 484, 88),
    ledge('s8-b', 306, 418, 88),
    ledge('s8-c', 392, 474, 88),
    ledge('s8-high-a', 348, 340, 96),
    ledge('s8-left-low', 44, 444, 106),
    ledge('s8-left-high', 156, 354, 104),
    ledge('s8-right-low', 560, 452, 98),
    ledge('s8-right-high', 648, 360, 102),
  ],
  yarn: [
    yarn('yarn-1', 176, 512),
    yarn('yarn-2', 96, 408),
    yarn('yarn-3', 400, 304),
    yarn('yarn-4', 608, 416),
    yarn('yarn-5', 700, 324),
  ],
  timeLimit: 41,
};

const stageNineLevel: Level = {
  spawn: { x: 80, y: SPAWN_Y },
  platforms: [
    ground('s9-ground-left', 0, 230),
    ground('s9-ground-right', 570, 230),
    ledge('s9-dais', 330, 480, 140),
    ledge('s9-dais-high', 350, 388, 100),
    ledge('s9-left-low', 44, 448, 104),
    ledge('s9-left-high', 168, 360, 106),
    ledge('s9-right-low', 652, 448, 104),
    ledge('s9-right-high', 526, 360, 106),
  ],
  yarn: [
    yarn('yarn-1', 180, 512),
    yarn('yarn-2', 96, 412),
    yarn('yarn-3', 222, 324),
    yarn('yarn-4', 400, 348),
    yarn('yarn-5', 580, 324),
    yarn('yarn-6', 704, 412),
  ],
  timeLimit: 38,
};

function defineStage(
  number: number,
  id: string,
  name: string,
  kind: StageKind,
  level: Level
): StageDefinition {
  return {
    number,
    id,
    name,
    kind,
    level,
    enemies: [],
    hazards: [],
  };
}

export const STAGES: readonly StageDefinition[] = [
  defineStage(
    1,
    'threaded-vestibule',
    'Threaded Vestibule',
    'standard',
    stageOneLevel
  ),
  defineStage(2, 'loom-gallery', 'Loom Gallery', 'standard', stageTwoLevel),
  defineStage(3, 'dye-cloister', 'Dye Cloister', 'standard', stageThreeLevel),
  defineStage(4, 'bell-choir', 'Bell Choir Loft', 'standard', stageFourLevel),
  defineStage(5, 'riven-nave', 'Riven Nave', 'standard', stageFiveLevel),
  defineStage(
    6,
    'candle-scriptorium',
    'Candle Scriptorium',
    'standard',
    stageSixLevel
  ),
  defineStage(
    7,
    'reliquary-stairs',
    'Reliquary Stairs',
    'standard',
    stageSevenLevel
  ),
  defineStage(
    8,
    'gilded-gallery',
    'Gilded Gallery',
    'standard',
    stageEightLevel
  ),
  defineStage(
    9,
    'heart-of-the-loom',
    'Heart of the Loom',
    'boss',
    stageNineLevel
  ),
];

export function getStage(stageNumber: number): StageDefinition {
  const stage = STAGES[stageNumber - 1];
  if (!stage) {
    throw new Error(`Unknown stage "${stageNumber}".`);
  }
  return stage;
}

export function getStageLevel(stageNumber: number): Level {
  return getStage(stageNumber).level;
}

export function isLevelUpStage(stageNumber: number): boolean {
  return LEVEL_UP_STAGES.has(stageNumber);
}
