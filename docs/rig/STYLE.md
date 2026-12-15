# Character Art Style Sheet

## Art Direction

**Style**: Storybook ink & wash with soft cel shading  
**Mood**: Hand-painted illustration, detailed but not photorealistic  
**Reference**: Classic children's book illustrations, watercolor textures, expressive character design

## Proportions

- **Head ratio**: 5.5–6 head heights (teen/young adult proportion)
- **Current art**: ~3 head chibi (to be replaced)
- **Target**: More realistic proportions while maintaining stylized appeal

## Line Work

- **Line color**: Dark plum (#5a3348 or similar)
- **Line weight**: Tapered ink lines
  - Thick (2.5–3px) at silhouette edges and major forms
  - Medium (1.5–2px) at secondary forms
  - Thin (0.8–1.2px) at details and tapering extremities
- **Line quality**: Slightly organic, not perfectly uniform

## Color Palette

### Primary Palette

- **Indigo**: Deep blues for shadows, hair, accents
- **Plum**: Warm purples for lines, shadows, hair
- **Gold**: Warm yellows for highlights, trim, hair
- **Parchment**: Warm off-whites for skin, fabric base
- **Rose**: Soft pinks for blush, lips, accents

### Usage

- **Skin**: Parchment base with rose blush on cheeks/lips
- **Hair**: Indigo/plum/gold variations
- **Clothing**: Parchment/gold base with indigo/plum shadows
- **Lines**: Plum for warmth, not harsh black

## Shading

- **Value levels**: 2–3 values (base, shadow, highlight)
- **Light source**: Single top-left key light
- **Shadow style**: Soft cel shading with slight gradient bleed
- **Shadow color**: Shifted toward plum/indigo, not pure black
- **Highlight style**: Subtle, not blown out

## Detail Level

### High Detail Areas

- **Faces**: Expressive eyes, defined lips, visible brows, subtle makeup
- **Hair**: Layered strands, flow direction, highlights
- **Hands**: Visible fingers, natural poses
- **Garments**: Layered construction, visible seams, fabric drape

### Medium Detail Areas

- **Torso**: Subtle muscle/fat definition based on trait
- **Legs**: Knee definition, calf shape
- **Accessories**: Visible texture/pattern

### Low Detail Areas

- **Background elements**: Simplified forms
- **Distant objects**: Minimal detail

## Character Design Principles

1. **Readability**: Silhouette must be clear at gameplay scale
2. **Expression**: Face and pose convey personality
3. **Consistency**: Same character across all wardrobe combinations
4. **Gender expression**: Clear masc/andro/fem visual language
5. **Wardrobe integration**: Clothing feels layered, not pasted on

## Wardrobe Construction

- **Layering**: Undergarments → base garments → outer layers → accessories
- **Drape**: Fabric follows body form, not rigid
- **Weight**: Heavier fabrics (wool, vestments) drape differently than light (linen, chemise)
- **Coverage**: Outer layers hide undergarments in presentation, but both exist in rig

## Animation Considerations

- **Secondary motion**: Hair, capes, skirts have physics chains
- **Stretch/squash**: Subtle on jump/land (not cartoonish)
- **Walk cycle**: Natural weight shift, arm swing
- **Idle**: Subtle breathing, weight shift
- **Attack**: Exaggerated but readable

## Examples

### Masculine Default

- Broad shoulders, narrow hips
- Flat chest, straight waist
- Square jaw, thick brows, no makeup
- Short hair or tied back

### Feminine Default (fem ≥ 67%)

- Soft shoulders, wide hips
- Visible breast, hourglass waist
- Soft jaw, arched brows, subtle makeup
- Long flowing hair

### Androgynous (fem 34–66%)

- Medium shoulders, moderate hips
- Small breast or flat, tapered waist
- Oval jaw, medium brows, minimal makeup
- Medium-length hair

## Technical Constraints

- **Scale**: Character renders at ~0.86× base scale in gameplay
- **Anchor**: Feet at bottom, origin between feet
- **Hitbox**: 32×42 px collider (separate from visual)
- **Atlas**: Multiple wardrobe items packed into single atlas page
- **Skins**: Each wardrobe item is a named skin
