import type { RigbyData, RigbySkeleton } from '@rigby2d/pixi-js';

/**
 * Bundle of rig data + a skeleton factory, passed to the scene when the rig
 * feature flag is enabled.
 *
 * All skeletons created from this bundle share the same loaded data (bones,
 * slots, textures) but have independent pose/animation state.
 */
export interface RigBundle {
  data: RigbyData;
  createSkeleton(options?: {
    animation?: string;
    autoUpdate?: boolean;
  }): RigbySkeleton;
}
