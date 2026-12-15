/**
 * Generates minimal Rigby2D spike fixtures for integration testing.
 *
 * Creates:
 *   public/rig/spike/spike.json — minimal skeleton JSON (4.3)
 *   public/rig/spike/spike.atlas — atlas text pointing to spike.png
 *   public/rig/spike/spike.png — 128×128 RGBA texture with a test region
 *
 * Run: node scripts/generate-spike-rig.js
 */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const outDir = path.resolve(__dirname, '..', 'public', 'rig', 'spike');

fs.mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------------------
// 1. Generate a 128×128 RGBA PNG with a coloured rectangle as "body-warm"
// ---------------------------------------------------------------------------
const ATLAS_SIZE = 128;
const REGION = { x: 0, y: 0, width: 80, height: 104 };

const png = new PNG({ width: ATLAS_SIZE, height: ATLAS_SIZE });

// Fill entire canvas with transparent black
for (let i = 0; i < png.data.length; i += 4) {
  png.data[i] = 0;
  png.data[i + 1] = 0;
  png.data[i + 2] = 0;
  png.data[i + 3] = 0;
}

// Draw a simple body silhouette placeholder: warm skin tone (#e8b48f)
const skinR = 0xe8;
const skinG = 0xb4;
const skinB = 0x8f;
const skinA = 0xff;

function setPixel(x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= ATLAS_SIZE || y >= ATLAS_SIZE) return;
  const idx = (y * ATLAS_SIZE + x) * 4;
  png.data[idx] = r;
  png.data[idx + 1] = g;
  png.data[idx + 2] = b;
  png.data[idx + 3] = a;
}

// Head circle
const headCX = 40;
const headCY = 22;
const headRad = 14;
for (let y = 0; y < REGION.height; y++) {
  for (let x = 0; x < REGION.width; x++) {
    const dx = x - headCX;
    const dy = y - headCY;
    if (dx * dx + dy * dy <= headRad * headRad) {
      setPixel(x, y, skinR, skinG, skinB, skinA);
    }
  }
}

// Torso rectangle
for (let y = 38; y < 70; y++) {
  for (let x = 26; x < 54; x++) {
    setPixel(x, y, skinR, skinG, skinB, skinA);
  }
}

// Legs
for (let y = 70; y < 100; y++) {
  for (let x = 28; x < 38; x++) {
    setPixel(x, y, skinR, skinG, skinB, skinA);
  }
  for (let x = 42; x < 52; x++) {
    setPixel(x, y, skinR, skinG, skinB, skinA);
  }
}

// Outlines in dark plum (#5a3348)
const outR = 0x5a;
const outG = 0x33;
const outB = 0x48;

function outlinePixel(x, y) {
  setPixel(x, y, outR, outG, outB, skinA);
}

// Head outline
for (let angle = 0; angle < Math.PI * 2; angle += 0.02) {
  const x = Math.round(headCX + Math.cos(angle) * headRad);
  const y = Math.round(headCY + Math.sin(angle) * headRad);
  outlinePixel(x, y);
}

// Torso outline
for (let x = 26; x < 54; x++) {
  outlinePixel(x, 38);
  outlinePixel(x, 69);
}
for (let y = 38; y < 70; y++) {
  outlinePixel(26, y);
  outlinePixel(53, y);
}

const pngBuffer = PNG.sync.write(png);
fs.writeFileSync(path.join(outDir, 'spike.png'), pngBuffer);

// ---------------------------------------------------------------------------
// 2. Write atlas text
// ---------------------------------------------------------------------------
const atlasText = [
  'spike.png',
  `size: ${ATLAS_SIZE},${ATLAS_SIZE}`,
  'format: RGBA8888',
  'filter: Linear,Linear',
  'repeat: none',
  'body-warm',
  `  bounds: ${REGION.x},${REGION.y},${REGION.width},${REGION.height}`,
  'body-cool',
  `  bounds: ${REGION.x},${REGION.y},${REGION.width},${REGION.height}`,
  '',
].join('\n');

fs.writeFileSync(path.join(outDir, 'spike.atlas'), atlasText);

// ---------------------------------------------------------------------------
// 3. Write skeleton JSON (format 4.3)
// ---------------------------------------------------------------------------
// The JSON format uses a flat structure matching the reader's expectations:
// - skins[0] is always "default"; its attachments go onto slots directly
// - Named skins use the same "attachments" map format
const skeleton = {
  skeleton: { hash: 'spike', spine: '4.3.0', width: 80, height: 104 },
  bones: [
    { name: 'root' },
    { name: 'hip', parent: 'root', x: 0, y: 10, length: 20, rotation: 90 },
    { name: 'torso', parent: 'hip', x: 20, y: 0, length: 30 },
    { name: 'head', parent: 'torso', x: 30, y: 0, length: 15 },
    { name: 'hairRoot', parent: 'head', x: 0, y: 14, length: 8, rotation: 90 },
    { name: 'hairChain1', parent: 'hairRoot', x: 8, y: 0, length: 8 },
    { name: 'hairChain2', parent: 'hairChain1', x: 8, y: 0, length: 8 },
  ],
  slots: [
    { name: 'body', bone: 'torso', attachment: 'body-warm' },
    { name: 'hair', bone: 'head' },
  ],
  skins: [
    {
      name: 'default',
      attachments: {
        body: {
          'body-warm': {
            type: 'region',
            path: 'body-warm',
            width: 80,
            height: 104,
            x: 40,
            y: 52,
          },
        },
      },
    },
    {
      name: 'cool',
      attachments: {
        body: {
          'body-cool': {
            type: 'region',
            path: 'body-cool',
            width: 80,
            height: 104,
            x: 40,
            y: 52,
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
            { time: 0.5, x: 0, y: 1.5 },
            { time: 1, x: 0, y: 0 },
          ],
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: 0.5 },
            { time: 1, value: 0 },
          ],
        },
        head: {
          rotate: [
            { time: 0, value: 0 },
            { time: 0.5, value: -1 },
            { time: 1, value: 0 },
          ],
        },
      },
      events: [{ time: 0.5, name: 'footstep' }],
    },
    walk: {
      bones: {
        hip: {
          rotate: [
            { time: 0, value: -5 },
            { time: 0.3, value: 5 },
            { time: 0.6, value: -5 },
          ],
        },
        torso: {
          translate: [
            { time: 0, x: 0, y: 0 },
            { time: 0.15, x: 0, y: 2 },
            { time: 0.3, x: 0, y: 0 },
            { time: 0.45, x: 0, y: 2 },
            { time: 0.6, x: 0, y: 0 },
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
  path.join(outDir, 'spike.json'),
  JSON.stringify(skeleton, null, 2)
);

console.log('Spike fixtures written to public/rig/spike/');
console.log(`  spike.png   (${pngBuffer.length} bytes)`);
console.log(`  spike.atlas (${atlasText.length} bytes)`);
console.log(`  spike.json  (${JSON.stringify(skeleton).length} bytes)`);
