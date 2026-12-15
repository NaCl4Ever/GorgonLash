import type { PresentationScore } from './presentation';
import {
  WARDROBE_ITEMS,
  isBodyPart,
  isWardrobeItemEligible,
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

function shuffle<T>(items: T[], rng: RandomSource): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, rng);
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}

export function rollRewardOffer(
  outfit: OutfitState,
  score: PresentationScore,
  rng: RandomSource = Math.random,
  size: number = REWARD_OFFER_SIZE
): WardrobeItemId[] {
  const standardItems = (
    Object.values(WARDROBE_ITEMS) as WardrobeItem[]
  ).filter((item) => !item.legendary && isBodyPart(item.slot));

  const eligibleBySlot = new Map<BodyPart, WardrobeItem[]>();
  const allBySlot = new Map<BodyPart, WardrobeItem[]>();

  for (const item of standardItems) {
    const slot = item.slot as BodyPart;
    if (outfit[slot] === item.id) {
      continue;
    }
    const allItems = allBySlot.get(slot) ?? [];
    allItems.push(item);
    allBySlot.set(slot, allItems);

    if (isWardrobeItemEligible(item, score)) {
      const eligibleItems = eligibleBySlot.get(slot) ?? [];
      eligibleItems.push(item);
      eligibleBySlot.set(slot, eligibleItems);
    }
  }

  const eligibleSlots = shuffle([...eligibleBySlot.keys()], rng);
  if (eligibleSlots.length === 0) {
    throw new Error('No eligible reward items available.');
  }

  const anchorSlot = eligibleSlots[0];
  const anchorItems = eligibleBySlot.get(anchorSlot);
  if (!anchorItems || anchorItems.length === 0) {
    throw new Error(
      `No eligible reward items available for slot "${anchorSlot}".`
    );
  }

  const offer: WardrobeItemId[] = [
    anchorItems[randomIndex(anchorItems.length, rng)].id as WardrobeItemId,
  ];
  const otherSlots = shuffle(
    [...allBySlot.keys()].filter((slot) => slot !== anchorSlot),
    rng
  );

  for (const slot of otherSlots) {
    if (offer.length >= size) {
      break;
    }
    const items = allBySlot.get(slot);
    if (!items || items.length === 0) {
      continue;
    }
    offer.push(items[randomIndex(items.length, rng)].id as WardrobeItemId);
  }

  return shuffle(offer, rng);
}

export function rollLegendaryRewardOffer(
  outfit: OutfitState,
  rng: RandomSource = Math.random,
  size: number = REWARD_OFFER_SIZE
): WardrobeItemId[] {
  const legendary = (Object.values(WARDROBE_ITEMS) as WardrobeItem[]).filter(
    (item) => item.legendary && isBodyPart(item.slot)
  );
  const unequipped = legendary.filter((item) => outfit[item.slot] !== item.id);
  const pool = unequipped.length > 0 ? unequipped : legendary;
  if (pool.length === 0) {
    throw new Error('No legendary reward items available.');
  }

  const bySlot = new Map<BodyPart, WardrobeItem[]>();
  for (const item of shuffle([...pool], rng)) {
    const slot = item.slot as BodyPart;
    if (!bySlot.has(slot)) {
      bySlot.set(slot, [item]);
    }
  }

  const slots = shuffle([...bySlot.keys()], rng);
  const offer: WardrobeItemId[] = [];
  for (const slot of slots) {
    if (offer.length >= size) {
      break;
    }
    const items = bySlot.get(slot);
    if (items?.[0]) {
      offer.push(items[0].id as WardrobeItemId);
    }
  }
  return offer;
}
