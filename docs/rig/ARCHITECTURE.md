# Phase 2 Architecture Diagram

## Data Flow

```
GameState
    ↓
CharacterRig.syncFull(state)
    ↓
    ├─→ resolveTraits(femPercent)
    │       ↓
    │   bodyType: 'masc' | 'fem'
    │       ↓
    │   skeleton.skin = 'body-{bodyType}'
    │
    ├─→ applyWardrobe(outfit)
    │       ↓
    │   for each slot:
    │       pose.attachment[slotIndex] = attachmentName
    │
    └─→ selectAnimation(player)
            ↓
        if |vx| > threshold:
            skeleton.play('run')
        else:
            skeleton.play('idle')
```

## Component Hierarchy

```
┌─────────────────────────────────────────┐
│           RigBundle (shared)            │
│  ┌───────────────────────────────────┐  │
│  │ data: RigbyData                   │  │
│  │   - bones, slots, skins           │  │
│  │   - textures                      │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │ createSkeleton()                  │  │
│  │   - creates RigbySkeleton         │  │
│  │   - independent pose/animation    │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
         ↓ creates
    ┌────┴────┬──────────┬──────────┐
    ↓         ↓          ↓          ↓
 Player   Wardrobe    Reward    Debug
  View     Menu       Overlay   Overlay
    │         │          │          │
    └────┬────┴──────────┴──────────┘
         ↓
    CharacterRig
         ↓
    RigbySkeleton
         ↓
    PixiJS Container
```

## Skeleton Structure

```
root (0, 0)
  └─ hip (0, 10)
      ├─ torso (0, 20)
      │   └─ chest (0, 30)
      │       ├─ neck (0, 20)
      │       │   └─ head (0, 10)
      │       │       ├─ hairRoot (0, 12)
      │       │       │   └─ hairChain1 → hairChain2 → hairChain3
      │       │       └─ jaw (0, -5) [future]
      │       ├─ shoulder.L (-10, 0)
      │       │   └─ upperArm.L
      │       │       └─ forearm.L
      │       │           └─ hand.L
      │       └─ shoulder.R (10, 0)
      │           └─ upperArm.R
      │               └─ forearm.R
      │                   └─ hand.R
      ├─ thigh.L (-8, 0)
      │   └─ calf.L
      │       └─ foot.L
      └─ thigh.R (8, 0)
          └─ calf.R
              └─ foot.R

Slots (draw order):
  0: hairBack      (bone: head)
  1: body          (bone: torso)
  2: lowerBody     (bone: hip)
  3: shoes         (bone: foot.L)
  4: upperBody     (bone: chest)
  5: hairFront     (bone: head)
  6: accessory     (bone: chest) [future]
```

## Wardrobe Mapping

```
OutfitState                    Skeleton Attachments
─────────────                  ────────────────────
{
  base: 'body-base'      →    body slot: 'body-masc' or 'body-fem'
  head: 'hair-long'      →    hairBack: 'hair-long-back'
                              hairFront: 'hair-long-front'
  upperBody: 'vestment'  →    upperBody: 'vestment-gold'
  lowerBody: 'skirt'     →    lowerBody: 'skirt-rose'
  shoes: 'boots'         →    shoes: 'boots-pilgrim'
}
```

## Feature Flag Flow

```
main.ts
  │
  ├─ if VITE_USE_RIG === 'true':
  │     ├─ loadRigby('hero.json', 'hero.atlas')
  │     └─ create RigBundle
  │
  └─ createGameScene(theme, assets, actions, rigBundle?)
        │
        ├─ if rigBundle:
        │     ├─ createRigPlayerView(rigBundle.createSkeleton())
        │     └─ pass rigBundle to overlays
        │
        └─ else:
              ├─ createPlayerView(playerArt)  [legacy SVG]
              └─ pass no rigBundle to overlays

Overlays (wardrobe, reward, debug)
  │
  ├─ if rigBundle:
  │     └─ createRigPaperdollView(rigBundle.createSkeleton())
  │
  └─ else:
        └─ createPaperdollView(playerArt)  [legacy SVG]
```

## Animation State Machine

```
                    ┌─────────┐
         ┌─────────│  IDLE   │─────────┐
         │         └─────────┘         │
         │              ↑              │
         │              │              │
    |vx| < 20      |vx| > 20     |vx| > 20
         │         grounded       grounded
         │              │              │
         │              ↓              │
         │         ┌─────────┐         │
         └─────────│   RUN   │─────────┘
                   └─────────┘
                        ↑
                   |vx| < 20
                   grounded

Transitions:
  IDLE → RUN:   |vx| > 20 && grounded
  RUN → IDLE:   |vx| < 20 && grounded

[Future states: JUMP, FALL, LAND, ATTACK, HURT]
```

## Trait Resolution (Phase 2 - Binary)

```
femPercent: 0 ──────────────── 50 ──────────────── 100
                │                    │
                ↓                    ↓
           bodyType: 'masc'     bodyType: 'fem'
                │                    │
                ↓                    ↓
           skeleton.skin =      skeleton.skin =
           'body-masc'          'body-fem'

[Phase 3 will add intermediate states:
  0-33:    masc
  34-66:   androgynous
  67-100:  fem
]
```

## Render Pipeline

```
1. GameState updated (engine.ts)
      ↓
2. scene.sync(state) called
      ↓
3. playerView.sync(state) called
      ↓
4. CharacterRig.syncFull(state)
      ↓
5. RigbySkeleton.update(deltaTime)
      ↓
6. PixiJS renders skeleton meshes
      ↓
7. Display on canvas
```

## Memory Model

```
RigbyData (shared, loaded once)
  ├─ Skeleton data:    ~50 KB
  ├─ Atlas textures:   ~250 KB (512×512 RGBA)
  └─ Total:            ~300 KB

RigbySkeleton instances (per view)
  ├─ Player view:      1 instance
  ├─ Wardrobe menu:    1 instance (paperdoll)
  ├─ Reward overlay:   3 instances (3 cards)
  ├─ Debug overlay:    1 instance (paperdoll)
  └─ Total:            6 instances × ~50 KB pose data = ~300 KB

Grand total: ~600 KB (well under 10 MB target)
```

## Performance Characteristics

```
Frame budget: 16.67ms (60fps)

Per frame:
  ├─ GameState update:     ~2ms
  ├─ CharacterRig.sync:    ~1ms
  │   ├─ trait resolve:    <0.1ms
  │   ├─ wardrobe apply:   <0.1ms
  │   └─ animation select: <0.1ms
  ├─ Skeleton.update:      ~1ms (per Rigby2D benchmarks)
  └─ PixiJS render:        ~5ms

Total: ~9ms (leaves 7.67ms headroom)

Draw calls: 1-3 (batched by texture)
```
