import { describe, expect, it } from 'vitest';
import { REWARD_OFFER_SIZE, rollRewardOffer } from './rewards';
import { STARTER_OUTFIT, getWardrobeItem } from './wardrobe';

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

describe('rewards', () => {
  it('offers distinct body-part slots without base or equipped items', () => {
    const offer = rollRewardOffer(
      STARTER_OUTFIT,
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
    const offer = rollRewardOffer(STARTER_OUTFIT, () => 0, 20);

    expect(
      new Set(offer.map((itemId) => getWardrobeItem(itemId)?.slot)).size
    ).toBe(offer.length);
    expect(offer).not.toContain('trousers-wool');
  });
});
