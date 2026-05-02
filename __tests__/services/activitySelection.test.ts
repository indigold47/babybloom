// Mock Supabase and contentSync so the module can load without native dependencies
jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('@/services/contentSync', () => ({ getCachedActivities: jest.fn(() => []) }));

import { _testExports } from '@/services/activitySelection';
import { FocusArea, Difficulty, ActivityTemplate, ActivityLog } from '@/types/database';

const {
  scoreFocusAreaGap,
  scoreDifficultyVariety,
  scoreMaterialSimplicity,
  weightedRandomSelect,
} = _testExports;

describe('scoreFocusAreaGap', () => {
  const zeroCounts: Record<FocusArea, number> = {
    gross_motor: 0,
    fine_motor: 0,
    language: 0,
    cognitive: 0,
    social_emotional: 0,
    sensory: 0,
    creative: 0,
  };

  it('returns higher score for preferred focus area when no history', () => {
    const preferred = scoreFocusAreaGap('gross_motor', zeroCounts, ['gross_motor']);
    const notPreferred = scoreFocusAreaGap('fine_motor', zeroCounts, ['gross_motor']);
    expect(preferred).toBeGreaterThan(notPreferred);
  });

  it('returns higher score for under-represented focus area', () => {
    const counts = { ...zeroCounts, gross_motor: 5, fine_motor: 0 };
    const underRep = scoreFocusAreaGap('fine_motor', counts, []);
    const overRep = scoreFocusAreaGap('gross_motor', counts, []);
    expect(underRep).toBeGreaterThan(overRep);
  });

  it('caps score at 1.0', () => {
    const counts = { ...zeroCounts, gross_motor: 5 };
    const score = scoreFocusAreaGap('fine_motor', counts, ['fine_motor']);
    expect(score).toBeLessThanOrEqual(1.0);
  });
});

describe('scoreDifficultyVariety', () => {
  it('returns 0.5 when no history', () => {
    const counts: Record<Difficulty, number> = { simple: 0, moderate: 0, involved: 0 };
    expect(scoreDifficultyVariety('simple', counts)).toBe(0.5);
  });

  it('returns higher score for under-represented difficulty', () => {
    const counts: Record<Difficulty, number> = { simple: 5, moderate: 1, involved: 0 };
    expect(scoreDifficultyVariety('involved', counts)).toBeGreaterThan(
      scoreDifficultyVariety('simple', counts)
    );
  });
});

describe('scoreMaterialSimplicity', () => {
  it('returns 1.0 for no materials', () => {
    expect(scoreMaterialSimplicity([])).toBe(1.0);
    expect(scoreMaterialSimplicity(['none'])).toBe(1.0);
  });

  it('returns 0.7 for 1-2 materials', () => {
    expect(scoreMaterialSimplicity(['blocks', 'ball'])).toBe(0.7);
  });

  it('returns lower score for many materials', () => {
    expect(
      scoreMaterialSimplicity(['paint', 'paper', 'brushes', 'tape', 'glue'])
    ).toBe(0.2);
  });
});

describe('weightedRandomSelect', () => {
  const items = [
    { template: { id: '1' } as ActivityTemplate, score: 0.9 },
    { template: { id: '2' } as ActivityTemplate, score: 0.5 },
    { template: { id: '3' } as ActivityTemplate, score: 0.1 },
  ];

  it('returns all items if count >= items length', () => {
    const result = weightedRandomSelect(items, 5);
    expect(result).toHaveLength(3);
  });

  it('returns requested count', () => {
    const result = weightedRandomSelect(items, 2);
    expect(result).toHaveLength(2);
  });

  it('returns unique items', () => {
    const result = weightedRandomSelect(items, 2);
    const ids = result.map((r) => r.template.id);
    expect(new Set(ids).size).toBe(2);
  });
});
