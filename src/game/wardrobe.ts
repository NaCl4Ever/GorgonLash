export const WARDROBE_SLOTS = [
  'body',
  'hair',
  'back',
  'legs',
  'torso',
  'feet',
  'head',
  'hands',
] as const;

export type WardrobeSlot = (typeof WARDROBE_SLOTS)[number];

export interface WardrobeLayer {
  readonly asset: string;
  readonly z: number;
}

export interface WardrobeItem {
  readonly id: string;
  readonly name: string;
  readonly slot: WardrobeSlot;
  readonly layers: readonly WardrobeLayer[];
}

export type OutfitState = Readonly<Partial<Record<WardrobeSlot, string>>>;

export interface ResolvedWardrobeLayer {
  readonly asset: string;
  readonly itemId: string;
  readonly slot: WardrobeSlot;
  readonly z: number;
}

const LAYER_Z = {
  back: 0,
  hairBack: 5,
  body: 10,
  legs: 20,
  feet: 25,
  torso: 30,
  hands: 35,
  hairFront: 40,
  head: 45,
} as const;

export const WARDROBE_ITEMS = {
  'body-base': {
    id: 'body-base',
    name: 'Base Body — Warm',
    slot: 'body',
    layers: [{ asset: 'body-base', z: LAYER_Z.body }],
  },
  'body-umber': {
    id: 'body-umber',
    name: 'Base Body — Umber',
    slot: 'body',
    layers: [{ asset: 'body-umber', z: LAYER_Z.body }],
  },
  'hair-short': {
    id: 'hair-short',
    name: 'Short Crop',
    slot: 'hair',
    layers: [{ asset: 'hair-short', z: LAYER_Z.hairFront }],
  },
  'hair-long': {
    id: 'hair-long',
    name: 'Long Golden Hair',
    slot: 'hair',
    layers: [
      { asset: 'hair-long-back', z: LAYER_Z.hairBack },
      { asset: 'hair-long-front', z: LAYER_Z.hairFront },
    ],
  },
  'cape-rose': {
    id: 'cape-rose',
    name: 'Rose Mantle',
    slot: 'back',
    layers: [{ asset: 'cape-rose', z: LAYER_Z.back }],
  },
  'trousers-wool': {
    id: 'trousers-wool',
    name: 'Wool Trousers',
    slot: 'legs',
    layers: [{ asset: 'trousers-wool', z: LAYER_Z.legs }],
  },
  'trousers-slate': {
    id: 'trousers-slate',
    name: 'Slate Trousers',
    slot: 'legs',
    layers: [{ asset: 'trousers-slate', z: LAYER_Z.legs }],
  },
  'tunic-linen': {
    id: 'tunic-linen',
    name: 'Linen Tunic',
    slot: 'torso',
    layers: [{ asset: 'tunic-linen', z: LAYER_Z.torso }],
  },
  'vestment-gold': {
    id: 'vestment-gold',
    name: 'Gilded Vestment',
    slot: 'torso',
    layers: [{ asset: 'vestment-gold', z: LAYER_Z.torso }],
  },
  'sandals-straw': {
    id: 'sandals-straw',
    name: 'Straw Sandals',
    slot: 'feet',
    layers: [{ asset: 'sandals-straw', z: LAYER_Z.feet }],
  },
  'boots-pilgrim': {
    id: 'boots-pilgrim',
    name: 'Pilgrim Boots',
    slot: 'feet',
    layers: [{ asset: 'boots-pilgrim', z: LAYER_Z.feet }],
  },
  'circlet-gold': {
    id: 'circlet-gold',
    name: 'Gilded Circlet',
    slot: 'head',
    layers: [{ asset: 'circlet-gold', z: LAYER_Z.head }],
  },
  'gloves-linen': {
    id: 'gloves-linen',
    name: 'Linen Gloves',
    slot: 'hands',
    layers: [{ asset: 'gloves-linen', z: LAYER_Z.hands }],
  },
} as const satisfies Record<string, WardrobeItem>;

export type WardrobeItemId = keyof typeof WARDROBE_ITEMS;

export const WARDROBE_LAYER_KEYS: readonly string[] = [
  ...new Set(
    Object.values(WARDROBE_ITEMS).flatMap((item) =>
      item.layers.map((layer) => layer.asset)
    )
  ),
];

export const STARTER_OUTFIT: OutfitState = {
  body: 'body-base',
  hair: 'hair-short',
  legs: 'trousers-wool',
  torso: 'tunic-linen',
  feet: 'sandals-straw',
};

function findItem(itemId: string): WardrobeItem | undefined {
  return (WARDROBE_ITEMS as Record<string, WardrobeItem | undefined>)[itemId];
}

export function equipWardrobeItem(
  outfit: OutfitState,
  itemId: string
): OutfitState {
  const item = findItem(itemId);
  if (!item) {
    throw new Error(`Unknown wardrobe item "${itemId}".`);
  }
  return { ...outfit, [item.slot]: item.id };
}

export function cloneOutfit(outfit: OutfitState): OutfitState {
  return { ...outfit };
}

export function resolveOutfit(outfit: OutfitState): ResolvedWardrobeLayer[] {
  const layers: Array<
    ResolvedWardrobeLayer & { slotIndex: number; layerIndex: number }
  > = [];

  WARDROBE_SLOTS.forEach((slot, slotIndex) => {
    const itemId = outfit[slot];
    if (!itemId) {
      return;
    }

    const item = findItem(itemId);
    if (!item) {
      throw new Error(
        `Outfit slot "${slot}" references unknown wardrobe item "${itemId}".`
      );
    }
    if (item.slot !== slot) {
      throw new Error(
        `Wardrobe item "${itemId}" belongs in slot "${item.slot}", not "${slot}".`
      );
    }

    item.layers.forEach((layer, layerIndex) => {
      layers.push({
        asset: layer.asset,
        itemId: item.id,
        slot,
        z: layer.z,
        slotIndex,
        layerIndex,
      });
    });
  });

  layers.sort(
    (a, b) =>
      a.z - b.z || a.slotIndex - b.slotIndex || a.layerIndex - b.layerIndex
  );

  return layers.map(({ asset, itemId, slot, z }) => ({
    asset,
    itemId,
    slot,
    z,
  }));
}
