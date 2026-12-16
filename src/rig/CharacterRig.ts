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
  accessoryBack: 0,
  hairBack: 1,
  body: 2,
  lowerBody: 3,
  shoes: 4,
  upperBody: 5,
  accessoryHands: 6,
  hairFront: 7,
  face: 8,
  makeup: 9,
  accessoryHead: 10,
};

// Wardrobe item ID → attachment name(s).
// Maps each wardrobe item to its corresponding skeleton attachment(s).
const WARDROBE_TO_ATTACHMENT: Record<string, string | string[]> = {
  // Base bodies (overridden by traits, but mapped for completeness)
  'body-base': 'body-base',
  'body-umber': 'body-umber',
  // Upper body garments
  'chemise-linen': 'chemise-linen',
  'shift-rose': 'shift-rose',
  'tunic-linen': 'tunic-linen',
  'vestment-gold': 'vestment-gold',
  'vestment-celestial': 'vestment-celestial',
  // Lower body garments
  'trousers-wool': 'trousers-wool',
  'trousers-slate': 'trousers-slate',
  'drawers-linen': 'drawers-linen',
  'hose-wool': 'hose-wool',
  // Shoes
  'sandals-straw': 'sandals-straw',
  'boots-pilgrim': 'boots-pilgrim',
  'boots-aurora': 'boots-aurora',
  // Hair (hair-long occupies both hairBack and hairFront slots)
  'hair-short': 'hair-short',
  'hair-long': ['hair-long-back', 'hair-long-front'],
  // Accessories
  'cape-rose': 'cape-rose',
  'mantle-aurora': 'mantle-aurora',
  'circlet-gold': 'circlet-gold',
  'crown-starlight': 'crown-starlight',
  'gloves-linen': 'gloves-linen',
};

// Wardrobe slot → rig slot(s) mapping.
// Most slots map 1:1, but some wardrobe items need special handling.
const WARDROBE_SLOT_TO_RIG_SLOTS: Record<string, string[]> = {
  base: ['body'],
  head: ['hairBack', 'hairFront'], // hair can occupy both
  underUpper: ['upperBody'],
  upperBody: ['upperBody'],
  underLower: ['lowerBody'],
  lowerBody: ['lowerBody'],
  shoes: ['shoes'],
  accessory: ['accessoryBack', 'accessoryHands', 'accessoryHead'], // accessories can go to multiple slots
};

// Specific accessory items → rig slot mapping.
// This overrides the generic 'accessory' slot mapping for specific items.
const ACCESSORY_TO_RIG_SLOT: Record<string, string> = {
  'cape-rose': 'accessoryBack',
  'mantle-aurora': 'accessoryBack',
  'gloves-linen': 'accessoryHands',
  'circlet-gold': 'accessoryHead',
  'crown-starlight': 'accessoryHead',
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
      if (slotName === 'body' || slotName === 'face' || slotName === 'makeup') {
        continue; // body, face, makeup are driven by traits
      }
      setAttachment(slotName, null);
    }

    // Determine which slots should be hidden due to coverage
    const coveredSlots = new Set<keyof OutfitState>();
    if (outfit.upperBody) coveredSlots.add('underUpper');
    if (outfit.lowerBody) coveredSlots.add('underLower');

    // Apply equipped wardrobe items in draw order (back to front)
    // We process slots in a specific order to ensure correct layering
    const slotOrder: Array<keyof OutfitState> = [
      'base',
      'head',
      'underLower',
      'lowerBody',
      'shoes',
      'underUpper',
      'upperBody',
      'accessory',
    ];

    for (const wardrobeSlot of slotOrder) {
      const itemId = outfit[wardrobeSlot];
      if (!itemId) continue;

      // Skip if this slot is covered by an outer garment
      if (coveredSlots.has(wardrobeSlot)) continue;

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
        let rigSlot = rigSlots[0];

        // Special handling for accessories
        if (wardrobeSlot === 'accessory') {
          rigSlot = ACCESSORY_TO_RIG_SLOT[itemId] || rigSlot;
        }

        if (rigSlot) {
          setAttachment(rigSlot, attachmentSpec);
        }
      }
    }
  }

  function applyTraits(femPercent: number): void {
    // Phase 3: full trait resolution
    const traits = resolveTraits(femPercent);

    // Apply body silhouette
    const bodyAttachment =
      traits.silhouette === 'fem'
        ? 'body-fem'
        : traits.silhouette === 'andro-fem'
          ? 'body-andro-fem'
          : traits.silhouette === 'andro-masc'
            ? 'body-andro-masc'
            : 'body-masc';
    setAttachment('body', bodyAttachment);

    // Apply face shape
    const faceAttachment =
      traits.face === 'soft'
        ? 'face-soft'
        : traits.face === 'balanced'
          ? 'face-balanced'
          : 'face-angular';
    setAttachment('face', faceAttachment);

    // Apply makeup (only if not 'none')
    if (traits.makeup !== 'none') {
      const makeupAttachment =
        traits.makeup === 'full' ? 'makeup-full' : 'makeup-subtle';
      setAttachment('makeup', makeupAttachment);
    } else {
      setAttachment('makeup', null);
    }
  }

  function selectAnimation(player: PlayerState): void {
    const { grounded, vx, vy } = player;
    const moving = Math.abs(vx) > 20;

    if (!grounded) {
      // In the air
      if (vy < -100) {
        // Falling fast
        playAnimation('fall', false);
      } else if (vy > 100) {
        // Jumping up
        playAnimation('jump', false);
      } else {
        // Gentle vertical movement, use fall animation
        playAnimation('fall', false);
      }
    } else if (moving) {
      // On ground and moving horizontally
      playAnimation('run', true);
    } else {
      // On ground and stationary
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
