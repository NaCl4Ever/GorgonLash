import type { Container } from 'pixi.js';
import type { RigbySkeleton } from '@rigby2d/pixi-js';
import type { OutfitState } from '../game/wardrobe';
import type { PlayerState } from '../game/types';
import { resolveTraits, bodySkinName, traitSkinNames } from './traits';

/**
 * Phase 2: CharacterRig adapter.
 *
 * Wraps a RigbySkeleton and drives it from GameState:
 * - Animation state machine (idle/run) based on player kinematics
 * - Wardrobe attachment swapping (via pose.attachment[slotIndex])
 * - Trait-driven body attachment (via pose.attachment[bodySlot])
 *
 * All attachment swapping happens via pose.attachment — no skin switching needed for Phase 2.
 */

// Slot name → slot index mapping for the hero fixture.
// This must match the slots array in hero.json.
const SLOT_INDICES: Record<string, number> = {
  hairBack: 0,
  body: 1,
  lowerBody: 2,
  shoes: 3,
  upperBody: 4,
  hairFront: 5,
};

// Wardrobe item ID → attachment name(s).
// For Phase 2, most items map 1:1. hair-long is special (two attachments).
const WARDROBE_TO_ATTACHMENT: Record<string, string | string[]> = {
  'body-base': 'body-masc', // overridden by traits
  'body-umber': 'body-masc', // Phase 2: treat as same
  'tunic-linen': 'tunic-linen',
  'trousers-wool': 'trousers-wool',
  'sandals-straw': 'sandals-straw',
  'hair-short': 'hair-short',
  'hair-long': ['hair-long-back', 'hair-long-front'],
};

// Wardrobe slot → rig slot(s) mapping.
const WARDROBE_SLOT_TO_RIG_SLOTS: Record<string, string[]> = {
  base: ['body'],
  head: ['hairBack', 'hairFront'], // hair can occupy both
  underUpper: ['upperBody'],
  upperBody: ['upperBody'],
  underLower: ['lowerBody'],
  lowerBody: ['lowerBody'],
  shoes: ['shoes'],
  accessory: [], // Phase 2: no accessory slots
};

// Internal pose shape (not in public d.ts)
interface InternalPose {
  attachment: Array<string | null>;
}

export interface CharacterRig {
  container: Container;
  syncFull(state: {
    outfit: OutfitState;
    femPercent: number;
    player: PlayerState;
  }): void;
  syncPreview(outfit: OutfitState, femPercent: number): void;
  destroy(): void;
}

export function createCharacterRig(
  skeleton: RigbySkeleton,
  options: { initialAnimation?: string } = {}
): CharacterRig {
  const container = skeleton as unknown as Container;
  const pose = (skeleton as unknown as { pose: InternalPose }).pose;

  let currentAnimation = options.initialAnimation ?? 'idle';

  function playAnimation(name: string, loop = true): void {
    if (name === currentAnimation) return;
    try {
      skeleton.play(name, loop);
      currentAnimation = name;
    } catch {
      // Animation doesn't exist — stay on current
    }
  }

  function setAttachment(
    slotName: string,
    attachmentName: string | null
  ): void {
    const slotIndex = SLOT_INDICES[slotName];
    if (slotIndex === undefined) return;
    pose.attachment[slotIndex] = attachmentName;
  }

  function applyWardrobe(outfit: OutfitState): void {
    // Reset all wardrobe slots to null (empty)
    for (const slotName of Object.keys(SLOT_INDICES)) {
      if (slotName === 'body') continue; // body is driven by traits
      setAttachment(slotName, null);
    }

    // Apply equipped wardrobe items
    for (const [wardrobeSlot, itemId] of Object.entries(outfit)) {
      if (!itemId || wardrobeSlot === 'base') continue; // base body is trait-driven

      const attachmentSpec = WARDROBE_TO_ATTACHMENT[itemId];
      if (!attachmentSpec) continue;

      const rigSlots = WARDROBE_SLOT_TO_RIG_SLOTS[wardrobeSlot] ?? [];

      if (Array.isArray(attachmentSpec)) {
        // Multiple attachments (e.g., hair-long → hairBack + hairFront)
        for (let i = 0; i < attachmentSpec.length; i++) {
          const rigSlot = rigSlots[i];
          if (rigSlot) {
            setAttachment(rigSlot, attachmentSpec[i]);
          }
        }
      } else {
        // Single attachment
        const rigSlot = rigSlots[0];
        if (rigSlot) {
          setAttachment(rigSlot, attachmentSpec);
        }
      }
    }
  }

  function applyTraits(femPercent: number): void {
    // Phase 2: simple binary trait (masc vs fem body)
    // Future: use resolveTraits(femPercent) for fine-grained control
    const traits = resolveTraits(femPercent);
    const bodyAttachment =
      traits.silhouette === 'fem' ? 'body-fem' : 'body-masc';
    setAttachment('body', bodyAttachment);
  }

  function selectAnimation(player: PlayerState): void {
    const { grounded, vx } = player;
    const moving = Math.abs(vx) > 20;

    if (grounded && moving) {
      playAnimation('run', true);
    } else {
      playAnimation('idle', true);
    }
  }

  return {
    container,

    syncFull(state) {
      const { outfit, femPercent, player } = state;

      // Drive animation from player state
      selectAnimation(player);

      // Apply wardrobe attachments
      applyWardrobe(outfit);

      // Apply trait-driven body attachment
      applyTraits(femPercent);

      // Advance skeleton time (autoUpdate is off, so we drive it manually)
      skeleton.update(1 / 60); // assume 60fps for now
    },

    syncPreview(outfit, femPercent) {
      // Paperdoll preview: idle animation, no player state
      playAnimation('idle', true);

      // Apply wardrobe attachments
      applyWardrobe(outfit);

      // Apply trait-driven body attachment
      applyTraits(femPercent);

      // Advance skeleton time
      skeleton.update(1 / 60);
    },

    destroy() {
      skeleton.destroy();
    },
  };
}

// Re-export trait helpers for convenience
export { resolveTraits, bodySkinName, traitSkinNames };
