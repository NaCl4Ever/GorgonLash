import { describe, expect, it } from 'vitest';
import { WORLD_WIDTH } from './constants';
import {
  BOSS_STAGE,
  STAGES,
  STAGE_COUNT,
  getStage,
  getStageLevel,
  isLevelUpStage,
} from './stages';

describe('stage progression data', () => {
  it('defines nine numbered stages with unique ids and layouts', () => {
    expect(STAGE_COUNT).toBe(9);
    expect(STAGES).toHaveLength(STAGE_COUNT);
    expect(new Set(STAGES.map((stage) => stage.id)).size).toBe(STAGE_COUNT);

    STAGES.forEach((stage, index) => {
      expect(stage.number).toBe(index + 1);
      expect(stage.level.yarn.length).toBeGreaterThan(0);
      expect(stage.level.timeLimit).toBeGreaterThan(0);
      expect(stage.level.platforms.length).toBeGreaterThan(0);
      expect(Array.isArray(stage.enemies)).toBe(true);
      expect(Array.isArray(stage.hazards)).toBe(true);
      for (const yarn of stage.level.yarn) {
        expect(yarn.x).toBeGreaterThanOrEqual(0);
        expect(yarn.x).toBeLessThanOrEqual(WORLD_WIDTH);
      }
    });

    const layoutSignatures = STAGES.map((stage) =>
      stage.level.platforms
        .map((platform) => `${platform.x}:${platform.y}:${platform.width}`)
        .join('|')
    );
    expect(new Set(layoutSignatures).size).toBe(STAGE_COUNT);
  });

  it('makes stage nine a boss stage with its own arena', () => {
    const boss = getStage(BOSS_STAGE);
    expect(boss.number).toBe(9);
    expect(boss.kind).toBe('boss');
    expect(getStage(8).kind).toBe('standard');
    expect(boss.level.yarn.length).toBeGreaterThan(
      getStage(1).level.yarn.length
    );
    expect(getStageLevel(9)).toBe(boss.level);
  });

  it('marks stages 3, 6, and 9 as level-up stages only', () => {
    const levelUpStages = STAGES.filter((stage) =>
      isLevelUpStage(stage.number)
    ).map((stage) => stage.number);
    expect(levelUpStages).toEqual([3, 6, 9]);
    expect(() => getStage(10)).toThrow('Unknown stage "10".');
  });
});
