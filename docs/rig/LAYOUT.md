# File Layout & Asset Pipeline

## Directory Structure

```
public/
└── rig/
    ├── character/
    │   ├── hero.json          # Skeleton JSON (exported from .rigby)
    │   ├── hero.atlas         # Atlas text (exported from .rigby)
    │   └── hero.png           # Atlas texture (exported from .rigby)
    └── spike/
        ├── spike.json         # Phase 0 spike skeleton
        ├── spike.atlas        # Phase 0 spike atlas
        └── spike.png          # Phase 0 spike texture

src/
└── rig/
    ├── CharacterRig.ts        # Adapter: GameState → RigbySkeleton
    ├── traits.ts              # Trait resolution (femPercent → traits)
    ├── skinResolver.ts        # Composite skin name resolution
    ├── animations.ts          # Animation state machine
    ├── spike.ts               # Phase 0 integration spike
    └── spike.test.ts          # Phase 0 spike tests

.rigby-work/                   # Gitignored Rigby2D work files
└── hero.rigby                 # Rigby2D project file (ZIP with images)
```

## Asset Pipeline

### Work Flow

1. **Author in Rigby2D**: Open `hero.rigby` in Rigby2D editor
2. **Export**: File → Export → `public/rig/character/hero.json` + `hero.atlas` + `hero.png`
3. **Load in game**: `CharacterRig` loads via `loadRigby('rig/character/hero.json', 'rig/character/hero.atlas')`
4. **Runtime**: `CharacterRig` adapter maps `GameState` → skeleton animations/skins/transforms

### Work File Location

The `.rigby` work file is stored outside `public/` because:

- It contains source images ( layered PNGs) not needed at runtime
- It's a ZIP archive, not directly usable by the game
- It should not be committed to git (large binary, regenerated from exports)

Add to `.gitignore`:

```
.rigby-work/
```

### Export Settings

When exporting from Rigby2D:

- **Format**: Skeleton JSON 4.3
- **Atlas**: Single page, linear filter (painted art style)
- **Texture**: PNG, RGBA, premultiplied alpha
- **Max size**: 1024×1024 (or 2048×2048 if needed)
- **Rotation**: Allow rotation for better packing
- **Padding**: 2px between regions
- **Duplicate**: Allow duplicate regions (for shared attachments)

## Runtime Loading

### Asset URLs

The game loads rig assets via relative URLs:

```typescript
const data = await loadRigby(
  'rig/character/hero.json',
  'rig/character/hero.atlas'
);
```

PixiJS's `Assets.load` resolves these relative to the page URL. The atlas text references `hero.png`, which is loaded from the same directory.

### Preloading

Rig assets can be preloaded during theme preload:

```typescript
// In themes/vestments/index.ts
const rigAssets = {
  'rig-skeleton': '/rig/character/hero.json',
  'rig-atlas': '/rig/character/hero.atlas',
  'rig-texture': '/rig/character/hero.png',
};
```

However, Rigby2D's `loadRigby` handles its own loading via `PIXI.Assets`, so explicit preloading is optional.

### Caching

`loadRigby` caches loaded data by URL pair. Multiple `RigbySkeleton` instances share the same `RigbyData`, so loading is fast after the first instance.

## Feature Flag

During development, the old renderer (SVG-based `createOutfitRig`) and new renderer (Rigby2D-based `CharacterRig`) coexist behind a feature flag:

```typescript
// In render/scene.ts
const USE_RIG = import.meta.env.VITE_USE_RIG === 'true';

const playerView = USE_RIG
  ? createRigPlayerView(rigData)
  : createPlayerView(playerArt);
```

The flag defaults to `false` until the rig vertical slice (Phase 2) is stable.

## Migration Path

Once the rig is stable:

1. Remove `VITE_USE_RIG` flag
2. Delete `src/render/paperdoll.ts` (old SVG rig)
3. Delete `src/render/player.ts` (old player view)
4. Delete `public/themes/vestments/wardrobe/*.svg` (old SVG assets)
5. Update `src/themes/vestments/index.ts` to use rig assets

## Debug Integration

The debug overlay needs to:

1. **Preview traits**: Show character with forced trait values
2. **Preview wardrobe**: Show character with forced wardrobe items
3. **Preview animations**: Play specific animations (idle, run, jump, etc.)

This is achieved by:

- Adding debug controls to `CharacterRig` for forcing trait/animation state
- Exposing `CharacterRig.setDebugTraits(traits)` and `CharacterRig.playAnimation(name)`
- Wiring these to the existing debug overlay UI

## Testing

### Unit Tests

- `src/rig/traits.test.ts`: Test trait resolution from femPercent
- `src/rig/skinResolver.test.ts`: Test composite skin name resolution
- `src/rig/animations.test.ts`: Test animation state machine transitions

### Integration Tests

- `src/rig/spike.test.ts`: Test skeleton loading, animation playback, skin switching
- `e2e/rig.spec.ts`: Test rig rendering in browser (Phase 2)

### Visual Verification

- Manual: Open `?debug=1`, equip various wardrobe items, verify appearance
- Automated: Screenshot comparison (Phase 2, after visual polish)

## Performance Targets

- **Load time**: < 200ms for skeleton + atlas + texture
- **Memory**: < 10 MB for rig data (skeleton + textures)
- **Frame time**: < 2ms per skeleton update (per Rigby2D benchmarks)
- **Draw calls**: 1–3 per character (batched by texture)

## Future Extensions

### Multiple Characters

- NPCs, enemies, bosses use the same skeleton structure
- Different textures (atlas pages) for different characters
- Shared animations via retargeting

### Advanced Features

- Facial animation (jaw bone, blend shapes)
- Cloth simulation (cape, skirt physics chains)
- Weapon attachment (bone sockets)
- Lip sync (future dialogue system)

### Tooling

- Rigby2D editor integration (MCP server for batch editing)
- Automated atlas packing (via Rigby2D CLI `export` command)
- Animation preview tool (standalone HTML page)
