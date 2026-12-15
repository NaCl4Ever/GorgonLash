import { describe, expect, it } from 'vitest';
import {
  createPresentationScore,
  meetsGenderRequirement,
  resolveDollStyle,
} from './presentation';

describe('presentation score', () => {
  it('starts at 50/50 and clamps shifts to 0-100', () => {
    expect(createPresentationScore(0)).toEqual({
      mascPercent: 50,
      femPercent: 50,
    });
    expect(createPresentationScore(20)).toEqual({
      mascPercent: 30,
      femPercent: 70,
    });
    expect(createPresentationScore(-20)).toEqual({
      mascPercent: 70,
      femPercent: 30,
    });
    expect(createPresentationScore(80)).toEqual({
      mascPercent: 0,
      femPercent: 100,
    });
    expect(createPresentationScore(-80)).toEqual({
      mascPercent: 100,
      femPercent: 0,
    });
  });

  it('switches dolls outside the 49-51 deadband and keeps current inside it', () => {
    const feminine = createPresentationScore(10);
    const masculine = createPresentationScore(-10);
    const deadband = createPresentationScore(0);

    expect(resolveDollStyle('masculine', feminine)).toBe('feminine');
    expect(resolveDollStyle('feminine', feminine)).toBe('feminine');
    expect(resolveDollStyle('feminine', masculine)).toBe('masculine');
    expect(resolveDollStyle('masculine', masculine)).toBe('masculine');
    expect(resolveDollStyle('masculine', deadband)).toBe('masculine');
    expect(resolveDollStyle('feminine', deadband)).toBe('feminine');
  });

  it('evaluates thresholds inclusively for each side', () => {
    const score = createPresentationScore(10);

    expect(meetsGenderRequirement({ side: 'fem', threshold: 60 }, score)).toBe(
      true
    );
    expect(meetsGenderRequirement({ side: 'fem', threshold: 61 }, score)).toBe(
      false
    );
    expect(meetsGenderRequirement({ side: 'masc', threshold: 40 }, score)).toBe(
      true
    );
    expect(meetsGenderRequirement({ side: 'masc', threshold: 41 }, score)).toBe(
      false
    );
  });
});
