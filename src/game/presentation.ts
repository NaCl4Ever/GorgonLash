export type GenderSide = 'masc' | 'fem';

export type DollStyle = 'masculine' | 'feminine';

export interface PresentationScore {
  readonly mascPercent: number;
  readonly femPercent: number;
}

export interface GenderRequirement {
  readonly side: GenderSide;
  readonly threshold: number;
}

export const STARTING_FEM_PERCENT = 50;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function createPresentationScore(
  feminineShift: number
): PresentationScore {
  const femPercent = clamp(STARTING_FEM_PERCENT + feminineShift, 0, 100);
  return {
    femPercent,
    mascPercent: 100 - femPercent,
  };
}

export function resolveDollStyle(
  current: DollStyle,
  score: PresentationScore
): DollStyle {
  if (score.femPercent > 51) {
    return 'feminine';
  }
  if (score.mascPercent > 51) {
    return 'masculine';
  }
  return current;
}

export function meetsGenderRequirement(
  requirement: GenderRequirement,
  score: PresentationScore
): boolean {
  const value =
    requirement.side === 'fem' ? score.femPercent : score.mascPercent;
  return value >= requirement.threshold;
}

export function getGenderPercent(
  score: PresentationScore,
  side: GenderSide
): number {
  return side === 'fem' ? score.femPercent : score.mascPercent;
}
