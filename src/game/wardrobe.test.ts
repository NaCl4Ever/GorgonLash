import { describe, expect, it } from 'vitest';
import {
  STARTER_OUTFIT,
  WARDROBE_ITEMS,
  WARDROBE_LAYER_KEYS,
  WARDROBE_SLOTS,
  equipWardrobeItem,
  resolveOutfit,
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
      'body',
      'legs',
      'feet',
      'torso',
      'hair',
    ]);
  });

  it('replaces items by slot without mutating the previous outfit', () => {
    const updated = equipWardrobeItem(STARTER_OUTFIT, 'vestment-gold');

    expect(updated.torso).toBe('vestment-gold');
    expect(updated.body).toBe(STARTER_OUTFIT.body);
    expect(updated.legs).toBe(STARTER_OUTFIT.legs);
    expect(updated.feet).toBe(STARTER_OUTFIT.feet);
    expect(updated.hair).toBe(STARTER_OUTFIT.hair);
    expect(STARTER_OUTFIT.torso).toBe('tunic-linen');

    const layerAssets = resolveOutfit(updated).map((layer) => layer.asset);
    expect(layerAssets).toContain('vestment-gold');
    expect(layerAssets).not.toContain('tunic-linen');
  });

  it('adds empty slots and orders multi-layer items around clothing', () => {
    const itemIds = [
      'body-umber',
      'hair-long',
      'cape-rose',
      'trousers-slate',
      'boots-pilgrim',
      'vestment-gold',
      'gloves-linen',
      'circlet-gold',
    ];
    const outfit = itemIds.reduce(equipWardrobeItem, STARTER_OUTFIT);

    const layers = resolveOutfit(outfit);

    expect(layers.map((layer) => layer.asset)).toEqual([
      'cape-rose',
      'hair-long-back',
      'body-umber',
      'trousers-slate',
      'boots-pilgrim',
      'vestment-gold',
      'gloves-linen',
      'hair-long-front',
      'circlet-gold',
    ]);
    expect(layers.map((layer) => layer.z)).toEqual([
      0, 5, 10, 20, 25, 30, 35, 40, 45,
    ]);
  });

  it('rejects unknown items and mismatched outfit slots', () => {
    expect(() => equipWardrobeItem(STARTER_OUTFIT, 'missing')).toThrow(
      'Unknown wardrobe item "missing".'
    );
    expect(() => resolveOutfit({ torso: 'missing' })).toThrow(
      'Outfit slot "torso" references unknown wardrobe item "missing".'
    );
    expect(() => resolveOutfit({ torso: 'boots-pilgrim' })).toThrow(
      'Wardrobe item "boots-pilgrim" belongs in slot "feet", not "torso".'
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

    const itemLayerKeys = items.flatMap((item) =>
      item.layers.map((layer) => layer.asset)
    );
    expect([...WARDROBE_LAYER_KEYS].sort()).toEqual(itemLayerKeys.sort());
  });
});
