/**
 * Generates the Phase 3 hero rig fixture for integration testing and gameplay.
 *
 * Creates:
 *   public/rig/character/hero.json  — skeleton JSON (4.3)
 *   public/rig/character/hero.atlas — atlas text pointing to hero.png
 *   public/rig/character/hero.png   — RGBA texture with body + wardrobe regions
 *
 * The fixture exercises the trait model:
 *   - 4 body skins (masc, andro-masc, andro-fem, fem) for silhouette swaps
 *   - 3 face skins (angular, balanced, soft)
 *   - 3 makeup skins (none, subtle, full)
 *   - All wardrobe items as attachments in the default skin (swapped at runtime)
 *   - hair physics chain
 *   - idle, run, jump, fall animations
 *
 * Run: node scripts/generate-hero-rig.js
 */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const outDir = path.resolve(__dirname, '..', 'public', 'rig', 'character');
fs.mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------------------
// Atlas layout: pack every attachment region into a single 1024×1024 PNG.
// Each character part occupies a named rectangle.
// Grid: 8 columns × 8 rows = 64 slots, each 128×128
// ---------------------------------------------------------------------------
const ATLAS_SIZE = 1024;
const CELL_SIZE = 128;

function cell(col, row) {
  return {
    x: col * CELL_SIZE,
    y: row * CELL_SIZE,
    width: CELL_SIZE,
    height: CELL_SIZE,
  };
}

// Body types (4 silhouettes)
const BODY_MASC = cell(0, 0);
const BODY_ANDRO_MASC = cell(1, 0);
const BODY_ANDRO_FEM = cell(2, 0);
const BODY_FEM = cell(3, 0);

// Face types (3)
const FACE_ANGULAR = cell(4, 0);
const FACE_BALANCED = cell(5, 0);
const FACE_SOFT = cell(6, 0);

// Makeup (3)
const MAKEUP_NONE = cell(7, 0); // empty/transparent
const MAKEUP_SUBTLE = cell(0, 1);
const MAKEUP_FULL = cell(1, 1);

// Hair (2 styles × 2 layers = 4)
const HAIR_SHORT = cell(2, 1);
const HAIR_LONG_BACK = cell(3, 1);
const HAIR_LONG_FRONT = cell(4, 1);

// Base bodies (2 skin tones)
const BODY_BASE = cell(5, 1);
const BODY_UMBER = cell(6, 1);

// Upper body garments (5)
const CHEMISE_LINEN = cell(7, 1);
const SHIFT_ROSE = cell(0, 2);
const TUNIC_LINEN = cell(1, 2);
const VESTMENT_GOLD = cell(2, 2);
const VESTMENT_CELESTIAL = cell(3, 2);

// Lower body garments (4)
const TROUSERS_WOOL = cell(4, 2);
const TROUSERS_SLATE = cell(5, 2);
const DRAWERS_LINEN = cell(6, 2);
const HOSE_WOOL = cell(7, 2);

// Shoes (4)
const SANDALS_STRAW = cell(0, 3);
const BOOTS_PILGRIM = cell(1, 3);
const BOOTS_AURORA = cell(2, 3);

// Accessories (6)
const CAPE_ROSE = cell(3, 3);
const CIRCLET_GOLD = cell(4, 3);
const GLOVES_LINEN = cell(5, 3);
const CROWN_STARLIGHT = cell(6, 3);
const MANTLE_AURORA = cell(7, 3);

const REGIONS = {
  // Body types
  'body-masc': BODY_MASC,
  'body-andro-masc': BODY_ANDRO_MASC,
  'body-andro-fem': BODY_ANDRO_FEM,
  'body-fem': BODY_FEM,
  // Face types
  'face-angular': FACE_ANGULAR,
  'face-balanced': FACE_BALANCED,
  'face-soft': FACE_SOFT,
  // Makeup
  'makeup-none': MAKEUP_NONE,
  'makeup-subtle': MAKEUP_SUBTLE,
  'makeup-full': MAKEUP_FULL,
  // Hair
  'hair-short': HAIR_SHORT,
  'hair-long-back': HAIR_LONG_BACK,
  'hair-long-front': HAIR_LONG_FRONT,
  // Base bodies
  'body-base': BODY_BASE,
  'body-umber': BODY_UMBER,
  // Upper body
  'chemise-linen': CHEMISE_LINEN,
  'shift-rose': SHIFT_ROSE,
  'tunic-linen': TUNIC_LINEN,
  'vestment-gold': VESTMENT_GOLD,
  'vestment-celestial': VESTMENT_CELESTIAL,
  // Lower body
  'trousers-wool': TROUSERS_WOOL,
  'trousers-slate': TROUSERS_SLATE,
  'drawers-linen': DRAWERS_LINEN,
  'hose-wool': HOSE_WOOL,
  // Shoes
  'sandals-straw': SANDALS_STRAW,
  'boots-pilgrim': BOOTS_PILGRIM,
  'boots-aurora': BOOTS_AURORA,
  // Accessories
  'cape-rose': CAPE_ROSE,
  'circlet-gold': CIRCLET_GOLD,
  'gloves-linen': GLOVES_LINEN,
  'crown-starlight': CROWN_STARLIGHT,
  'mantle-aurora': MANTLE_AURORA,
};

const png = new PNG({ width: ATLAS_SIZE, height: ATLAS_SIZE });
// Transparent base
for (let i = 0; i < png.data.length; i += 4) {
  png.data[i] = 0;
  png.data[i + 1] = 0;
  png.data[i + 2] = 0;
  png.data[i + 3] = 0;
}

function setPixel(x, y, r, g, b, a = 0xff) {
  if (x < 0 || y < 0 || x >= ATLAS_SIZE || y >= ATLAS_SIZE) return;
  const idx = (y * ATLAS_SIZE + x) * 4;
  png.data[idx] = r;
  png.data[idx + 1] = g;
  png.data[idx + 2] = b;
  png.data[idx + 3] = a;
}

function fillRect(rect, r, g, b) {
  for (let y = rect.y; y < rect.y + rect.height; y++) {
    for (let x = rect.x; x < rect.x + rect.width; x++) {
      setPixel(x, y, r, g, b);
    }
  }
}

function outlineRect(rect, r, g, b) {
  for (let x = rect.x; x < rect.x + rect.width; x++) {
    setPixel(x, rect.y, r, g, b);
    setPixel(x, rect.y + rect.height - 1, r, g, b);
  }
  for (let y = rect.y; y < rect.y + rect.height; y++) {
    setPixel(rect.x, y, r, g, b);
    setPixel(rect.x + rect.width - 1, y, r, g, b);
  }
}

// Body types — 4 silhouettes with distinct colors
fillRect(BODY_MASC, 0xe8, 0xb4, 0x8f); // warm skin
outlineRect(BODY_MASC, 0x5a, 0x33, 0x48); // plum outline
fillRect(BODY_ANDRO_MASC, 0xe5, 0xb0, 0x8c); // slightly cooler
outlineRect(BODY_ANDRO_MASC, 0x5a, 0x33, 0x48);
fillRect(BODY_ANDRO_FEM, 0xea, 0xb8, 0x92); // slightly warmer
outlineRect(BODY_ANDRO_FEM, 0x5a, 0x33, 0x48);
fillRect(BODY_FEM, 0xec, 0xbc, 0x94); // warmest
outlineRect(BODY_FEM, 0x5a, 0x33, 0x48);

// Face types — 3 shapes with distinct features (placeholder: different tints)
fillRect(FACE_ANGULAR, 0xd0, 0xa0, 0x80); // angular jaw hint
outlineRect(FACE_ANGULAR, 0x5a, 0x33, 0x48);
fillRect(FACE_BALANCED, 0xd8, 0xa8, 0x88); // balanced
outlineRect(FACE_BALANCED, 0x5a, 0x33, 0x48);
fillRect(FACE_SOFT, 0xe0, 0xb0, 0x90); // soft jaw
outlineRect(FACE_SOFT, 0x5a, 0x33, 0x48);

// Makeup — 3 levels
// MAKEUP_NONE is transparent (no attachment shown)
fillRect(MAKEUP_SUBTLE, 0xf0, 0xc0, 0xd0); // subtle pink tint
outlineRect(MAKEUP_SUBTLE, 0x80, 0x40, 0x60);
fillRect(MAKEUP_FULL, 0xe0, 0x80, 0xa0); // full makeup, stronger color
outlineRect(MAKEUP_FULL, 0x60, 0x20, 0x40);

// Hair styles
fillRect(HAIR_SHORT, 0x3a, 0x24, 0x44); // deep plum
outlineRect(HAIR_SHORT, 0x1a, 0x0c, 0x22);
fillRect(HAIR_LONG_BACK, 0xc9, 0xa0, 0x4a); // gold
outlineRect(HAIR_LONG_BACK, 0x5a, 0x4a, 0x26);
fillRect(HAIR_LONG_FRONT, 0xc9, 0xa0, 0x4a);
outlineRect(HAIR_LONG_FRONT, 0x5a, 0x4a, 0x26);

// Base bodies (skin tones)
fillRect(BODY_BASE, 0xe8, 0xb4, 0x8f); // warm
outlineRect(BODY_BASE, 0x5a, 0x33, 0x48);
fillRect(BODY_UMBER, 0x8b, 0x6f, 0x47); // umber
outlineRect(BODY_UMBER, 0x3a, 0x2f, 0x1f);

// Upper body garments — distinct colors
fillRect(CHEMISE_LINEN, 0xf0, 0xe8, 0xd8); // light linen
outlineRect(CHEMISE_LINEN, 0x6a, 0x5a, 0x46);
fillRect(SHIFT_ROSE, 0xe8, 0xb0, 0xc0); // rose pink
outlineRect(SHIFT_ROSE, 0x7a, 0x4a, 0x5a);
fillRect(TUNIC_LINEN, 0xef, 0xe2, 0xc7); // parchment
outlineRect(TUNIC_LINEN, 0x5a, 0x4a, 0x66);
fillRect(VESTMENT_GOLD, 0xf0, 0xd0, 0x70); // gold
outlineRect(VESTMENT_GOLD, 0x6a, 0x5a, 0x26);
fillRect(VESTMENT_CELESTIAL, 0xa0, 0xc0, 0xe0); // celestial blue
outlineRect(VESTMENT_CELESTIAL, 0x4a, 0x5a, 0x6a);

// Lower body garments
fillRect(TROUSERS_WOOL, 0x6b, 0x72, 0x86); // slate
outlineRect(TROUSERS_WOOL, 0x3a, 0x3f, 0x4f);
fillRect(TROUSERS_SLATE, 0x5a, 0x62, 0x76); // darker slate
outlineRect(TROUSERS_SLATE, 0x2a, 0x2f, 0x3f);
fillRect(DRAWERS_LINEN, 0xe8, 0xe0, 0xd0); // light drawers
outlineRect(DRAWERS_LINEN, 0x6a, 0x5a, 0x46);
fillRect(HOSE_WOOL, 0x7a, 0x6a, 0x5a); // brown hose
outlineRect(HOSE_WOOL, 0x3a, 0x2f, 0x26);

// Shoes
fillRect(SANDALS_STRAW, 0xd6, 0xb0, 0x6f); // straw gold
outlineRect(SANDALS_STRAW, 0x5a, 0x4a, 0x46);
fillRect(BOOTS_PILGRIM, 0x5a, 0x4a, 0x3a); // dark brown
outlineRect(BOOTS_PILGRIM, 0x2a, 0x1f, 0x16);
fillRect(BOOTS_AURORA, 0xb0, 0xd0, 0xe0); // aurora blue
outlineRect(BOOTS_AURORA, 0x4a, 0x5a, 0x6a);

// Accessories
fillRect(CAPE_ROSE, 0xd0, 0x90, 0xa0); // rose cape
outlineRect(CAPE_ROSE, 0x6a, 0x4a, 0x5a);
fillRect(CIRCLET_GOLD, 0xe0, 0xc0, 0x60); // gold circlet
outlineRect(CIRCLET_GOLD, 0x6a, 0x5a, 0x26);
fillRect(GLOVES_LINEN, 0xe0, 0xd8, 0xc8); // linen gloves
outlineRect(GLOVES_LINEN, 0x6a, 0x5a, 0x46);
fillRect(CROWN_STARLIGHT, 0xd0, 0xe0, 0xf0); // starlight crown
outlineRect(CROWN_STARLIGHT, 0x5a, 0x6a, 0x7a);
fillRect(MANTLE_AURORA, 0xa0, 0xe0, 0xc0); // aurora mantle green
outlineRect(MANTLE_AURORA, 0x4a, 0x6a, 0x5a);

// Hair
fillRect(HAIR_SHORT, 0x3a, 0x24, 0x44); // deep plum
outlineRect(HAIR_SHORT, 0x1a, 0x0c, 0x22);
fillRect(HAIR_LONG_BACK, 0xc9, 0xa0, 0x4a); // gold
outlineRect(HAIR_LONG_BACK, 0x5a, 0x4a, 0x26);
fillRect(HAIR_LONG_FRONT, 0xc9, 0xa0, 0x4a);
outlineRect(HAIR_LONG_FRONT, 0x5a, 0x4a, 0x26);

const pngBuffer = PNG.sync.write(png);
fs.writeFileSync(path.join(outDir, 'hero.png'), pngBuffer);

// ---------------------------------------------------------------------------
// Atlas text
// ---------------------------------------------------------------------------
const regionEntries = Object.entries(REGIONS)
  .map(
    ([name, rect]) =>
      `${name}\n  bounds: ${rect.x},${rect.y},${rect.width},${rect.height}`
  )
  .join('\n');

const atlasText = [
  'hero.png',
  `size: ${ATLAS_SIZE},${ATLAS_SIZE}`,
  'format: RGBA8888',
  'filter: Linear,Linear',
  'repeat: none',
  regionEntries,
  '',
].join('\n');

fs.writeFileSync(path.join(outDir, 'hero.atlas'), atlasText);

// ---------------------------------------------------------------------------
// Skeleton JSON (4.3).
//
// Default skin holds every wardrobe attachment (so they're reachable from the
// default attachment list). Named skins override only the body slot for trait
// swaps. Wardrobe items are applied at runtime via pose.attachment[slotIndex].
// ---------------------------------------------------------------------------
const skeleton = {
  skeleton: { hash: 'hero', spine: '4.3.0', width: 80, height: 120 },
  bones: [
    { name: 'root' },
    { name: 'hip', parent: 'root', x: 0, y: 14, length: 18, rotation: 90 },
    { name: 'torso', parent: 'hip', x: 18, y: 0, length: 24 },
    { name: 'chest', parent: 'torso', x: 24, y: 0, length: 20 },
    { name: 'neck', parent: 'chest', x: 20, y: 0, length: 10 },
    { name: 'head', parent: 'neck', x: 10, y: 0, length: 14 },
    { name: 'hairRoot', parent: 'head', x: 0, y: 12, length: 6, rotation: 90 },
    {
      name: 'hairChain1',
      parent: 'hairRoot',
      x: 6,
      y: 0,
      length: 8,
      rotation: 0,
    },
    {
      name: 'hairChain2',
      parent: 'hairChain1',
      x: 8,
      y: 0,
      length: 8,
      rotation: 0,
    },
    {
      name: 'hairChain3',
      parent: 'hairChain2',
      x: 8,
      y: 0,
      length: 8,
      rotation: 0,
    },
    {
      name: 'shoulderL',
      parent: 'chest',
      x: 0,
      y: 8,
      length: 10,
      rotation: 170,
    },
    {
      name: 'upperArmL',
      parent: 'shoulderL',
      x: 10,
      y: 0,
      length: 18,
      rotation: 0,
    },
    {
      name: 'forearmL',
      parent: 'upperArmL',
      x: 18,
      y: 0,
      length: 16,
      rotation: 0,
    },
    { name: 'handL', parent: 'forearmL', x: 16, y: 0, length: 8 },
    {
      name: 'shoulderR',
      parent: 'chest',
      x: 0,
      y: -8,
      length: 10,
      rotation: -170,
    },
    {
      name: 'upperArmR',
      parent: 'shoulderR',
      x: 10,
      y: 0,
      length: 18,
      rotation: 0,
    },
    {
      name: 'forearmR',
      parent: 'upperArmR',
      x: 18,
      y: 0,
      length: 16,
      rotation: 0,
    },
    { name: 'handR', parent: 'forearmR', x: 16, y: 0, length: 8 },
    {
      name: 'thighL',
      parent: 'hip',
      x: 0,
      y: 6,
      length: 22,
      rotation: -95,
    },
    { name: 'calfL', parent: 'thighL', x: 22, y: 0, length: 20, rotation: 0 },
    { name: 'footL', parent: 'calfL', x: 20, y: 0, length: 10 },
    {
      name: 'thighR',
      parent: 'hip',
      x: 0,
      y: -6,
      length: 22,
      rotation: 95,
    },
    { name: 'calfR', parent: 'thighR', x: 22, y: 0, length: 20, rotation: 0 },
    { name: 'footR', parent: 'calfR', x: 20, y: 0, length: 10 },
  ],
  slots: [
    // Draw order from back to front
    { name: 'accessoryBack', bone: 'chest' }, // cape/mantle behind body
    { name: 'hairBack', bone: 'head' }, // long hair behind head
    { name: 'body', bone: 'torso', attachment: 'body-masc' }, // base body
    { name: 'lowerBody', bone: 'hip' }, // trousers/skirt
    { name: 'shoes', bone: 'footL' }, // footwear
    { name: 'upperBody', bone: 'chest' }, // tunic/vestment
    { name: 'accessoryHands', bone: 'handL' }, // gloves
    { name: 'hairFront', bone: 'head' }, // hair bangs/fringe
    { name: 'face', bone: 'head' }, // face overlay (jaw shape, etc)
    { name: 'makeup', bone: 'head' }, // makeup overlay
    { name: 'accessoryHead', bone: 'head' }, // circlet/crown (frontmost)
  ],
  skins: [
    {
      name: 'default',
      attachments: {
        // Body types (4 silhouettes)
        body: {
          'body-masc': {
            type: 'region',
            path: 'body-masc',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'body-andro-masc': {
            type: 'region',
            path: 'body-andro-masc',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'body-andro-fem': {
            type: 'region',
            path: 'body-andro-fem',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'body-fem': {
            type: 'region',
            path: 'body-fem',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'body-base': {
            type: 'region',
            path: 'body-base',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'body-umber': {
            type: 'region',
            path: 'body-umber',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Face types (3)
        face: {
          'face-angular': {
            type: 'region',
            path: 'face-angular',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'face-balanced': {
            type: 'region',
            path: 'face-balanced',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'face-soft': {
            type: 'region',
            path: 'face-soft',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Makeup (3)
        makeup: {
          'makeup-subtle': {
            type: 'region',
            path: 'makeup-subtle',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'makeup-full': {
            type: 'region',
            path: 'makeup-full',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Hair (2 styles)
        hairBack: {
          'hair-long-back': {
            type: 'region',
            path: 'hair-long-back',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        hairFront: {
          'hair-short': {
            type: 'region',
            path: 'hair-short',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'hair-long-front': {
            type: 'region',
            path: 'hair-long-front',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Upper body garments (5)
        upperBody: {
          'chemise-linen': {
            type: 'region',
            path: 'chemise-linen',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'shift-rose': {
            type: 'region',
            path: 'shift-rose',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'tunic-linen': {
            type: 'region',
            path: 'tunic-linen',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'vestment-gold': {
            type: 'region',
            path: 'vestment-gold',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'vestment-celestial': {
            type: 'region',
            path: 'vestment-celestial',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Lower body garments (4)
        lowerBody: {
          'trousers-wool': {
            type: 'region',
            path: 'trousers-wool',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'trousers-slate': {
            type: 'region',
            path: 'trousers-slate',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'drawers-linen': {
            type: 'region',
            path: 'drawers-linen',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'hose-wool': {
            type: 'region',
            path: 'hose-wool',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Shoes (3)
        shoes: {
          'sandals-straw': {
            type: 'region',
            path: 'sandals-straw',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'boots-pilgrim': {
            type: 'region',
            path: 'boots-pilgrim',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'boots-aurora': {
            type: 'region',
            path: 'boots-aurora',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        // Accessories (5)
        accessoryBack: {
          'cape-rose': {
            type: 'region',
            path: 'cape-rose',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'mantle-aurora': {
            type: 'region',
            path: 'mantle-aurora',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        accessoryHead: {
          'circlet-gold': {
            type: 'region',
            path: 'circlet-gold',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
          'crown-starlight': {
            type: 'region',
            path: 'crown-starlight',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
        accessoryHands: {
          'gloves-linen': {
            type: 'region',
            path: 'gloves-linen',
            width: 128,
            height: 128,
            x: 64,
            y: 64,
          },
        },
      },
    },
  ],
  events: {
    footstep: { int: 0, float: 0, string: null },
  },
  animations: {
    idle: {
      bones: {
        torso: {
          translate: [
            { time: 0, x: 0, y: 0 },
            { time: 1, x: 0, y: 1.2 },
            { time: 2, x: 0, y: 0 },
          ],
        },
        chest: {
          rotate: [
            { time: 0, value: 0 },
            { time: 1, value: 0.8 },
            { time: 2, value: 0 },
          ],
        },
        head: {
          rotate: [
            { time: 0, value: 0 },
            { time: 1, value: -0.6 },
            { time: 2, value: 0 },
          ],
        },
      },
    },
    run: {
      bones: {
        hip: {
          translate: [
            { time: 0, x: 0, y: 0 },
            { time: 0.15, x: 0, y: 2.4 },
            { time: 0.3, x: 0, y: 0 },
            { time: 0.45, x: 0, y: 2.4 },
            { time: 0.6, x: 0, y: 0 },
          ],
          rotate: [
            { time: 0, value: -4 },
            { time: 0.3, value: 4 },
            { time: 0.6, value: -4 },
          ],
        },
        thighL: {
          rotate: [
            { time: 0, value: -25 },
            { time: 0.3, value: 25 },
            { time: 0.6, value: -25 },
          ],
        },
        thighR: {
          rotate: [
            { time: 0, value: 25 },
            { time: 0.3, value: -25 },
            { time: 0.6, value: 25 },
          ],
        },
        calfL: {
          rotate: [
            { time: 0, value: 15 },
            { time: 0.3, value: -10 },
            { time: 0.6, value: 15 },
          ],
        },
        calfR: {
          rotate: [
            { time: 0, value: -10 },
            { time: 0.3, value: 15 },
            { time: 0.6, value: -10 },
          ],
        },
        upperArmL: {
          rotate: [
            { time: 0, value: 20 },
            { time: 0.3, value: -20 },
            { time: 0.6, value: 20 },
          ],
        },
        upperArmR: {
          rotate: [
            { time: 0, value: -20 },
            { time: 0.3, value: 20 },
            { time: 0.6, value: -20 },
          ],
        },
      },
      events: [
        { time: 0, name: 'footstep' },
        { time: 0.3, name: 'footstep' },
      ],
    },
    jump: {
      bones: {
        hip: {
          translate: [
            { time: 0, x: 0, y: 0 },
            { time: 0.15, x: 0, y: 8 },
            { time: 0.3, x: 0, y: 0 },
          ],
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: -8 },
            { time: 0.3, value: 0 },
          ],
        },
        thighL: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: -45 },
            { time: 0.3, value: 0 },
          ],
        },
        thighR: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: -45 },
            { time: 0.3, value: 0 },
          ],
        },
        calfL: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: 60 },
            { time: 0.3, value: 0 },
          ],
        },
        calfR: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: 60 },
            { time: 0.3, value: 0 },
          ],
        },
        upperArmL: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: 90 },
            { time: 0.3, value: 0 },
          ],
        },
        upperArmR: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.15, value: -90 },
            { time: 0.3, value: 0 },
          ],
        },
      },
    },
    fall: {
      bones: {
        hip: {
          translate: [
            { time: 0, x: 0, y: 0 },
            { time: 0.5, x: 0, y: -12 },
          ],
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: 5 },
          ],
        },
        thighL: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: -20 },
          ],
        },
        thighR: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: 20 },
          ],
        },
        calfL: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: 30 },
          ],
        },
        calfR: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: -30 },
          ],
        },
        upperArmL: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: 45 },
          ],
        },
        upperArmR: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: -45 },
          ],
        },
      },
    },
  },
  constraints: [
    {
      type: 'physics',
      name: 'hair-sway',
      bone: 'hairRoot',
      rotate: 1,
      inertia: 0.5,
      strength: 100,
      damping: 0.85,
      gravity: 15,
    },
  ],
};

fs.writeFileSync(
  path.join(outDir, 'hero.json'),
  JSON.stringify(skeleton, null, 2)
);

console.log('Hero fixture written to public/rig/character/');
console.log(`  hero.png   (${pngBuffer.length} bytes)`);
console.log(`  hero.atlas (${atlasText.length} bytes)`);
console.log(`  hero.json  (${JSON.stringify(skeleton).length} bytes)`);
