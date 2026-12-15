/**
 * Character trait resolution from presentation score.
 *
 * Maps the continuous femPercent (0–100) to discrete visual trait levels
 * that drive skeleton skin selection, bone scaling, and mesh deformations.
 */

/** Discrete silhouette levels from most masculine to most feminine. */
export type Silhouette = 'masc' | 'andro-masc' | 'andro-fem' | 'fem';

/** Discrete face shape levels. */
export type FaceShape = 'angular' | 'balanced' | 'soft';

/** Discrete makeup levels. */
export type MakeupLevel = 'none' | 'subtle' | 'full';

/** Discrete breast size levels. */
export type BreastSize = 'flat' | 'small' | 'medium' | 'large';

/** The full set of score-driven visual traits. */
export interface CharacterTraits {
  readonly silhouette: Silhouette;
  readonly face: FaceShape;
  readonly makeup: MakeupLevel;
  readonly breast: BreastSize;
}

/**
 * Resolves the silhouette level from a femininity percentage.
 *
 * | femPercent | Silhouette  |
 * |------------|-------------|
 * | 0–33       | masc        |
 * | 34–49      | andro-masc  |
 * | 50–66      | andro-fem   |
 * | 67–100     | fem         |
 */
export function resolveSilhouette(femPercent: number): Silhouette {
  if (femPercent < 34) return 'masc';
  if (femPercent < 50) return 'andro-masc';
  if (femPercent < 67) return 'andro-fem';
  return 'fem';
}

/**
 * Resolves the face shape level from a femininity percentage.
 *
 * | femPercent | Face     |
 * |------------|----------|
 * | 0–40       | angular  |
 * | 41–60      | balanced |
 * | 61–100     | soft     |
 */
export function resolveFace(femPercent: number): FaceShape {
  if (femPercent < 41) return 'angular';
  if (femPercent < 61) return 'balanced';
  return 'soft';
}

/**
 * Resolves the makeup level from a femininity percentage.
 *
 * | femPercent | Makeup  |
 * |------------|---------|
 * | 0–50       | none    |
 * | 51–75      | subtle  |
 * | 76–100     | full    |
 */
export function resolveMakeup(femPercent: number): MakeupLevel {
  if (femPercent < 51) return 'none';
  if (femPercent < 76) return 'subtle';
  return 'full';
}

/**
 * Resolves the breast size level from a femininity percentage.
 *
 * | femPercent | Breast |
 * |------------|--------|
 * | 0–40       | flat   |
 * | 41–60      | small  |
 * | 61–80      | medium |
 * | 81–100     | large  |
 */
export function resolveBreast(femPercent: number): BreastSize {
  if (femPercent < 41) return 'flat';
  if (femPercent < 61) return 'small';
  if (femPercent < 81) return 'medium';
  return 'large';
}

/**
 * Resolves the full trait set from a femininity percentage.
 *
 * Clamps the input to [0, 100] for safety.
 */
export function resolveTraits(femPercent: number): CharacterTraits {
  const clamped = Math.max(0, Math.min(100, femPercent));
  return {
    silhouette: resolveSilhouette(clamped),
    face: resolveFace(clamped),
    makeup: resolveMakeup(clamped),
    breast: resolveBreast(clamped),
  };
}

/**
 * Constructs the body skin name from silhouette and breast traits.
 *
 * Examples: `body-masc-flat`, `body-fem-medium`
 */
export function bodySkinName(traits: CharacterTraits): string {
  const silPart =
    traits.silhouette === 'andro-masc' || traits.silhouette === 'andro-fem'
      ? 'andro'
      : traits.silhouette;
  return `body-${silPart}-${traits.breast}`;
}

/**
 * Constructs the face skin name from the face trait.
 *
 * Example: `face-angular`
 */
export function faceSkinName(traits: CharacterTraits): string {
  return `face-${traits.face}`;
}

/**
 * Constructs the makeup skin name from the makeup trait.
 *
 * Example: `makeup-subtle`
 */
export function makeupSkinName(traits: CharacterTraits): string {
  return `makeup-${traits.makeup}`;
}

/**
 * Constructs the full list of trait-driven skin names for a given femPercent.
 *
 * Wardrobe skins are resolved separately from the outfit state.
 */
export function traitSkinNames(femPercent: number): string[] {
  const traits = resolveTraits(femPercent);
  return [bodySkinName(traits), faceSkinName(traits), makeupSkinName(traits)];
}
