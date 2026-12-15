import { Container, Graphics } from 'pixi.js';
import type { RigbySkeleton } from '@rigby2d/pixi-js';
import type { DollStyle } from '../game/presentation';
import type { OutfitState } from '../game/wardrobe';
import { createCharacterRig } from '../rig/CharacterRig';
import type { PlayerArt } from '../themes/types';

export interface RigPaperdollView {
  container: Container;
  sync(outfit: OutfitState, dollStyle?: DollStyle, femPercent?: number): void;
}

// Map dollStyle to a representative femPercent for previews.
// These are intentionally non-boundary values so the preview looks clearly
// masculine or feminine.
const DOLL_STYLE_FEM_PERCENT: Record<DollStyle, number> = {
  masculine: 20,
  feminine: 85,
};

/**
 * Creates a paperdoll preview backed by the Rigby2D character rig.
 *
 * Accepts an optional `femPercent` to override the dollStyle-based default.
 * When provided, the rig reflects the actual trait state (e.g. from the debug
 * overlay's score shift). When omitted, falls back to the binary dollStyle
 * mapping for backward compatibility with existing preview call sites.
 */
export function createRigPaperdollView(
  skeleton: RigbySkeleton,
  art: PlayerArt,
  scale = 1
): RigPaperdollView {
  const rig = createCharacterRig(skeleton, { initialAnimation: 'idle' });
  const effectiveScale = art.baseScale * scale;
  rig.container.scale.set(effectiveScale);

  const container = new Container();
  const shadow = new Graphics()
    .ellipse(0, 2, 20, 5.5)
    .fill({ color: art.shadowColor, alpha: 0.3 });
  container.addChild(shadow, rig.container);

  return {
    container,
    sync(
      outfit: OutfitState,
      dollStyle: DollStyle = 'masculine',
      femPercent?: number
    ): void {
      const resolvedFemPercent =
        femPercent ?? DOLL_STYLE_FEM_PERCENT[dollStyle];
      rig.syncPreview(outfit, resolvedFemPercent);
    },
  };
}
