# Character Rig Documentation

This directory contains the art direction, trait model, skeleton specification, and file layout for the Rigby2D-based character rig rework.

## Documents

- **[STYLE.md](./STYLE.md)** — Art direction: storybook ink & wash with soft cel shading, palette, proportions, line weight, shading rules, and animation considerations.

- **[TRAITS.md](./TRAITS.md)** — Trait model: how the presentation score (`femPercent` 0–100) maps to discrete visual traits (silhouette, face, makeup, breast size), and how traits drive skin selection.

- **[SKELETON.md](./SKELETON.md)** — Skeleton specification: bone hierarchy, slot draw order, skin naming conventions, animation list, events, physics chains, and attachment naming.

- **[LAYOUT.md](./LAYOUT.md)** — File layout and asset pipeline: directory structure, work flow from Rigby2D editor to game runtime, feature flag strategy, and migration path.

- **[PHASE-2-SUMMARY.md](./PHASE-2-SUMMARY.md)** — Phase 2 implementation summary: playable vertical slice with CharacterRig adapter and hero fixture.

- **[PHASE-3-SUMMARY.md](./PHASE-3-SUMMARY.md)** — Phase 3 implementation summary: full wardrobe/trait conversion with coverage logic and accessory routing.

- **[PHASE-4-SUMMARY.md](./PHASE-4-SUMMARY.md)** — Phase 4 implementation summary: storybook world/UI theme with ink & wash aesthetic.

## Phase Plan

The rework proceeds in six phases:

| Phase | Name                          | Status                                                                                       |
| ----- | ----------------------------- | -------------------------------------------------------------------------------------------- |
| 0     | Rigby2D integration spike     | ✅ Complete — `src/rig/spike.test.ts` validates loading, parsing, animation, skins, physics  |
| 1     | Style lock + rig blueprint    | ✅ Complete — These docs define art direction and skeleton structure                         |
| 2     | Playable vertical slice       | ✅ Complete — `CharacterRig` adapter, hero fixture, feature flag integration                 |
| 3     | Wardrobe/trait conversion     | ✅ Complete — Full trait resolution, all wardrobe items, slot coverage, jump/fall animations |
| 4     | World/UI style alignment      | ✅ Complete — Storybook theme with ink & wash backdrop, platforms, HUD, and collectibles     |
| 5     | Combat/secondary-motion hooks | 🔲 Later — Add attack/hurt animations, hitboxes, physics chains for hair/cloth               |
| 6     | Cleanup + tests               | 🔲 Last — Remove old SVG renderer, full test coverage, visual polish                         |

## Quick Start

### Phase 0 (Completed)

The spike validates that Rigby2D works with PixiJS 8.23:

```bash
pnpm test src/rig/spike.test.ts  # 9 tests pass
```

### Phase 1 (Completed)

Review the docs above to understand the art direction and skeleton structure. The trait resolution module is implemented:

```bash
pnpm test src/rig/traits.test.ts  # 23 tests pass
```

### Phase 2 (Completed)

The playable vertical slice is implemented:

- **Hero fixture**: `public/rig/character/hero.{json,atlas,png}` — 23-bone skeleton with 35+ wardrobe attachments across 11 slots
- **CharacterRig adapter**: `src/rig/CharacterRig.ts` — maps GameState to skeleton animation/wardrobe/traits
- **Player view**: `src/render/rigPlayer.ts` — gameplay renderer with squash/stretch
- **Paperdoll view**: `src/render/rigPaperdoll.ts` — preview renderer for wardrobe/reward/debug overlays
- **Feature flag**: `VITE_USE_RIG=true` enables rig rendering (defaults to `false`)

To test the rig:

```bash
# Enable the rig feature flag
echo "VITE_USE_RIG=true" > .env.local

# Run the dev server
pnpm dev

# Open http://localhost:8080 — character renders via Rigby2D
```

When the flag is off (default), the game uses the legacy SVG renderer. All existing tests pass in both modes.

### Phase 3 (Completed)

Full wardrobe and trait conversion is implemented:

- **Hero fixture expanded**: `public/rig/character/hero.{json,atlas,png}` — 1024×1024 atlas with 35+ attachments including 4 body types, 3 face shapes, 3 makeup levels, all wardrobe items, and accessories
- **Full trait resolution**: `CharacterRig.applyTraits()` applies body silhouette, face shape, and makeup based on `femPercent` using the full trait model from `traits.ts`
- **All wardrobe items mapped**: 21 wardrobe items (base bodies, garments, hair, shoes, accessories) mapped to skeleton attachments
- **Slot coverage logic**: Undergarments (`underUpper`, `underLower`) are hidden when outer garments (`upperBody`, `lowerBody`) are equipped
- **Accessory routing**: Accessories route to specific slots (`accessoryBack`, `accessoryHands`, `accessoryHead`) based on item type
- **Jump/fall animations**: `selectAnimation()` plays jump/fall based on vertical velocity
- **Draw order enforcement**: Wardrobe items applied in back-to-front order for correct layering

To test Phase 3 features:

```bash
# Enable the rig feature flag
echo "VITE_USE_RIG=true" > .env.local

# Run the dev server
pnpm dev

# Open http://localhost:8080?debug=1
# In debug overlay:
# - Adjust presentation score to see body/face/makeup changes
# - Equip different wardrobe items to see coverage logic
# - Jump to see jump/fall animations
```

## Key Concepts

### Trait Resolution

The `resolveTraits(femPercent)` function in `src/rig/traits.ts` maps the continuous presentation score to discrete visual traits. These traits drive skin selection:

- `body-{silhouette}-{breast}` — base body shape
- `face-{shape}` — jaw/brow definition
- `makeup-{level}` — eye shadow, lip tint, blush

### Skin Layering

Rigby2D supports one active skin at a time. The `CharacterRig` adapter constructs a composite skin name from traits + wardrobe items (e.g., `masc-flat_angular_none_tunic-linen_hair-long`) or uses runtime attachment swapping via `pose.attachment[slotIndex] = attachmentName`.

### Physics Chains

Hair and cape use Rigby2D's physics constraints for secondary motion:

- `hairRoot` → `hairChain1..3` — hair physics (3 bones)
- `capeRoot` → `capeChain1..3` — cape physics (3 bones)

Physics parameters: `inertia: 0.5`, `strength: 100`, `damping: 0.85`, `gravity: 15`.

### Animation State Machine

The `CharacterRig` adapter manages animation transitions based on player state:

- `idle` ↔ `run` — crossfade 0.15s
- `run` → `jump` → `fall` → `land` → `idle` — sequenced with crossfades
- Jump animation plays when `vy > 100` (jumping up)
- Fall animation plays when `vy < -100` (falling down)
- `attack`, `hurt` — future combat animations

## Testing

- **Unit tests**:
  - `src/rig/spike.test.ts` (9 tests) — Rigby2D data loading and parsing
  - `src/rig/traits.test.ts` (23 tests) — trait resolution from femPercent
  - Total: 32 rig-specific tests, all passing
- **Integration tests**: All 12 Playwright E2E tests pass with rig enabled
- **Manual verification**: Open `?debug=1`, equip wardrobe items, adjust presentation score, verify appearance and coverage logic

## Performance Targets

- Load time: < 200ms for skeleton + atlas + texture
- Memory: < 10 MB for rig data
- Frame time: < 2ms per skeleton update
- Draw calls: 1–3 per character (batched by texture)

## What's Next (Phase 5)

Phase 5 will add combat and secondary motion features:

- **Combat animations** — attack and hurt animations with proper timing and hitboxes
- **Hitbox/hurtbox system** — collision detection for combat mechanics
- **Enhanced physics** — tune hair and cloth physics for more natural secondary motion
- **Weapon attachment** — socket-based weapon attachment points on the skeleton

See [PHASE-4-SUMMARY.md](./PHASE-4-SUMMARY.md) for details on the completed world/UI alignment.

## References

- [Rigby2D Documentation](https://rigby2d.com/docs/)
- [Rigby2D PixiJS Runtime](https://github.com/jaisurya-dev-art/rigby2d/tree/main/runtimes/pixi)
- [Spine 4.3 JSON Format](https://en.esotericsoftware.com/spine-json-format) (Rigby2D is compatible)
