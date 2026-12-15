import { describe, expect, it } from 'vitest';
import {
  STARTER_OUTFIT,
  WARDROBE_ITEMS,
  WARDROBE_LAYER_KEYS,
  WARDROBE_SLOTS,
  equipWardrobeItem,
  isUndergarmentCovered,
  resolveOutfit,
  unequipWardrobeItem,
} from './wardrobe';

describe('wardrobe', () => {
  it('resolves the starter outfit from back to front', () => {
    const layers = resolveOutfit(STARTER_OUTFIT);

    expect(layers.map((layer) => layer.asset)).toEqual([
      'body-base',
      'trousers-wool',
      'sandals-straw',
      'tunic-linen',
      'hair-short',
    ]);
    expect(layers.map((layer) => layer.slot)).toEqual([
      'base',
      'lowerBody',
      'shoes',
      'underUpper',
      'head',
    ]);
  });

  it('replaces items by body part without mutating the previous outfit', () => {
    const updated = equipWardrobeItem(STARTER_OUTFIT, 'vestment-gold');

    expect(updated.upperBody).toBe('vestment-gold');
    expect(updated.base).toBe(STARTER_OUTFIT.base);
    expect(updated.lowerBody).toBe(STARTER_OUTFIT.lowerBody);
    expect(updated.shoes).toBe(STARTER_OUTFIT.shoes);
    expect(updated.head).toBe(STARTER_OUTFIT.head);
    expect(STARTER_OUTFIT.upperBody).toBeUndefined();
  });

  it('hides undergarments while their outer layer is equipped', () => {
    const covered = equipWardrobeItem(STARTER_OUTFIT, 'vestment-gold');
    expect(isUndergarmentCovered(covered, 'underUpper')).toBe(true);

    const visibleAssets = resolveOutfit(covered).map((layer) => layer.asset);
    expect(visibleAssets).not.toContain('tunic-linen');
    expect(visibleAssets).toContain('vestment-gold');

    const allAssets = resolveOutfit(covered, {
      includeCoveredUndergarments: true,
    }).map((layer) => layer.asset);
    expect(allAssets).toContain('tunic-linen');
    expect(allAssets).toContain('vestment-gold');

    const outerRemoved = unequipWardrobeItem(covered, 'upperBody');
    expect(resolveOutfit(outerRemoved).map((layer) => layer.asset)).toContain(
      'tunic-linen'
    );
  });

  it('adds both undergarment layers and accessory layers in z-order', () => {
    let outfit = equipWardrobeItem(STARTER_OUTFIT, 'body-umber');
    outfit = equipWardrobeItem(outfit, 'hair-long');
    outfit = equipWardrobeItem(outfit, 'circlet-gold');
    outfit = equipWardrobeItem(outfit, 'trousers-slate');
    outfit = equipWardrobeItem(outfit, 'boots-pilgrim');
    outfit = equipWardrobeItem(outfit, 'drawers-linen');

    const layers = resolveOutfit(outfit);

    expect(layers.map((layer) => layer.asset)).toEqual([
      'hair-long-back',
      'body-umber',
      'trousers-slate',
      'boots-pilgrim',
      'tunic-linen',
      'hair-long-front',
      'circlet-gold',
    ]);
    expect(layers.map((layer) => layer.z)).toEqual([5, 10, 20, 25, 28, 40, 45]);

    const revealed = resolveOutfit(outfit, {
      includeCoveredUndergarments: true,
    });
    expect(revealed.map((layer) => layer.asset)).toContain('drawers-linen');
    expect(revealed.map((layer) => layer.asset)).toContain('tunic-linen');
  });

  it('rejects unknown items and mismatched outfit slots', () => {
    expect(() => equipWardrobeItem(STARTER_OUTFIT, 'missing')).toThrow(
      'Unknown wardrobe item "missing".'
    );
    expect(() => resolveOutfit({ upperBody: 'missing' })).toThrow(
      'Outfit slot "upperBody" references unknown wardrobe item "missing".'
    );
    expect(() => resolveOutfit({ upperBody: 'boots-pilgrim' })).toThrow(
      'Wardrobe item "boots-pilgrim" belongs in slot "shoes", not "upperBody".'
    );
  });

  it('keeps the catalog complete and layer keys unique', () => {
    const items = Object.values(WARDROBE_ITEMS);

    for (const [key, item] of Object.entries(WARDROBE_ITEMS)) {
      expect(item.id).toBe(key);
      expect(item.layers.length).toBeGreaterThan(0);
      for (const layer of item.layers) {
        expect(layer.asset.length).toBeGreaterThan(0);
      }
    }

    const coveredSlots = new Set(items.map((item) => item.slot));
    expect(coveredSlots).toEqual(new Set(WARDROBE_SLOTS));
    expect(new Set(WARDROBE_LAYER_KEYS).size).toBe(WARDROBE_LAYER_KEYS.length);

    const itemLayerKeys = new Set(
      items.flatMap((item) => item.layers.map((layer) => layer.asset))
    );
    expect(WARDROBE_LAYER_KEYS).toEqual(
      expect.arrayContaining([...itemLayerKeys])
    );
    expect(WARDROBE_LAYER_KEYS).toEqual(
      expect.arrayContaining(['body-base-fem', 'body-umber-fem'])
    );
  });
});
