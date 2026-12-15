import type { OutfitState, WardrobeItemId } from './wardrobe';

export interface Point {
  x: number;
  y: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  oneWay: boolean;
}

export interface Yarn {
  id: string;
  x: number;
  y: number;
}

export interface Level {
  spawn: Point;
  platforms: Platform[];
  yarn: Yarn[];
  timeLimit: number;
}

export interface GameInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressed: boolean;
  down: boolean;
  downPressed: boolean;
  restart: boolean;
  wardrobe: boolean;
  confirm: boolean;
  cancel: boolean;
  rewardChoice: 1 | 2 | 3 | null;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  groundPlatformId: string | null;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dropThroughTimer: number;
  landSquashTimer: number;
}

export type GameStatus = 'playing' | 'round-over';

export type RoundResult = 'all-yarn' | 'time-up';

export interface GameState {
  player: PlayerState;
  outfit: OutfitState;
  collectedYarnIds: string[];
  status: GameStatus;
  roundResult: RoundResult | null;
  round: number;
  rewardOffer: WardrobeItemId[];
  selectedRewardId: WardrobeItemId | null;
  wardrobeOpen: boolean;
  time: number;
  timeRemaining: number;
  roundOverTimer: number;
  respawnCount: number;
  respawnFlashTimer: number;
}

export interface GameSnapshot {
  status: GameStatus;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    grounded: boolean;
  };
  outfit: OutfitState;
  outfitLayers: string[];
  collectedYarnIds: string[];
  yarnTotal: number;
  timeLimit: number;
  timeRemaining: number;
  roundResult: RoundResult | null;
  round: number;
  rewardOffer: WardrobeItemId[];
  selectedRewardId: WardrobeItemId | null;
  wardrobeOpen: boolean;
  roundOverTimer: number;
  respawnCount: number;
  time: number;
}

export interface GameDebug {
  readonly activeThemeId: string;
  getSnapshot(): GameSnapshot;
  equipItem(itemId: string): void;
  endRound(result: RoundResult): void;
}

declare global {
  interface Window {
    __gameDebug?: GameDebug;
  }
}
