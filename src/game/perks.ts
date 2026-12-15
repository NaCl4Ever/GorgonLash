import type { RandomSource } from './rewards';
import {
  createPresentationScore,
  resolveDollStyle,
  type DollStyle,
  type PresentationScore,
} from './presentation';

export interface Perk {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** Positive shifts feminine, negative shifts masculine. */
  readonly presentationShift: number;
}

export const PERK_OFFER_SIZE = 3;

export const PERKS = {
  'devoted-stitch': {
    id: 'devoted-stitch',
    name: 'Devoted Stitch',
    description: 'You pour tenderness into every thread you pull.',
    presentationShift: 12,
  },
  'silk-grace': {
    id: 'silk-grace',
    name: 'Silk Grace',
    description: 'Your movements soften and flow like woven silk.',
    presentationShift: 10,
  },
  'rose-charm': {
    id: 'rose-charm',
    name: 'Rose Charm',
    description: 'A warm blush follows you through the vestry.',
    presentationShift: 8,
  },
  'iron-thread': {
    id: 'iron-thread',
    name: 'Iron Thread',
    description: 'You brace each knot with blunt, steady strength.',
    presentationShift: -8,
  },
  'stone-weave': {
    id: 'stone-weave',
    name: 'Stone Weave',
    description: 'Your resolve settles like bedrock beneath the loom.',
    presentationShift: -10,
  },
  'grit-knot': {
    id: 'grit-knot',
    name: 'Grit Knot',
    description: 'Every pull tightens with rough, unyielding force.',
    presentationShift: -12,
  },
  'still-needle': {
    id: 'still-needle',
    name: 'Still Needle',
    description: 'You remain centered, letting neither pull dominate.',
    presentationShift: 0,
  },
  'measured-weave': {
    id: 'measured-weave',
    name: 'Measured Weave',
    description: 'You trust the pattern as it is, without pushing it.',
    presentationShift: 0,
  },
} as const satisfies Record<string, Perk>;

export type PerkId = keyof typeof PERKS;

function randomIndex(length: number, rng: RandomSource): number {
  return Math.max(0, Math.min(length - 1, Math.floor(rng() * length)));
}

function pickOne<T>(items: readonly T[], rng: RandomSource): T {
  return items[randomIndex(items.length, rng)];
}

export function rollPerkOffer(
  selected: readonly PerkId[],
  rng: RandomSource = Math.random,
  size: number = PERK_OFFER_SIZE
): PerkId[] {
  const available = (Object.values(PERKS) as Perk[]).filter(
    (perk) => !selected.includes(perk.id as PerkId)
  );
  if (available.length === 0 || size <= 0) {
    return [];
  }

  const targetSize = Math.min(size, available.length);
  const picked: Perk[] = [];
  const masculine = available.filter((perk) => perk.presentationShift < 0);
  const feminine = available.filter((perk) => perk.presentationShift > 0);

  if (targetSize >= 2 && masculine.length > 0 && feminine.length > 0) {
    const mascPick = pickOne(masculine, rng);
    picked.push(mascPick);
    const femPick = pickOne(feminine, rng);
    picked.push(femPick || mascPick);
  }

  while (picked.length < targetSize) {
    const remaining = available.filter((perk) => !picked.includes(perk));
    if (remaining.length === 0) {
      break;
    }
    picked.push(pickOne(remaining, rng));
  }

  for (let index = picked.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, rng);
    [picked[index], picked[swapIndex]] = [picked[swapIndex], picked[index]];
  }

  return picked.map((perk) => perk.id as PerkId);
}

export function getPerk(perkId: string): Perk | undefined {
  return (PERKS as Record<string, Perk | undefined>)[perkId];
}

export function getPerkShiftSum(perkIds: readonly PerkId[]): number {
  return perkIds.reduce((sum, perkId) => {
    const perk = getPerk(perkId);
    return sum + (perk?.presentationShift ?? 0);
  }, 0);
}

export function getPresentationForPerks(
  perkIds: readonly PerkId[],
  extraShift: number = 0
): PresentationScore {
  return createPresentationScore(getPerkShiftSum(perkIds) + extraShift);
}

export function getDollForPerks(
  current: DollStyle,
  perkIds: readonly PerkId[],
  extraShift: number = 0
): DollStyle {
  return resolveDollStyle(
    current,
    getPresentationForPerks(perkIds, extraShift)
  );
}
