# Character Trait Model

## Overview

The character's visual appearance is driven by a **presentation score** (`femPercent` 0–100) that maps to discrete visual traits. These traits control which skeleton attachments, skins, and bone transformations are active.

## Score Ranges

| femPercent | Silhouette       | Description                                                 |
| ---------- | ---------------- | ----------------------------------------------------------- |
| 0–33       | Masculine        | Broad shoulders, narrow hips, flat chest, angular features  |
| 34–49      | Androgynous-Masc | Softened masculine traits, slight waist taper               |
| 50–66      | Androgynous-Fem  | Balanced traits, moderate curves                            |
| 67–100     | Feminine         | Soft shoulders, wide hips, visible breast, rounded features |

## Trait Categories

### 1. Silhouette (Body Shape)

**Levels**: 4 (masc, andro-masc, andro-fem, fem)  
**Driven by**: femPercent ranges above  
**Visual changes**:

- Shoulder width (bone scale)
- Hip width (bone scale)
- Waist taper (mesh deform or bone scale)
- Breast presence (skin swap: flat → small → medium → large)

### 2. Face

**Levels**: 3 (angular, balanced, soft)  
**Driven by**: femPercent (0–40 angular, 41–60 balanced, 61–100 soft)  
**Visual changes**:

- Jaw shape (skin swap or mesh deform)
- Brow thickness (skin swap)
- Lip fullness (skin swap)
- Cheekbone definition (mesh deform)

### 3. Makeup

**Levels**: 3 (none, subtle, full)  
**Driven by**: femPercent (0–50 none, 51–75 subtle, 76–100 full)  
**Visual changes**:

- Eye shadow (skin swap: attachment overlay)
- Lip color (skin swap: tinted attachment)
- Blush (skin swap: cheek overlay)

### 4. Hair

**Levels**: Determined by wardrobe item equipped  
**Driven by**: Wardrobe slot `head`  
**Note**: Hair is a wardrobe item, not a score-driven trait. However, hair physics chains are always active.

### 5. Breast Size

**Levels**: 4 (flat, small, medium, large)  
**Driven by**: femPercent (0–40 flat, 41–60 small, 61–80 medium, 81–100 large)  
**Visual changes**:

- Skin swap in `torso` slot
- Different mesh attachments with varying volume

## Implementation Strategy

### Skins vs. Mesh Deforms

- **Skins**: Used for discrete swaps (breast size, jaw shape, makeup overlays)
- **Mesh deforms**: Used for continuous adjustments (waist taper, shoulder width) via bone scaling
- **Bone scaling**: Used for proportional changes (hip width, shoulder breadth)

### Trait Resolution

The `CharacterRig` adapter resolves the presentation score to a trait set:

```typescript
interface CharacterTraits {
  silhouette: 'masc' | 'andro-masc' | 'andro-fem' | 'fem';
  face: 'angular' | 'balanced' | 'soft';
  makeup: 'none' | 'subtle' | 'full';
  breast: 'flat' | 'small' | 'medium' | 'large';
}

function resolveTraits(femPercent: number): CharacterTraits {
  return {
    silhouette:
      femPercent < 34
        ? 'masc'
        : femPercent < 50
          ? 'andro-masc'
          : femPercent < 67
            ? 'andro-fem'
            : 'fem',
    face: femPercent < 41 ? 'angular' : femPercent < 61 ? 'balanced' : 'soft',
    makeup: femPercent < 51 ? 'none' : femPercent < 76 ? 'subtle' : 'full',
    breast:
      femPercent < 41
        ? 'flat'
        : femPercent < 61
          ? 'small'
          : femPercent < 81
            ? 'medium'
            : 'large',
  };
}
```

### Skin Naming Convention

Skins combine trait values with wardrobe items:

- `body-masc-flat` — masculine body, flat chest
- `body-fem-medium` — feminine body, medium breast
- `face-angular` — angular jaw/brows
- `makeup-subtle` — subtle eye shadow and lip tint
- `outfit-tunic-linen` — linen tunic wardrobe item

The active skin is a composite: the rig resolves the current trait set + wardrobe items to a skin name. If the exact combination doesn't exist, it falls back to the closest match (e.g., `body-masc-flat` + `face-soft` + `outfit-tunic-linen` → skin `masc-flat_soft_tunic-linen`).

### Fallback Strategy

Not every trait combination needs a unique skin. The rig uses:

1. **Base body skins**: 4 (masc-flat, masc-small, fem-medium, fem-large)
2. **Face overlays**: 3 (angular, balanced, soft) as separate slots
3. **Makeup overlays**: 3 (none, subtle, full) as separate slots
4. **Wardrobe items**: Each item is a skin that swaps attachments in its slot

This modular approach reduces the skin count from exponential to additive.

## Score Mapping

The existing `getPresentation(state)` function returns `{ mascPercent, femPercent }`. The `CharacterRig` adapter calls `resolveTraits(femPercent)` on each sync and applies the resulting skin/transform changes.

### Debug Integration

The debug overlay's `debugScoreShift` modifies the effective femPercent:

```typescript
const effectiveFemPercent = clamp(femPercent + debugScoreShift, 0, 100);
const traits = resolveTraits(effectiveFemPercent);
```

This allows live preview of trait extremes in debug mode.

## Wardrobe Interaction

Wardrobe items are independent of traits, but some items have **requirements**:

- `vestment-gold` requires `femPercent >= 60`
- `boots-pilgrim` requires `mascPercent >= 60`

These requirements are checked before equipping. Once equipped, the wardrobe item's skin is applied regardless of current traits (debug mode can bypass requirements).

### Coverage Rules

Undergarments are hidden when outer layers are equipped:

- `underUpper` hidden when `upperBody` is equipped
- `underLower` hidden when `lowerBody` is equipped

The rig implements this by setting the undergarment slot's attachment to `null` when the outer slot is active.

## Animation Considerations

Traits affect animation indirectly:

- **Breast size**: Physics chains on breast bones for secondary motion (jiggle)
- **Silhouette**: Walk cycle hip sway is more pronounced for feminine silhouettes
- **Makeup**: No animation impact, purely visual

The animation system does not need to know about traits; it plays the same animations regardless. Trait changes are visual swaps, not animation changes.
