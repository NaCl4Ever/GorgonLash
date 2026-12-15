import { Container, Graphics, Sprite } from 'pixi.js';
import {
  LAND_SQUASH_TIME,
  MOVE_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  RESPAWN_FLASH_TIME,
} from '../game/constants';
import type { GameState } from '../game/types';
import { resolveOutfit } from '../game/wardrobe';
import type { PlayerArt, PlayerView } from '../themes/types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function createPlayerView(art: PlayerArt): PlayerView {
  const container = new Container();
  const shadow = new Graphics()
    .ellipse(0, 0, 20, 5.5)
    .fill({ color: art.shadowColor, alpha: 0.38 });
  const rig = new Container();
  container.addChild(shadow, rig);

  let layerSignature: string | null = null;
  let sprites: Sprite[] = [];

  function syncLayers(state: GameState): void {
    const layers = resolveOutfit(state.outfit);
    const signature = layers.map((layer) => layer.asset).join('\u001f');
    if (signature === layerSignature) {
      return;
    }

    for (const sprite of sprites) {
      rig.removeChild(sprite);
      sprite.destroy();
    }

    sprites = layers.map((layer) => {
      const texture = art.textures[layer.asset];
      if (!texture) {
        throw new Error(`Missing texture for wardrobe layer "${layer.asset}".`);
      }
      const sprite = new Sprite({ texture });
      sprite.anchor.set(art.anchor.x, art.anchor.y);
      rig.addChild(sprite);
      return sprite;
    });
    layerSignature = signature;
  }

  return {
    container,
    sync(state: GameState): void {
      syncLayers(state);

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

      rig.position.set(centerX, feetY);
      rig.rotation = rotation;
      rig.scale.set(
        player.facing * art.baseScale * scaleMulX,
        art.baseScale * scaleMulY
      );
      container.alpha = alpha;
    },
  };
}
