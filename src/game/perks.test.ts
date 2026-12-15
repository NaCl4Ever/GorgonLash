import { describe, expect, it } from 'vitest';
import {
  PERK_OFFER_SIZE,
  PERKS,
  getPerk,
  getPerkShiftSum,
  getPresentationForPerks,
  rollPerkOffer,
  type PerkId,
} from './perks';
import { resolveDollStyle } from './presentation';

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

describe('perks', () => {
  it('rolls three distinct offers with at least one masculine and one feminine perk', () => {
    const selected: PerkId[] = [];
    for (let index = 0; index < 20; index += 1) {
      const offer = rollPerkOffer(
        selected,
        sequence([index / 20, 0.15, 0.65, 0.4, 0.9])
      );
      expect(offer).toHaveLength(PERK_OFFER_SIZE);
      expect(new Set(offer).size).toBe(PERK_OFFER_SIZE);

      const shifts = offer.map((perkId) => getPerk(perkId)?.presentationShift);
      expect(shifts.some((shift) => (shift ?? 0) > 0)).toBe(true);
      expect(shifts.some((shift) => (shift ?? 0) < 0)).toBe(true);
    }
  });

  it('excludes already selected perks from offers', () => {
    const selected: PerkId[] = ['devoted-stitch', 'iron-thread'];
    const offer = rollPerkOffer(selected, () => 0.3);

    for (const selectedId of selected) {
      expect(offer).not.toContain(selectedId);
    }
  });

  it('sums only selected perk shifts into the presentation score', () => {
    expect(getPerkShiftSum([])).toBe(0);
    expect(getPresentationForPerks([])).toEqual({
      mascPercent: 50,
      femPercent: 50,
    });

    const perks: PerkId[] = ['devoted-stitch', 'stone-weave'];
    const expectedShift =
      PERKS['devoted-stitch'].presentationShift +
      PERKS['stone-weave'].presentationShift;
    expect(getPerkShiftSum(perks)).toBe(expectedShift);
    expect(getPresentationForPerks(perks).femPercent).toBe(50 + expectedShift);
  });

  it('resolves the doll from the perk score and existing doll style', () => {
    const feminineScore = getPresentationForPerks(['silk-grace']);
    const deadbandScore = getPresentationForPerks([
      'devoted-stitch',
      'grit-knot',
    ]);

    expect(resolveDollStyle('masculine', feminineScore)).toBe('feminine');
    expect(resolveDollStyle('masculine', deadbandScore)).toBe('masculine');
    expect(resolveDollStyle('feminine', deadbandScore)).toBe('feminine');
  });
});
