import {
  WARDROBE_ITEMS,
  isBodyPart,
  type BodyPart,
  type OutfitState,
  type WardrobeItem,
  type WardrobeItemId,
} from './wardrobe';

export const REWARD_OFFER_SIZE = 3;

export type RandomSource = () => number;

function randomIndex(length: number, rng: RandomSource): number {
  return Math.max(0, Math.min(length - 1, Math.floor(rng() * length)));
}

export function rollRewardOffer(
  outfit: OutfitState,
  rng: RandomSource = Math.random,
  size: number = REWARD_OFFER_SIZE
): WardrobeItemId[] {
  const eligibleBySlot = new Map<BodyPart, WardrobeItem[]>();

  for (const item of Object.values(WARDROBE_ITEMS)) {
    if (!isBodyPart(item.slot) || outfit[item.slot] === item.id) {
      continue;
    }
    const items = eligibleBySlot.get(item.slot) ?? [];
    items.push(item);
    eligibleBySlot.set(item.slot, items);
  }

  const slots = [...eligibleBySlot.keys()];
  for (let index = slots.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, rng);
    [slots[index], slots[swapIndex]] = [slots[swapIndex], slots[index]];
  }

  return slots.slice(0, size).map((slot) => {
    const items = eligibleBySlot.get(slot);
    if (!items || items.length === 0) {
      throw new Error(`No reward items available for slot "${slot}".`);
    }
    return items[randomIndex(items.length, rng)].id as WardrobeItemId;
  });
}
