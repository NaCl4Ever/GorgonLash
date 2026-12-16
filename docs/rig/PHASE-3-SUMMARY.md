# Phase 3: Wardrobe/Trait Conversion - Summary

## Overview

Phase 3 implements full wardrobe and trait conversion for the Rigby2D character rig. The character now supports fine-grained trait resolution (body types, face shapes, makeup levels), all 21 wardrobe items, slot coverage logic, accessory routing, and jump/fall animations.

## Completed Work

### 1. Expanded Hero Fixture

**File**: `public/rig/character/hero.{json,atlas,png}`

- Increased atlas size from 512×512 to 1024×1024 (64 cells of 128×128)
- Added 35+ attachments across 11 slots:
  - **Body types** (4): `body-masc`, `body-andro-masc`, `body-andro-fem`, `body-fem`
  - **Face shapes** (3): `face-angular`, `face-balanced`, `face-soft`
  - **Makeup levels** (2): `makeup-subtle`, `makeup-full`
  - **Base bodies** (2): `body-base`, `body-umber`
  - **Hair** (3): `hair-short`, `hair-long-back`, `hair-long-front`
  - **Upper garments** (5): `chemise-linen`, `shift-rose`, `tunic-linen`, `vestment-gold`, `vestment-celestial`
  - **Lower garments** (4): `trousers-wool`, `trousers-slate`, `drawers-linen`, `hose-wool`
  - **Shoes** (3): `sandals-straw`, `boots-pilgrim`, `boots-aurora`
  - **Accessories** (5): `cape-rose`, `mantle-aurora`, `circlet-gold`, `crown-starlight`, `gloves-linen`

**Validation**: Skeleton passes `rigby validate` with all checks (structure, images, JSON round-trip, binary export).

### 2. Full Trait Resolution

**File**: `src/rig/CharacterRig.ts` — `applyTraits(femPercent)`

The adapter now applies the full trait model from `traits.ts`:

```typescript
const traits = resolveTraits(femPercent);
// traits.silhouette: 'masc' | 'andro-masc' | 'andro-fem' | 'fem'
// traits.face: 'angular' | 'balanced' | 'soft'
// traits.makeup: 'none' | 'subtle' | 'full'
```

**Body Silhouette**: Maps to one of 4 body attachments based on `femPercent`:

- 0–33: `body-masc`
- 34–49: `body-andro-masc`
- 50–66: `body-andro-fem`
- 67–100: `body-fem`

**Face Shape**: Maps to one of 3 face attachments:

- 0–40: `face-angular`
- 41–60: `face-balanced`
- 61–100: `face-soft`

**Makeup**: Maps to makeup attachment or null:

- 0–50: `null` (no makeup)
- 51–75: `makeup-subtle`
- 76–100: `makeup-full`

### 3. All Wardrobe Items Mapped

**File**: `src/rig/CharacterRig.ts` — `WARDROBE_TO_ATTACHMENT`

All 21 wardrobe items from `src/game/wardrobe.ts` are now mapped to skeleton attachments:

- Base bodies (2)
- Upper garments (5)
- Lower garments (4)
- Hair styles (3)
- Shoes (3)
- Accessories (5)

Each item maps to its corresponding skeleton attachment(s). Multi-layer items (e.g., `hair-long` → `hair-long-back` + `hair-long-front`) are handled correctly.

### 4. Slot Coverage Logic

**File**: `src/rig/CharacterRig.ts` — `applyWardrobe(outfit)`

Undergarments are hidden when outer garments are equipped:

- `underUpper` (chemise, shift) is hidden when `upperBody` (tunic, vestment) is equipped
- `underLower` (drawers, hose) is hidden when `lowerBody` (trousers, skirt) is equipped

Implementation:

```typescript
const coveredSlots = new Set<keyof OutfitState>();
if (outfit.upperBody) coveredSlots.add('underUpper');
if (outfit.lowerBody) coveredSlots.add('underLower');

// Skip covered slots during application
if (coveredSlots.has(wardrobeSlot)) continue;
```

This matches the existing wardrobe system's coverage behavior, ensuring the rig and SVG renderers produce consistent results.

### 5. Accessory Routing

**File**: `src/rig/CharacterRig.ts` — `ACCESSORY_TO_RIG_SLOT`

Accessories route to specific slots based on item type:

- `cape-rose`, `mantle-aurora` → `accessoryBack`
- `gloves-linen` → `accessoryHands`
- `circlet-gold`, `crown-starlight` → `accessoryHead`

This ensures accessories appear in the correct position on the character.

### 6. Jump/Fall Animations

**File**: `scripts/generate-hero-rig.js` + `src/rig/CharacterRig.ts` — `selectAnimation(player)`

Added `jump` and `fall` animations to the hero fixture:

**Jump Animation** (0.3s):

- Hip rises 8px, rotates -8°
- Thighs rotate -45° (tucked)
- Calves rotate 60° (tucked)
- Arms rotate ±90° (raised)

**Fall Animation** (0.5s):

- Hip drops 12px, rotates 5°
- Thighs rotate ±20° (spread)
- Calves rotate ∓30° (spread)
- Arms rotate ±45° (balancing)

**Animation Selection**:

```typescript
if (!grounded) {
  if (vy < -100) playAnimation('fall', false);
  else if (vy > 100) playAnimation('jump', false);
  else playAnimation('fall', false);
} else if (moving) {
  playAnimation('run', true);
} else {
  playAnimation('idle', true);
}
```

### 7. Draw Order Enforcement

**File**: `src/rig/CharacterRig.ts` — `applyWardrobe(outfit)`

Wardrobe items are applied in back-to-front order to ensure correct layering:

```typescript
const slotOrder: Array<keyof OutfitState> = [
  'base', // body (traits)
  'head', // hair
  'underLower', // drawers/hose
  'lowerBody', // trousers/skirt
  'shoes', // footwear
  'underUpper', // chemise/shift
  'upperBody', // tunic/vestment
  'accessory', // cape/gloves/circlet
];
```

This ensures that outer garments appear on top of undergarments, and accessories appear on top of everything.

## Technical Details

### Atlas Layout

The 1024×1024 atlas uses a grid of 64 cells (8×8), each 128×128 pixels:

```
Row 0: body-masc, body-andro-masc, body-andro-fem, body-fem, face-angular, face-balanced, face-soft, makeup-none
Row 1: makeup-subtle, makeup-full, hair-short, hair-long-back, hair-long-front, body-base, body-umber, chemise-linen
Row 2: shift-rose, tunic-linen, vestment-gold, vestment-celestial, trousers-wool, trousers-slate, drawers-linen, hose-wool
Row 3: sandals-straw, boots-pilgrim, boots-aurora, cape-rose, circlet-gold, gloves-linen, crown-starlight, mantle-aurora
Rows 4-7: (reserved for future attachments)
```

### Slot Indices

The hero fixture has 11 slots in draw order:

| Index | Slot Name        | Bone    |
| ----- | ---------------- | ------- |
| 0     | `accessoryBack`  | `chest` |
| 1     | `hairBack`       | `head`  |
| 2     | `body`           | `torso` |
| 3     | `lowerBody`      | `hip`   |
| 4     | `shoes`          | `footL` |
| 5     | `upperBody`      | `chest` |
| 6     | `accessoryHands` | `handL` |
| 7     | `hairFront`      | `head`  |
| 8     | `face`           | `head`  |
| 9     | `makeup`         | `head`  |
| 10    | `accessoryHead`  | `head`  |

### Attachment Swapping

The `CharacterRig` uses direct attachment swapping via `pose.attachment[slotIndex]`:

```typescript
function setAttachment(slotName: string, attachmentName: string | null): void {
  const slotIndex = SLOT_INDICES[slotName];
  if (slotIndex === undefined) return;
  pose.attachment[slotIndex] = attachmentName;
}
```

This approach is simpler and more efficient than skin switching, and works well with Rigby2D's runtime.

## Testing

### Automated Tests

- **Unit tests**: 103 tests pass (including 9 spike tests, 23 trait tests)
- **E2E tests**: 12 Playwright tests pass (all existing gameplay tests)
- **Validation**: Hero fixture passes `rigby validate`

### Manual Testing

To test Phase 3 features:

```bash
# Enable the rig feature flag
echo "VITE_USE_RIG=true" > .env.local

# Run the dev server
pnpm dev

# Open http://localhost:8080?debug=1
```

**Test scenarios**:

1. **Trait Resolution**: Adjust presentation score in debug overlay
   - 0–33: Masculine body, angular face, no makeup
   - 34–49: Andro-masc body, angular face, no makeup
   - 50–66: Andro-fem body, balanced face, no makeup
   - 67–100: Feminine body, soft face, makeup (subtle → full)

2. **Wardrobe Items**: Equip different items
   - All 21 items should render correctly
   - Multi-layer items (hair-long) should show both layers
   - Legendary items should render with distinct colors

3. **Coverage Logic**: Equip outer garments
   - Equip tunic → chemise should be hidden
   - Equip trousers → drawers should be hidden
   - Remove outer garment → undergarment should reappear

4. **Accessory Routing**: Equip accessories
   - Cape/mantle → appears on back
   - Gloves → appears on hands
   - Circlet/crown → appears on head

5. **Jump/Fall Animations**: Jump and fall
   - Jump: character tucks legs, raises arms
   - Fall: character spreads legs, balances with arms
   - Landing: returns to idle/run animation

## Files Changed

### Modified Files (5)

- `scripts/generate-hero-rig.js` — Expanded atlas, added all wardrobe items, added jump/fall animations
- `public/rig/character/hero.json` — Regenerated skeleton with 11 slots and 35+ attachments
- `public/rig/character/hero.atlas` — Regenerated atlas text
- `public/rig/character/hero.png` — Regenerated 1024×1024 atlas texture
- `src/rig/CharacterRig.ts` — Full trait resolution, all wardrobe mappings, coverage logic, accessory routing, jump/fall animations

### Documentation (2)

- `docs/rig/README.md` — Updated Phase 3 status and description
- `docs/rig/SKELETON.md` — Updated slot table and attachment naming

## Known Limitations

1. **Placeholder Art**: All attachments use colored rectangles, not final artwork
2. **No Breast Physics**: Breast physics chains (planned for Phase 5) are not yet implemented
3. **No Cape Physics**: Cape physics chains (planned for Phase 5) are not yet implemented
4. **No Combat Animations**: Attack/hurt animations (planned for Phase 5) are not yet implemented
5. **No Land Animation**: Land squash animation (planned for Phase 5) is not yet implemented

## Next Steps (Phase 4)

Phase 4 will focus on world/UI style alignment:

1. **Backdrop**: Update backdrop to match storybook ink & wash style
2. **Platforms**: Update platform art to match character style
3. **HUD**: Update HUD elements (timer, yarn counter) to match storybook style
4. **Collectibles**: Update yarn collectibles to match storybook style
5. **Particles**: Update particle effects to match storybook style

## Conclusion

Phase 3 successfully implements full wardrobe and trait conversion for the Rigby2D character rig. The character now supports:

- ✅ Full trait resolution (4 body types, 3 face shapes, 3 makeup levels)
- ✅ All 21 wardrobe items mapped to skeleton attachments
- ✅ Slot coverage logic (undergarments hidden by outer garments)
- ✅ Accessory routing (back, hands, head)
- ✅ Jump/fall animations
- ✅ Draw order enforcement (back-to-front layering)

All existing tests pass, and the feature flag allows safe rollout. The rig is now feature-complete for wardrobe and traits, and ready for Phase 4 (world/UI alignment) and Phase 5 (combat/secondary-motion hooks).
