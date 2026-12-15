import { describe, expect, it } from 'vitest';
import { createPresentationScore } from './presentation';
import {
  REWARD_OFFER_SIZE,
  rollLegendaryRewardOffer,
  rollRewardOffer,
} from './rewards';
import {
  STARTER_OUTFIT,
  WARDROBE_ITEMS,
  getWardrobeItem,
  isWardrobeItemEligible,
  type WardrobeItem,
} from './wardrobe';

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

const neutral = createPresentationScore(0);

describe('rewards', () => {
  it('offers distinct body-part slots without base or equipped items', () => {
    const offer = rollRewardOffer(
      STARTER_OUTFIT,
      neutral,
      sequence([0.1, 0.7, 0.3, 0.9])
    );

    expect(offer).toHaveLength(REWARD_OFFER_SIZE);
    expect(new Set(offer).size).toBe(offer.length);

    const slots = offer.map((itemId) => {
      const item = getWardrobeItem(itemId);
      expect(item).toBeDefined();
      return item?.slot;
    });
    expect(new Set(slots).size).toBe(slots.length);
    expect(slots).not.toContain('base');
    for (const itemId of offer) {
      const item = getWardrobeItem(itemId);
      expect(STARTER_OUTFIT[item!.slot]).not.toBe(itemId);
    }
  });

  it('can still offer alternatives for slots that are already occupied', () => {
    const offer = rollRewardOffer(STARTER_OUTFIT, neutral, () => 0, 20);

    expect(
      new Set(offer.map((itemId) => getWardrobeItem(itemId)?.slot)).size
    ).toBe(offer.length);
    expect(offer).not.toContain('trousers-wool');
  });

  it('always includes at least one eligible item when some are locked', () => {
    const feminine = createPresentationScore(20);
    for (let index = 0; index < 20; index += 1) {
      const offer = rollRewardOffer(
        STARTER_OUTFIT,
        feminine,
        sequence([index / 20, 0.2, 0.8, 0.4])
      );
      const eligible = offer.filter((itemId) =>
        isWardrobeItemEligible(getWardrobeItem(itemId)!, feminine)
      );
      expect(eligible.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('only offers legendary items from the legendary pool', () => {
    const offer = rollLegendaryRewardOffer(STARTER_OUTFIT, () => 0);

    expect(offer.length).toBeGreaterThan(0);
    expect(offer.length).toBeLessThanOrEqual(REWARD_OFFER_SIZE);
    for (const itemId of offer) {
      expect(getWardrobeItem(itemId)?.legendary).toBe(true);
    }
    expect(
      (Object.values(WARDROBE_ITEMS) as WardrobeItem[]).filter(
        (item) => item.legendary
      )
    ).not.toHaveLength(0);
  });

  it('excludes legendary items from standard reward offers', () => {
    const offer = rollRewardOffer(STARTER_OUTFIT, neutral, () => 0, 20);
    for (const itemId of offer) {
      expect(getWardrobeItem(itemId)?.legendary).toBeFalsy();
    }
  });
});
