# Character Rig Documentation

This directory contains the art direction, trait model, skeleton specification, and file layout for the Rigby2D-based character rig rework.

## Documents

- **[STYLE.md](./STYLE.md)** — Art direction: storybook ink & wash with soft cel shading, palette, proportions, line weight, shading rules, and animation considerations.

- **[TRAITS.md](./TRAITS.md)** — Trait model: how the presentation score (`femPercent` 0–100) maps to discrete visual traits (silhouette, face, makeup, breast size), and how traits drive skin selection.

- **[SKELETON.md](./SKELETON.md)** — Skeleton specification: bone hierarchy, slot draw order, skin naming conventions, animation list, events, physics chains, and attachment naming.

- **[LAYOUT.md](./LAYOUT.md)** — File layout and asset pipeline: directory structure, work flow from Rigby2D editor to game runtime, feature flag strategy, and migration path.

## Phase Plan

The rework proceeds in six phases:

| Phase | Name                          | Status                                                                                      |
| ----- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| 0     | Rigby2D integration spike     | ✅ Complete — `src/rig/spike.test.ts` validates loading, parsing, animation, skins, physics |
| 1     | Style lock + rig blueprint    | ✅ Complete — These docs define art direction and skeleton structure                        |
| 2     | Playable vertical slice       | ✅ Complete — `CharacterRig` adapter, hero fixture, feature flag integration                |
| 3     | Wardrobe/trait conversion     | 🔲 Later — Map existing wardrobe items to rig skins, integrate trait resolution             |
| 4     | World/UI style alignment      | 🔲 Later — Update backdrop, platforms, HUD to match storybook style                         |
| 5     | Combat/secondary-motion hooks | 🔲 Later — Add attack/hurt animations, hitboxes, physics chains for hair/cloth              |
| 6     | Cleanup + tests               | 🔲 Last — Remove old SVG renderer, full test coverage, visual polish                        |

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

- **Hero fixture**: `public/rig/character/hero.{json,atlas,png}` — 23-bone skeleton with wardrobe attachments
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

### Phase 3 (Next)

Map remaining wardrobe items to rig attachments, implement fine-grained trait resolution (body types, face shapes, makeup levels), and add more body/hair variants to the hero fixture.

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
- `attack`, `hurt` — future combat animations

## Testing

- **Unit tests**:
  - `src/rig/spike.test.ts` (9 tests) — Rigby2D data loading and parsing
  - `src/rig/traits.test.ts` (23 tests) — trait resolution from femPercent
  - `src/rig/CharacterRig.test.ts` (18 tests) — adapter sync logic, animation state machine, wardrobe/traits application
- **Integration tests**: `e2e/rig.spec.ts` (Phase 3) — browser-based rig rendering validation
- **Visual verification**: Open `?debug=1`, equip wardrobe items, verify appearance

## Performance Targets

- Load time: < 200ms for skeleton + atlas + texture
- Memory: < 10 MB for rig data
- Frame time: < 2ms per skeleton update
- Draw calls: 1–3 per character (batched by texture)

## References

- [Rigby2D Documentation](https://rigby2d.com/docs/)
- [Rigby2D PixiJS Runtime](https://github.com/jaisurya-dev-art/rigby2d/tree/main/runtimes/pixi)
- [Spine 4.3 JSON Format](https://en.esotericsoftware.com/spine-json-format) (Rigby2D is compatible)
