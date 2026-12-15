/**
 * Generates the Phase 2 hero rig fixture for integration testing and gameplay.
 *
 * Creates:
 *   public/rig/character/hero.json  — skeleton JSON (4.3)
 *   public/rig/character/hero.atlas — atlas text pointing to hero.png
 *   public/rig/character/hero.png   — RGBA texture with body + wardrobe regions
 *
 * The fixture exercises the trait model:
 *   - 2 body skins (masc, fem) for silhouette swaps
 *   - wardrobe items as attachments in the default skin (swapped at runtime)
 *   - hair physics chain
 *   - idle + run animations
 *
 * Run: node scripts/generate-hero-rig.js
 */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const outDir = path.resolve(__dirname, '..', 'public', 'rig', 'character');
fs.mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------------------
// Atlas layout: pack every attachment region into a single 512×512 PNG.
// Each character part occupies a named rectangle.
// ---------------------------------------------------------------------------
const ATLAS_SIZE = 512;
const BODY_MASC = { x: 0, y: 0, width: 80, height: 120 };
const BODY_FEM = { x: 80, y: 0, width: 80, height: 120 };
const TUNIC_LINEN = { x: 160, y: 0, width: 80, height: 120 };
const TROUSERS_WOOL = { x: 240, y: 0, width: 80, height: 120 };
const SANDALS_STRAW = { x: 320, y: 0, width: 80, height: 120 };
const HAIR_SHORT = { x: 400, y: 0, width: 80, height: 120 };
const HAIR_LONG_BACK = { x: 0, y: 120, width: 80, height: 120 };
const HAIR_LONG_FRONT = { x: 80, y: 120, width: 80, height: 120 };

const REGIONS = {
  'body-masc': BODY_MASC,
  'body-fem': BODY_FEM,
  'tunic-linen': TUNIC_LINEN,
  'trousers-wool': TROUSERS_WOOL,
  'sandals-straw': SANDALS_STRAW,
  'hair-short': HAIR_SHORT,
  'hair-long-back': HAIR_LONG_BACK,
  'hair-long-front': HAIR_LONG_FRONT,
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

// Body silhouettes — simple placeholder shapes.
// Masc: narrower hips, wider shoulders
fillRect(BODY_MASC, 0xe8, 0xb4, 0x8f); // warm skin
outlineRect(BODY_MASC, 0x5a, 0x33, 0x48); // plum outline
// Fem: wider hips, softer torso
fillRect(BODY_FEM, 0xe8, 0xb4, 0x8f);
outlineRect(BODY_FEM, 0x5a, 0x33, 0x48);

// Garments — distinct colours so swapping is visually obvious.
fillRect(TUNIC_LINEN, 0xef, 0xe2, 0xc7); // parchment
outlineRect(TUNIC_LINEN, 0x5a, 0x4a, 0x66);
fillRect(TROUSERS_WOOL, 0x6b, 0x72, 0x86); // slate
outlineRect(TROUSERS_WOOL, 0x3a, 0x3f, 0x4f);
fillRect(SANDALS_STRAW, 0xd6, 0xb0, 0x6f); // straw gold
outlineRect(SANDALS_STRAW, 0x5a, 0x4a, 0x46);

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
    { name: 'hairBack', bone: 'head' },
    { name: 'body', bone: 'torso', attachment: 'body-masc' },
    { name: 'lowerBody', bone: 'hip' },
    { name: 'shoes', bone: 'footL' },
    { name: 'upperBody', bone: 'chest' },
    { name: 'hairFront', bone: 'head' },
  ],
  skins: [
    {
      name: 'default',
      attachments: {
        body: {
          'body-masc': {
            type: 'region',
            path: 'body-masc',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
          'body-fem': {
            type: 'region',
            path: 'body-fem',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
        },
        hairBack: {
          'hair-long-back': {
            type: 'region',
            path: 'hair-long-back',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
        },
        upperBody: {
          'tunic-linen': {
            type: 'region',
            path: 'tunic-linen',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
        },
        lowerBody: {
          'trousers-wool': {
            type: 'region',
            path: 'trousers-wool',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
        },
        shoes: {
          'sandals-straw': {
            type: 'region',
            path: 'sandals-straw',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
        },
        hairFront: {
          'hair-short': {
            type: 'region',
            path: 'hair-short',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
          'hair-long-front': {
            type: 'region',
            path: 'hair-long-front',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
          },
        },
      },
    },
    {
      name: 'trait-fem',
      attachments: {
        body: {
          'body-fem': {
            type: 'region',
            path: 'body-fem',
            width: 80,
            height: 120,
            x: 40,
            y: 60,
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
