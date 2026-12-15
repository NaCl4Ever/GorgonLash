import { describe, expect, it } from 'vitest';
import {
  resolveBreast,
  resolveFace,
  resolveMakeup,
  resolveSilhouette,
  resolveTraits,
  bodySkinName,
  faceSkinName,
  makeupSkinName,
  traitSkinNames,
} from './traits';

describe('resolveSilhouette', () => {
  it('returns masc for 0–33', () => {
    expect(resolveSilhouette(0)).toBe('masc');
    expect(resolveSilhouette(20)).toBe('masc');
    expect(resolveSilhouette(33)).toBe('masc');
  });
  it('returns andro-masc for 34–49', () => {
    expect(resolveSilhouette(34)).toBe('andro-masc');
    expect(resolveSilhouette(49)).toBe('andro-masc');
  });
  it('returns andro-fem for 50–66', () => {
    expect(resolveSilhouette(50)).toBe('andro-fem');
    expect(resolveSilhouette(66)).toBe('andro-fem');
  });
  it('returns fem for 67–100', () => {
    expect(resolveSilhouette(67)).toBe('fem');
    expect(resolveSilhouette(100)).toBe('fem');
  });
});

describe('resolveFace', () => {
  it('returns angular for 0–40', () => {
    expect(resolveFace(0)).toBe('angular');
    expect(resolveFace(40)).toBe('angular');
  });
  it('returns balanced for 41–60', () => {
    expect(resolveFace(41)).toBe('balanced');
    expect(resolveFace(60)).toBe('balanced');
  });
  it('returns soft for 61–100', () => {
    expect(resolveFace(61)).toBe('soft');
    expect(resolveFace(100)).toBe('soft');
  });
});

describe('resolveMakeup', () => {
  it('returns none for 0–50', () => {
    expect(resolveMakeup(0)).toBe('none');
    expect(resolveMakeup(50)).toBe('none');
  });
  it('returns subtle for 51–75', () => {
    expect(resolveMakeup(51)).toBe('subtle');
    expect(resolveMakeup(75)).toBe('subtle');
  });
  it('returns full for 76–100', () => {
    expect(resolveMakeup(76)).toBe('full');
    expect(resolveMakeup(100)).toBe('full');
  });
});

describe('resolveBreast', () => {
  it('returns flat for 0–40', () => {
    expect(resolveBreast(0)).toBe('flat');
    expect(resolveBreast(40)).toBe('flat');
  });
  it('returns small for 41–60', () => {
    expect(resolveBreast(41)).toBe('small');
    expect(resolveBreast(60)).toBe('small');
  });
  it('returns medium for 61–80', () => {
    expect(resolveBreast(61)).toBe('medium');
    expect(resolveBreast(80)).toBe('medium');
  });
  it('returns large for 81–100', () => {
    expect(resolveBreast(81)).toBe('large');
    expect(resolveBreast(100)).toBe('large');
  });
});

describe('resolveTraits', () => {
  it('clamps negative values', () => {
    const traits = resolveTraits(-10);
    expect(traits.silhouette).toBe('masc');
    expect(traits.breast).toBe('flat');
  });
  it('clamps values above 100', () => {
    const traits = resolveTraits(150);
    expect(traits.silhouette).toBe('fem');
    expect(traits.breast).toBe('large');
  });
  it('returns consistent traits for a mid-range value', () => {
    const traits = resolveTraits(50);
    expect(traits.silhouette).toBe('andro-fem');
    expect(traits.face).toBe('balanced');
    expect(traits.makeup).toBe('none');
    expect(traits.breast).toBe('small');
  });
});

describe('skin name helpers', () => {
  it('builds body skin name for masc+flat', () => {
    const traits = resolveTraits(10);
    expect(bodySkinName(traits)).toBe('body-masc-flat');
  });
  it('builds body skin name for andro+small', () => {
    const traits = resolveTraits(45);
    expect(bodySkinName(traits)).toBe('body-andro-small');
  });
  it('builds body skin name for fem+large', () => {
    const traits = resolveTraits(90);
    expect(bodySkinName(traits)).toBe('body-fem-large');
  });
  it('builds face skin name', () => {
    const traits = resolveTraits(50);
    expect(faceSkinName(traits)).toBe('face-balanced');
  });
  it('builds makeup skin name', () => {
    const traits = resolveTraits(80);
    expect(makeupSkinName(traits)).toBe('makeup-full');
  });
  it('returns all trait skin names', () => {
    const names = traitSkinNames(80);
    expect(names).toEqual(['body-fem-medium', 'face-soft', 'makeup-full']);
  });
});
