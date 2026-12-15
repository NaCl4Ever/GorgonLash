import { Container, Graphics, Sprite } from 'pixi.js';
import type { DollStyle } from '../game/presentation';
import { resolveOutfit, type OutfitState } from '../game/wardrobe';
import type { PlayerArt } from '../themes/types';

export interface OutfitRig {
  container: Container;
  sync(outfit: OutfitState, dollStyle?: DollStyle): void;
}

export interface PaperdollView {
  container: Container;
  sync(outfit: OutfitState, dollStyle?: DollStyle, femPercent?: number): void;
}

export function createOutfitRig(art: PlayerArt): OutfitRig {
  const container = new Container();
  let layerSignature: string | null = null;
  let sprites: Sprite[] = [];

  return {
    container,
    sync(outfit: OutfitState, dollStyle: DollStyle = 'masculine'): void {
      const layers = resolveOutfit(outfit, { dollStyle });
      const signature = `${dollStyle}\u001f${layers
        .map((layer) => layer.asset)
        .join('\u001f')}`;
      if (signature === layerSignature) {
        return;
      }

      for (const sprite of sprites) {
        container.removeChild(sprite);
        sprite.destroy();
      }

      sprites = layers.map((layer) => {
        const texture = art.textures[layer.asset];
        if (!texture) {
          throw new Error(
            `Missing texture for wardrobe layer "${layer.asset}".`
          );
        }
        const sprite = new Sprite({ texture });
        sprite.anchor.set(art.anchor.x, art.anchor.y);
        container.addChild(sprite);
        return sprite;
      });
      layerSignature = signature;
    },
  };
}

export function createPaperdollView(art: PlayerArt, scale = 1): PaperdollView {
  const container = new Container();
  const shadow = new Graphics()
    .ellipse(0, 2, 20, 5.5)
    .fill({ color: art.shadowColor, alpha: 0.3 });
  const rig = createOutfitRig(art);
  const effectiveScale = art.baseScale * scale;
  rig.container.scale.set(effectiveScale);
  container.addChild(shadow, rig.container);

  return {
    container,
    sync(
      outfit: OutfitState,
      dollStyle: DollStyle = 'masculine',
      _femPercent?: number
    ): void {
      rig.sync(outfit, dollStyle);
    },
  };
}
