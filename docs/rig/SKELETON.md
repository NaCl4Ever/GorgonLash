# Skeleton Specification

## Overview

The character rig uses a **shared humanoid skeleton** with named bones, slots, and skins. All character variants (masculine, feminine, wardrobe combinations) use the same skeleton structure, swapping attachments via skins.

## Bone Hierarchy

```
root (origin between feet, Y-up)
├── hip
│   ├── thigh.L
│   │   └── calf.L
│   │       └── foot.L
│   └── thigh.R
│       └── calf.R
│           └── foot.R
├── torso
│   ├── spine
│   │   ├── chest
│   │   │   ├── shoulder.L
│   │   │   │   └── upperArm.L
│   │   │   │       └── forearm.L
│   │   │   │           └── hand.L
│   │   │   └── shoulder.R
│   │   │       └── upperArm.R
│   │   │           └── forearm.R
│   │   │               └── hand.R
│   │   └── neck
│   │       └── head
│   │           ├── jaw (optional, for facial animation)
│   │           ├── hairRoot
│   │           │   └── hairChain1 → hairChain2 → hairChain3 (physics chain)
│   │           └── ear.L / ear.R (optional)
│   └── breast.L / breast.R (optional, for physics)
└── capeRoot (optional, for cape physics)
    └── capeChain1 → capeChain2 → capeChain3
```

### Bone Naming Convention

- Use `.L` and `.R` suffixes for left/right pairs
- Use camelCase for multi-word names
- Root bone is at character's feet (Y=0), Y-up coordinate system

### Bone Lengths (Setup Pose)

All lengths in skeleton units (pixels at scale 1):

- `root` → `hip`: 0, 90 (hip is 90px above ground)
- `hip` → `torso`: 0, 20 (torso is 20px above hip)
- `torso` → `spine`: 0, 30
- `spine` → `chest`: 0, 25
- `chest` → `neck`: 0, 20
- `neck` → `head`: 0, 15
- `head` total height: ~40 (including skull)
- `shoulder.L/R`: offset ±15 from chest center
- `upperArm`: 25px length
- `forearm`: 22px length
- `hand`: 10px length
- `thigh`: 35px length
- `calf`: 32px length
- `foot`: 12px length

### Physics Bones

- `hairRoot` → `hairChain1..3`: Hair physics chain (3 bones)
- `capeRoot` → `capeChain1..3`: Cape physics chain (3 bones)
- `breast.L/R`: Breast physics (2 bones each, for jiggle)

Physics constraints use Rigby2D's physics constraint type with:

- `inertia`: 0.5–0.8
- `strength`: 80–120
- `damping`: 0.75–0.9
- `wind`: 0 (static) or animated
- `gravity`: 10–20 (downward pull)

## Slots (Draw Order)

Slots define the draw order from back to front. Each slot is attached to a bone and shows one attachment at a time.

| Slot Name    | Bone                | Z-Order | Description                          |
| ------------ | ------------------- | ------- | ------------------------------------ |
| `cape`       | `capeRoot`          | 0       | Cape/cloak (back layer)              |
| `hairBack`   | `head`              | 5       | Long hair back layer                 |
| `body`       | `torso`             | 10      | Base body (skin, torso, limbs)       |
| `underLower` | `hip`               | 18      | Undergarment bottom (drawers, hose)  |
| `lowerBody`  | `hip`               | 20      | Lower body garment (trousers, skirt) |
| `shoes`      | `foot.L` / `foot.R` | 25      | Footwear                             |
| `underUpper` | `chest`             | 28      | Undergarment top (chemise, shift)    |
| `upperBody`  | `chest`             | 30      | Upper body garment (tunic, vestment) |
| `hands`      | `hand.L` / `hand.R` | 35      | Gloves, gauntlets                    |
| `hairFront`  | `head`              | 40      | Hair front layer, bangs              |
| `head`       | `head`              | 45      | Headwear (circlet, crown, hood)      |
| `face`       | `head`              | 50      | Face overlays (makeup, scars)        |

### Slot Notes

- Slots are drawn in order (lowest Z first)
- Multiple attachments can share a slot (via skins)
- Empty slots (attachment = null) are not drawn
- Physics chains (hair, cape) are separate bones but use the same slots

## Skins

Skins define which attachments are shown in each slot. The rig uses **modular skins** to reduce combinatorial explosion.

### Base Body Skins

- `body-masc-flat`: Masculine body, flat chest
- `body-masc-small`: Masculine body, small breast (for andro-masc)
- `body-fem-medium`: Feminine body, medium breast
- `body-fem-large`: Feminine body, large breast

### Face Skins

- `face-angular`: Angular jaw, thick brows
- `face-balanced`: Oval jaw, medium brows
- `face-soft`: Soft jaw, arched brows

### Makeup Skins

- `makeup-none`: No makeup (empty attachment in `face` slot)
- `makeup-subtle`: Subtle eye shadow, lip tint
- `makeup-full`: Full eye shadow, blush, lip color

### Wardrobe Skins

Each wardrobe item is a skin that defines attachments for its slot(s):

- `outfit-tunic-linen`: Linen tunic in `upperBody` slot
- `outfit-vestment-gold`: Gilded vestment in `upperBody` slot
- `outfit-trousers-wool`: Wool trousers in `lowerBody` slot
- `outfit-hair-long`: Long hair in `hairBack` + `hairFront` slots
- `outfit-circlet-gold`: Circlet in `head` slot

### Composite Skin Resolution

The `CharacterRig` adapter resolves the active skin by combining:

1. Base body skin (from `traits.silhouette` + `traits.breast`)
2. Face skin (from `traits.face`)
3. Makeup skin (from `traits.makeup`)
4. Wardrobe skins (from `state.outfit`)

The rig uses **skin layering**: the default skin provides base attachments, and named skins override specific slots. For example:

- Default skin: `body-masc-flat` (base body), `face-angular`, `makeup-none`
- Wardrobe skin `outfit-tunic-linen` overrides `upperBody` slot
- Wardrobe skin `outfit-hair-long` overrides `hairBack` + `hairFront` slots

Rigby2D supports one active skin at a time, so the adapter must construct a composite skin name (e.g., `masc-flat_angular_none_tunic-linen_hair-long`) or use runtime attachment swapping via `pose.attachment[slotIndex] = attachmentName`.

### Fallback Strategy

If a composite skin doesn't exist, the rig falls back to:

1. Base body skin + face skin + makeup skin (no wardrobe)
2. Default skin (if even that fails)

This ensures the character always renders, even with incomplete asset coverage.

## Animations

### Required Animations

| Animation | Loop | Duration | Description                         |
| --------- | ---- | -------- | ----------------------------------- |
| `idle`    | Yes  | 2.0s     | Subtle breathing, weight shift      |
| `run`     | Yes  | 0.6s     | Full run cycle                      |
| `jump`    | No   | 0.3s     | Jump start (crouch → launch)        |
| `fall`    | Yes  | 0.5s     | Falling pose (arms up, legs tucked) |
| `land`    | No   | 0.25s    | Landing squash                      |
| `attack`  | No   | 0.4s     | Attack swing (for future combat)    |
| `hurt`    | No   | 0.3s     | Hurt flinch (for future hazards)    |

### Animation Events

Events are fired at specific times during animations:

- `footstep` (on `run` animation): Fires when foot contacts ground (for future audio/particles)
- `attack_hit` (on `attack` animation): Fires at peak of swing (for future hitbox activation)
- `hurt_start` (on `hurt` animation): Fires at start of flinch (for future invincibility frames)

Events are defined in the skeleton JSON under `events` and fired via animation timelines.

### Animation Blending

- `idle` ↔ `run`: Crossfade over 0.15s
- `run` → `jump`: Crossfade over 0.1s
- `jump` → `fall`: Immediate (no crossfade)
- `fall` → `land`: Crossfade over 0.08s
- `land` → `idle`: Crossfade over 0.12s

## Hit/Hurt Boxes

### Hitbox (Player Attack)

- Bone: `hand.R` (right hand)
- Shape: Bounding box attachment (invisible)
- Size: 16×16 px
- Active during: `attack` animation (from `attack_hit` event to animation end)

### Hurtbox (Player Damage)

- Bone: `torso`
- Shape: Bounding box attachment (invisible)
- Size: 32×42 px (matches gameplay collider)
- Always active

### Bone Sockets

Sockets are bones used for attaching external objects:

- `hand.R`: Weapon attachment point
- `head`: Hat/helmet attachment point
- `capeRoot`: Cape attachment point

Sockets use `attachToBone(name, child, { rotate: true, scale: true })` to make display objects follow the bone.

## Attachment Naming

Attachments are named by their wardrobe item ID:

- `body-base`: Base body attachment (warm skin tone)
- `body-umber`: Base body attachment (umber skin tone)
- `tunic-linen`: Linen tunic attachment
- `vestment-gold`: Gilded vestment attachment
- `hair-long-back`: Long hair back layer
- `hair-long-front`: Long hair front layer
- `circlet-gold`: Gilded circlet

Attachment names match the existing wardrobe asset names for consistency.

## Export Format

The skeleton is exported from Rigby2D as:

- `hero.json`: Skeleton JSON (format 4.3)
- `hero.atlas`: Atlas text file
- `hero.png`: Atlas texture (single page)

The JSON uses Y-up coordinates, bones, slots in draw order, skins, constraints, events, and animations. The atlas maps attachment names to regions in the PNG.

## File Size Targets

- Skeleton JSON: < 200 KB
- Atlas PNG: < 512 KB (1024×1024 or smaller)
- Total: < 1 MB

This ensures fast loading and minimal memory usage.
