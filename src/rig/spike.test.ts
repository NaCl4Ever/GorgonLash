/**
 * Phase 0: Rigby2D Integration Spike
 *
 * Validates that Rigby2D can:
 * - Load and parse skeleton JSON (4.3 format)
 * - Parse atlas text and map regions
 * - Create RigbyData with correct structure
 * - Validate bone hierarchy, slots, skins, animations
 *
 * This test uses parseRigby from @rigby2d/pixi-js with a minimal PIXI mock
 * to validate the data model without requiring actual rendering.
 *
 * The Rigby2D d.ts types are minimal (SkeletonData = { bones: NamedItem[] }),
 * so we cast through `unknown` to the internal shapes the runtime produces.
 *
 * eslint-disable rules:
 * - no-explicit-any: mock PIXI namespace and parseRigby args need loose typing
 * - unbound-method: mock object methods are never destructured
 * - no-unsafe-argument: mock types intentionally differ from real PixiJS
 */
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/unbound-method, @typescript-eslint/no-unsafe-argument */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { rigbyPixi } from '@rigby2d/pixi-js';

// Internal shapes that Rigby2D's runtime produces but the public d.ts keeps minimal
interface InternalBone {
  name: string;
  parent: number | null;
}
interface InternalAttachment {
  name: string;
  type: string;
  width: number;
  height: number;
}
interface InternalSlot {
  name: string;
  bone: number;
  attachments: InternalAttachment[];
}
interface InternalAnimation {
  name: string;
  duration: number;
  bones: unknown[];
}
interface InternalSkin {
  name: string;
}
interface InternalEvent {
  name: string;
}
interface InternalSkeleton {
  bones: InternalBone[];
  slots: InternalSlot[];
  skins: InternalSkin[];
  animations: InternalAnimation[];
  events: InternalEvent[];
  extra: {
    constraints?: Array<{ data: { type: string; name: string; bone: string } }>;
  };
  findSkin(name: string): InternalSkin | undefined;
}
interface InternalAtlasPage {
  name: string;
  width: number;
  height: number;
  regions: Array<{ name: string; width: number; height: number }>;
}
interface InternalAtlas {
  pages: InternalAtlasPage[];
}
interface InternalRigbyData {
  skeleton: InternalSkeleton;
  atlas: InternalAtlas;
  skinNames: string[];
  animationNames: string[];
}

// Minimal PIXI mock for parseRigby (only need parsing, not rendering).
// The mock is intentionally loose: parseRigby only accesses Container/Mesh/etc.
// identity, and the Assets/DOMAdapter paths are never reached in synchronous parsing.
const mockTexture = { EMPTY: {} };
const mockPIXI: any = {
  Mesh: class {},
  MeshGeometry: class {},
  Container: class {},
  Assets: {
    load: (_src: unknown) => Promise.resolve({}),
  },
  DOMAdapter: {
    get: () => ({
      fetch: (_url: unknown) =>
        Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
          text: () => Promise.resolve(''),
        }),
    }),
  },
  Texture: mockTexture,
  Ticker: {
    shared: { add: () => {}, remove: () => {} },
  },
  Shader: class {},
};

// rigbyPixi only checks for Mesh, MeshGeometry, Container existence
const { parseRigby } = rigbyPixi(mockPIXI);

interface SpikeFiles {
  skeletonJson: object;
  atlasText: string;
}

function loadSpikeFiles(): SpikeFiles {
  const basePath = resolve(process.cwd(), 'public', 'rig', 'spike');
  const skeletonJson = JSON.parse(
    readFileSync(resolve(basePath, 'spike.json'), 'utf-8')
  ) as object;
  const atlasText = readFileSync(resolve(basePath, 'spike.atlas'), 'utf-8');
  return { skeletonJson, atlasText };
}

function loadParsed(): InternalRigbyData {
  const { skeletonJson, atlasText } = loadSpikeFiles();
  const mockTextures = new Map<string, any>();
  mockTextures.set('spike.png', mockTexture.EMPTY);
  // parseRigby accepts JSON text, parsed JSON, or binary; textures as Map.
  // Casts are needed because the mock PIXI types don't perfectly match the
  // real PixiJS namespace, and the returned RigbyData uses a minimal d.ts.
  return parseRigby(
    skeletonJson,
    atlasText,
    mockTextures
  ) as unknown as InternalRigbyData;
}

describe('Rigby2D spike: skeleton loading', () => {
  it('parses the spike skeleton JSON and atlas', () => {
    const data = loadParsed();

    expect(data).toBeDefined();
    expect(data.skeleton).toBeDefined();
    expect(data.atlas).toBeDefined();
  });

  it('parses bone hierarchy correctly', () => {
    const data = loadParsed();
    const { bones } = data.skeleton;

    const boneNames = bones.map((b) => b.name);
    expect(boneNames).toContain('root');
    expect(boneNames).toContain('hip');
    expect(boneNames).toContain('torso');
    expect(boneNames).toContain('head');
    expect(boneNames).toContain('hairRoot');
    expect(boneNames).toContain('hairChain1');
    expect(boneNames).toContain('hairChain2');

    expect(bones).toHaveLength(7);

    const root = bones.find((b) => b.name === 'root');
    expect(root?.parent).toBeNull();

    const hip = bones.find((b) => b.name === 'hip');
    expect(hip?.parent).toBe(0); // root index

    const torso = bones.find((b) => b.name === 'torso');
    expect(torso?.parent).toBe(1); // hip index
  });

  it('parses slots with draw order', () => {
    const data = loadParsed();
    const { slots, bones } = data.skeleton;

    expect(slots).toHaveLength(2);
    expect(slots[0].name).toBe('body');
    expect(slots[1].name).toBe('hair');

    const bodySlot = slots[0];
    const torsoIndex = bones.findIndex((b) => b.name === 'torso');
    expect(bodySlot.bone).toBe(torsoIndex);
  });

  it('parses default skin with attachments', () => {
    const data = loadParsed();
    const bodySlot = data.skeleton.slots[0];

    expect(bodySlot.attachments).toHaveLength(1);
    expect(bodySlot.attachments[0].name).toBe('body-warm');
    expect(bodySlot.attachments[0].type).toBe('region');
    expect(bodySlot.attachments[0].width).toBe(80);
    expect(bodySlot.attachments[0].height).toBe(104);
  });

  it('parses named skins', () => {
    const data = loadParsed();

    expect(data.skinNames).toContain('cool');

    const coolSkin = data.skeleton.findSkin('cool');
    expect(coolSkin).toBeDefined();
    expect(coolSkin?.name).toBe('cool');
  });

  it('parses animations with bone timelines', () => {
    const data = loadParsed();

    expect(data.animationNames).toContain('idle');
    expect(data.animationNames).toContain('walk');

    const idle = data.skeleton.animations.find((a) => a.name === 'idle');
    expect(idle).toBeDefined();
    expect(idle?.duration).toBeGreaterThan(0);
    expect(idle?.bones.length).toBeGreaterThan(0);
  });

  it('parses events', () => {
    const data = loadParsed();

    expect(data.skeleton.events).toHaveLength(1);
    expect(data.skeleton.events[0].name).toBe('footstep');
  });

  it('parses physics constraints', () => {
    const data = loadParsed();
    const constraints = data.skeleton.extra.constraints;

    expect(constraints).toBeDefined();
    expect(constraints).toHaveLength(1);

    const constraint = constraints?.[0];
    expect(constraint?.data.type).toBe('physics');
    expect(constraint?.data.name).toBe('hair-sway');
    expect(constraint?.data.bone).toBe('hairRoot');
  });

  it('parses atlas regions', () => {
    const data = loadParsed();

    expect(data.atlas.pages).toHaveLength(1);
    const page = data.atlas.pages[0];
    expect(page.name).toBe('spike.png');
    expect(page.width).toBe(128);
    expect(page.height).toBe(128);

    expect(page.regions).toHaveLength(2);
    expect(page.regions[0].name).toBe('body-warm');
    expect(page.regions[0].width).toBe(80);
    expect(page.regions[0].height).toBe(104);
    expect(page.regions[1].name).toBe('body-cool');
  });
});
