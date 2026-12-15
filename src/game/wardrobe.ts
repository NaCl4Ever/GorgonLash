import {
  meetsGenderRequirement,
  type DollStyle,
  type GenderRequirement,
  type PresentationScore,
} from './presentation';

export const BODY_PARTS = [
  'head',
  'upperBody',
  'underUpper',
  'lowerBody',
  'underLower',
  'shoes',
  'accessory',
] as const;

export type BodyPart = (typeof BODY_PARTS)[number];

/**
 * The body is the character's base skin layer. It is part of the paperdoll but
 * is never offered as a round reward.
 */
export const WARDROBE_SLOTS = ['base', ...BODY_PARTS] as const;

export type WardrobeSlot = (typeof WARDROBE_SLOTS)[number];

export const BODY_PART_LABELS: Readonly<Record<BodyPart, string>> = {
  head: 'Head',
  upperBody: 'Upper Body',
  underUpper: 'Undergarment Top',
  lowerBody: 'Lower Body',
  underLower: 'Undergarment Bottom',
  shoes: 'Shoes',
  accessory: 'Accessory',
};

export interface WardrobeLayer {
  readonly asset: string;
  readonly z: number;
}

export interface WardrobeItem {
  readonly id: string;
  readonly name: string;
  readonly slot: WardrobeSlot;
  readonly layers: readonly WardrobeLayer[];
  readonly requirement?: GenderRequirement;
  readonly legendary?: boolean;
}

/** Feminine paperdoll variants mapped from each base skin asset. */
export const FEMININE_BODY_ASSETS: Readonly<Record<string, string>> = {
  'body-base': 'body-base-fem',
  'body-umber': 'body-umber-fem',
};

export type OutfitState = Readonly<Partial<Record<WardrobeSlot, string>>>;

export interface ResolvedWardrobeLayer {
  readonly asset: string;
  readonly itemId: string;
  readonly slot: WardrobeSlot;
  readonly z: number;
}

const LAYER_Z = {
  accessoryBack: 0,
  hairBack: 5,
  body: 10,
  underLower: 18,
  lowerBody: 20,
  shoes: 25,
  underUpper: 28,
  upperBody: 30,
  accessoryHands: 35,
  hairFront: 40,
  head: 45,
} as const;

export const WARDROBE_ITEMS = {
  'body-base': {
    id: 'body-base',
    name: 'Base Body — Warm',
    slot: 'base',
    layers: [{ asset: 'body-base', z: LAYER_Z.body }],
  },
  'body-umber': {
    id: 'body-umber',
    name: 'Base Body — Umber',
    slot: 'base',
    layers: [{ asset: 'body-umber', z: LAYER_Z.body }],
  },
  'hair-short': {
    id: 'hair-short',
    name: 'Short Crop',
    slot: 'head',
    layers: [{ asset: 'hair-short', z: LAYER_Z.hairFront }],
  },
  'hair-long': {
    id: 'hair-long',
    name: 'Long Golden Hair',
    slot: 'head',
    layers: [
      { asset: 'hair-long-back', z: LAYER_Z.hairBack },
      { asset: 'hair-long-front', z: LAYER_Z.hairFront },
    ],
    requirement: { side: 'fem', threshold: 55 },
  },
  'chemise-linen': {
    id: 'chemise-linen',
    name: 'Linen Chemise',
    slot: 'underUpper',
    layers: [{ asset: 'chemise-linen', z: LAYER_Z.underUpper }],
  },
  'shift-rose': {
    id: 'shift-rose',
    name: 'Rose Shift',
    slot: 'underUpper',
    layers: [{ asset: 'shift-rose', z: LAYER_Z.underUpper }],
    requirement: { side: 'fem', threshold: 55 },
  },
  'tunic-linen': {
    id: 'tunic-linen',
    name: 'Linen Tunic',
    slot: 'underUpper',
    layers: [{ asset: 'tunic-linen', z: LAYER_Z.underUpper }],
  },
  'vestment-gold': {
    id: 'vestment-gold',
    name: 'Gilded Vestment',
    slot: 'upperBody',
    layers: [{ asset: 'vestment-gold', z: LAYER_Z.upperBody }],
    requirement: { side: 'fem', threshold: 60 },
  },
  'trousers-wool': {
    id: 'trousers-wool',
    name: 'Wool Trousers',
    slot: 'lowerBody',
    layers: [{ asset: 'trousers-wool', z: LAYER_Z.lowerBody }],
  },
  'trousers-slate': {
    id: 'trousers-slate',
    name: 'Slate Trousers',
    slot: 'lowerBody',
    layers: [{ asset: 'trousers-slate', z: LAYER_Z.lowerBody }],
  },
  'drawers-linen': {
    id: 'drawers-linen',
    name: 'Linen Drawers',
    slot: 'underLower',
    layers: [{ asset: 'drawers-linen', z: LAYER_Z.underLower }],
  },
  'hose-wool': {
    id: 'hose-wool',
    name: 'Wool Hose',
    slot: 'underLower',
    layers: [{ asset: 'hose-wool', z: LAYER_Z.underLower }],
    requirement: { side: 'masc', threshold: 55 },
  },
  'sandals-straw': {
    id: 'sandals-straw',
    name: 'Straw Sandals',
    slot: 'shoes',
    layers: [{ asset: 'sandals-straw', z: LAYER_Z.shoes }],
  },
  'boots-pilgrim': {
    id: 'boots-pilgrim',
    name: 'Pilgrim Boots',
    slot: 'shoes',
    layers: [{ asset: 'boots-pilgrim', z: LAYER_Z.shoes }],
    requirement: { side: 'masc', threshold: 60 },
  },
  'cape-rose': {
    id: 'cape-rose',
    name: 'Rose Mantle',
    slot: 'accessory',
    layers: [{ asset: 'cape-rose', z: LAYER_Z.accessoryBack }],
    requirement: { side: 'fem', threshold: 55 },
  },
  'circlet-gold': {
    id: 'circlet-gold',
    name: 'Gilded Circlet',
    slot: 'accessory',
    layers: [{ asset: 'circlet-gold', z: LAYER_Z.head }],
    requirement: { side: 'fem', threshold: 60 },
  },
  'gloves-linen': {
    id: 'gloves-linen',
    name: 'Linen Gloves',
    slot: 'accessory',
    layers: [{ asset: 'gloves-linen', z: LAYER_Z.accessoryHands }],
  },
  'crown-starlight': {
    id: 'crown-starlight',
    name: 'Starlight Crown',
    slot: 'head',
    layers: [{ asset: 'crown-starlight', z: LAYER_Z.head }],
    legendary: true,
  },
  'vestment-celestial': {
    id: 'vestment-celestial',
    name: 'Celestial Vestment',
    slot: 'upperBody',
    layers: [{ asset: 'vestment-celestial', z: LAYER_Z.upperBody }],
    legendary: true,
  },
  'mantle-aurora': {
    id: 'mantle-aurora',
    name: 'Aurora Mantle',
    slot: 'accessory',
    layers: [{ asset: 'mantle-aurora', z: LAYER_Z.accessoryBack }],
    legendary: true,
  },
  'boots-aurora': {
    id: 'boots-aurora',
    name: 'Aurora Boots',
    slot: 'shoes',
    layers: [{ asset: 'boots-aurora', z: LAYER_Z.shoes }],
    legendary: true,
  },
} as const satisfies Record<string, WardrobeItem>;

export type WardrobeItemId = keyof typeof WARDROBE_ITEMS;

export const WARDROBE_LAYER_KEYS: readonly string[] = [
  ...new Set([
    ...Object.values(WARDROBE_ITEMS).flatMap((item) =>
      item.layers.map((layer) => layer.asset)
    ),
    ...Object.values(FEMININE_BODY_ASSETS),
  ]),
];

/** Undergarment slots hidden when their outer garment slot is occupied. */
export const UNDERGARMENT_COVERAGE: Readonly<
  Partial<Record<BodyPart, BodyPart>>
> = {
  underUpper: 'upperBody',
  underLower: 'lowerBody',
};

export const STARTER_OUTFIT: OutfitState = {
  base: 'body-base',
  head: 'hair-short',
  underUpper: 'tunic-linen',
  lowerBody: 'trousers-wool',
  shoes: 'sandals-straw',
};

export function isBodyPart(slot: WardrobeSlot): slot is BodyPart {
  return slot !== 'base';
}

export function getWardrobeItem(itemId: string): WardrobeItem | undefined {
  return (WARDROBE_ITEMS as Record<string, WardrobeItem | undefined>)[itemId];
}

export function equipWardrobeItem(
  outfit: OutfitState,
  itemId: string
): OutfitState {
  const item = getWardrobeItem(itemId);
  if (!item) {
    throw new Error(`Unknown wardrobe item "${itemId}".`);
  }
  return { ...outfit, [item.slot]: item.id };
}

export function isWardrobeItemEligible(
  item: WardrobeItem,
  score: PresentationScore
): boolean {
  return !item.requirement || meetsGenderRequirement(item.requirement, score);
}

export function isWardrobeItemIdEligible(
  itemId: string,
  score: PresentationScore
): boolean {
  const item = getWardrobeItem(itemId);
  return item ? isWardrobeItemEligible(item, score) : false;
}

export function unequipWardrobeItem(
  outfit: OutfitState,
  slot: WardrobeSlot
): OutfitState {
  const next: Partial<Record<WardrobeSlot, string>> = { ...outfit };
  delete next[slot];
  return next;
}

export function isUndergarmentCovered(
  outfit: OutfitState,
  slot: WardrobeSlot
): boolean {
  const coveringSlot = UNDERGARMENT_COVERAGE[slot as BodyPart];
  return Boolean(coveringSlot && outfit[coveringSlot]);
}

export function cloneOutfit(outfit: OutfitState): OutfitState {
  return { ...outfit };
}

export function resolveOutfit(
  outfit: OutfitState,
  options: {
    includeCoveredUndergarments?: boolean;
    dollStyle?: DollStyle;
  } = {}
): ResolvedWardrobeLayer[] {
  const layers: Array<
    ResolvedWardrobeLayer & { slotIndex: number; layerIndex: number }
  > = [];

  WARDROBE_SLOTS.forEach((slot, slotIndex) => {
    const itemId = outfit[slot];
    if (!itemId) {
      return;
    }
    if (
      !options.includeCoveredUndergarments &&
      isUndergarmentCovered(outfit, slot)
    ) {
      return;
    }

    const item = getWardrobeItem(itemId);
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
      const asset =
        slot === 'base' && options.dollStyle === 'feminine'
          ? (FEMININE_BODY_ASSETS[layer.asset] ?? layer.asset)
          : layer.asset;
      layers.push({
        asset,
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
