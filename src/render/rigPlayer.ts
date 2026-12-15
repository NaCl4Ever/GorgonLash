import { Container, Graphics } from 'pixi.js';
import type { RigbySkeleton } from '@rigby2d/pixi-js';
import {
  LAND_SQUASH_TIME,
  MOVE_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  RESPAWN_FLASH_TIME,
} from '../game/constants';
import { getPresentation } from '../game/engine';
import type { GameState } from '../game/types';
import type { PlayerView } from '../themes/types';
import { createCharacterRig } from '../rig/CharacterRig';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Creates a player view backed by the Rigby2D character rig.
 *
 * Mirrors the squash/stretch/shadow/positioning logic of the legacy SVG
 * player view, but drives a RigbySkeleton via the CharacterRig adapter.
 */
export function createRigPlayerView(
  skeleton: RigbySkeleton,
  options?: { baseScale?: number; shadowColor?: number }
): PlayerView {
  const baseScale = options?.baseScale ?? 0.86;
  const shadowColor = options?.shadowColor ?? 0x11102c;

  const rig = createCharacterRig(skeleton, { initialAnimation: 'idle' });

  const container = new Container();
  const shadow = new Graphics()
    .ellipse(0, 0, 20, 5.5)
    .fill({ color: shadowColor, alpha: 0.38 });
  container.addChild(shadow, rig.container);

  return {
    container,
    sync(state: GameState): void {
      const femPercent = getPresentation(state).femPercent;
      rig.syncFull({
        outfit: state.outfit,
        femPercent,
        player: state.player,
      });

      const player = state.player;
      const centerX = player.x + PLAYER_WIDTH / 2;
      const isPlaying = state.status === 'playing';
      const grounded = player.grounded && isPlaying;

      shadow.position.set(centerX, player.y + PLAYER_HEIGHT + 2);
      shadow.alpha = grounded ? 0.34 + 0.04 * Math.sin(state.time * 3.2) : 0;

      const bob = grounded ? Math.sin(state.time * 3.2) * 0.8 : 0;
      const feetY = player.y + PLAYER_HEIGHT + 1 + bob;

      let scaleMulX = 1;
      let scaleMulY = 1;
      const rotation = clamp(player.vx / MOVE_SPEED, -1, 1) * 0.14;

      if (!grounded && isPlaying) {
        const vyRatio = clamp(player.vy / 900, -0.25, 0.25);
        scaleMulY += vyRatio * 0.32;
        scaleMulX -= vyRatio * 0.18;
      }

      const landRatio = clamp(player.landSquashTimer / LAND_SQUASH_TIME, 0, 1);
      const squash = landRatio * landRatio;
      scaleMulX *= 1 + 0.18 * squash;
      scaleMulY *= 1 - 0.16 * squash;

      if (grounded) {
        const breath = Math.sin(state.time * 2.6);
        scaleMulY *= 1 + 0.015 * breath;
        scaleMulX *= 1 - 0.012 * breath;
      }

      let alpha = 1;
      if (state.respawnFlashTimer > 0) {
        const progress = 1 - state.respawnFlashTimer / RESPAWN_FLASH_TIME;
        alpha = 0.3 + 0.7 * progress;
      }

      rig.container.position.set(centerX, feetY);
      rig.container.rotation = rotation;
      rig.container.scale.set(
        player.facing * baseScale * scaleMulX,
        baseScale * scaleMulY
      );
      container.alpha = alpha;
    },
  };
}
