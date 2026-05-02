import { format, subDays } from 'date-fns';
import { getCachedActivities } from '@/services/contentSync';
import { isAgeEligible } from '@/constants/ageRanges';
import {
  ActivityTemplate,
  ActivityLog,
  ActivityLogInsert,
  FocusArea,
  Difficulty,
} from '@/types/database';
import { supabase } from '@/lib/supabase';

const FOCUS_AREAS: FocusArea[] = [
  'gross_motor',
  'fine_motor',
  'language',
  'cognitive',
  'social_emotional',
  'sensory',
  'creative',
];

const DIFFICULTIES: Difficulty[] = ['simple', 'moderate', 'involved'];

const WEIGHT_FOCUS_AREA_GAP = 0.5;
const WEIGHT_DIFFICULTY_VARIETY = 0.3;
const WEIGHT_MATERIAL_SIMPLICITY = 0.2;

const RECENT_DAYS = 14;
const TOP_K = 10;
const PICK_COUNT = 3;

interface ScoredActivity {
  template: ActivityTemplate;
  score: number;
}

/**
 * Get today's picks for a baby. Returns existing picks if already generated today,
 * otherwise runs the selection algorithm.
 */
export async function getTodaysPicks(
  babyId: string,
  ageInMonths: number,
  focusPreferences: string[]
): Promise<{ picks: ActivityLog[]; isNew: boolean }> {
  const today = format(new Date(), 'yyyy-MM-dd');

  // Check for existing picks today
  const { data: existingPicks, error } = await supabase
    .from('activity_log')
    .select('*')
    .eq('baby_id', babyId)
    .eq('pick_date', today)
    .order('pick_position', { ascending: true });

  if (!error && existingPicks && existingPicks.length > 0) {
    return { picks: existingPicks as ActivityLog[], isNew: false };
  }

  // Generate new picks
  const picks = await generateDailyPicks(babyId, ageInMonths, focusPreferences);
  return { picks, isNew: true };
}

/**
 * Run the selection algorithm and persist picks to activity_log.
 */
export async function generateDailyPicks(
  babyId: string,
  ageInMonths: number,
  focusPreferences: string[],
  excludeTemplateIds: string[] = []
): Promise<ActivityLog[]> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const allActivities = getCachedActivities();

  // 1. FILTER: age-eligible activities
  const ageEligible = allActivities.filter((a) =>
    a.is_active && isAgeEligible(ageInMonths, a.age_range_min_months, a.age_range_max_months)
  );

  // 2. EXCLUDE: completed in last 14 days + explicitly excluded IDs
  const recentCompletedIds = await getRecentCompletedIds(babyId);
  const allExcludedIds = new Set([...recentCompletedIds, ...excludeTemplateIds]);

  const candidates = ageEligible.filter(
    (a) => !allExcludedIds.has(a.id)
  );

  if (candidates.length === 0) {
    // Fallback: if all filtered out, use age-eligible minus explicit excludes only
    const fallback = ageEligible.filter((a) => !excludeTemplateIds.includes(a.id));
    if (fallback.length === 0) return [];
    return persistPicks(babyId, today, fallback.slice(0, PICK_COUNT));
  }

  // 3. SCORE remaining
  const weekLog = await getWeekLog(babyId);
  const focusAreaCounts = countFocusAreas(weekLog, allActivities);
  const difficultyCounts = countDifficulties(weekLog, allActivities);

  const scored: ScoredActivity[] = candidates.map((template) => {
    const focusGap = scoreFocusAreaGap(template.focus_area, focusAreaCounts, focusPreferences);
    const diffVariety = scoreDifficultyVariety(template.difficulty, difficultyCounts);
    const materialSimplicity = scoreMaterialSimplicity(template.materials);

    const score =
      focusGap * WEIGHT_FOCUS_AREA_GAP +
      diffVariety * WEIGHT_DIFFICULTY_VARIETY +
      materialSimplicity * WEIGHT_MATERIAL_SIMPLICITY;

    return { template, score };
  });

  // 4. TOP-K with weighted random selection
  scored.sort((a, b) => b.score - a.score);
  const topK = scored.slice(0, TOP_K);
  const selected = weightedRandomSelect(topK, PICK_COUNT);

  return persistPicks(
    babyId,
    today,
    selected.map((s) => s.template)
  );
}

/**
 * Get template IDs completed in the last 14 days.
 */
async function getRecentCompletedIds(babyId: string): Promise<string[]> {
  const cutoff = format(subDays(new Date(), RECENT_DAYS), 'yyyy-MM-dd');
  const { data } = await supabase
    .from('activity_log')
    .select('activity_template_id')
    .eq('baby_id', babyId)
    .eq('completed', true)
    .gte('date', cutoff);

  if (!data) return [];
  return data
    .map((r) => r.activity_template_id)
    .filter((id): id is string => id !== null);
}

/**
 * Get activity log entries for the current week (last 7 days).
 */
async function getWeekLog(babyId: string): Promise<ActivityLog[]> {
  const weekAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
  const { data } = await supabase
    .from('activity_log')
    .select('*')
    .eq('baby_id', babyId)
    .gte('date', weekAgo);

  return (data as ActivityLog[]) ?? [];
}

/**
 * Count how many activities per focus area were picked/completed this week.
 */
function countFocusAreas(
  weekLog: ActivityLog[],
  allActivities: ActivityTemplate[]
): Record<FocusArea, number> {
  const counts = Object.fromEntries(
    FOCUS_AREAS.map((fa) => [fa, 0])
  ) as Record<FocusArea, number>;

  const templateMap = new Map(allActivities.map((a) => [a.id, a]));

  for (const entry of weekLog) {
    if (entry.activity_template_id) {
      const template = templateMap.get(entry.activity_template_id);
      if (template) {
        counts[template.focus_area]++;
      }
    }
  }

  return counts;
}

/**
 * Count how many activities per difficulty were picked this week.
 */
function countDifficulties(
  weekLog: ActivityLog[],
  allActivities: ActivityTemplate[]
): Record<Difficulty, number> {
  const counts: Record<Difficulty, number> = {
    simple: 0,
    moderate: 0,
    involved: 0,
  };

  const templateMap = new Map(allActivities.map((a) => [a.id, a]));

  for (const entry of weekLog) {
    if (entry.activity_template_id) {
      const template = templateMap.get(entry.activity_template_id);
      if (template) {
        counts[template.difficulty]++;
      }
    }
  }

  return counts;
}

/**
 * Score: under-represented focus areas this week get higher scores.
 * Preferred focus areas get a small boost.
 */
function scoreFocusAreaGap(
  focusArea: FocusArea,
  counts: Record<FocusArea, number>,
  preferences: string[]
): number {
  const totalCount = Object.values(counts).reduce((sum, c) => sum + c, 0);
  if (totalCount === 0) {
    // No history — prefer user's preferred focus areas
    return preferences.includes(focusArea) ? 0.8 : 0.5;
  }

  const maxCount = Math.max(...Object.values(counts), 1);
  const gap = 1 - counts[focusArea] / maxCount;
  const preferenceBoost = preferences.includes(focusArea) ? 0.15 : 0;

  return Math.min(gap + preferenceBoost, 1.0);
}

/**
 * Score: boost under-represented difficulty levels for variety.
 */
function scoreDifficultyVariety(
  difficulty: Difficulty,
  counts: Record<Difficulty, number>
): number {
  const totalCount = Object.values(counts).reduce((sum, c) => sum + c, 0);
  if (totalCount === 0) return 0.5;

  const maxCount = Math.max(...Object.values(counts), 1);
  return 1 - counts[difficulty] / maxCount;
}

/**
 * Score: fewer/no materials get slightly higher score.
 */
function scoreMaterialSimplicity(materials: string[]): number {
  const trivials = ['none', 'household items', 'no materials needed'];
  const meaningful = materials.filter(
    (m) => !trivials.includes(m.toLowerCase())
  );

  if (meaningful.length === 0) return 1.0;
  if (meaningful.length <= 2) return 0.7;
  if (meaningful.length <= 4) return 0.4;
  return 0.2;
}

/**
 * Weighted random selection from scored candidates.
 * Higher-scored items have proportionally higher chance of selection.
 */
function weightedRandomSelect(
  items: ScoredActivity[],
  count: number
): ScoredActivity[] {
  if (items.length <= count) return [...items];

  const selected: ScoredActivity[] = [];
  const remaining = [...items];

  for (let i = 0; i < count; i++) {
    const totalWeight = remaining.reduce((sum, item) => sum + Math.max(item.score, 0.01), 0);
    let random = Math.random() * totalWeight;

    let selectedIdx = 0;
    for (let j = 0; j < remaining.length; j++) {
      random -= Math.max(remaining[j].score, 0.01);
      if (random <= 0) {
        selectedIdx = j;
        break;
      }
    }

    selected.push(remaining[selectedIdx]);
    remaining.splice(selectedIdx, 1);
  }

  return selected;
}

/**
 * Write selected activities to activity_log as today's picks.
 */
async function persistPicks(
  babyId: string,
  pickDate: string,
  templates: ActivityTemplate[]
): Promise<ActivityLog[]> {
  const inserts: ActivityLogInsert[] = templates.map((t, idx) => ({
    baby_id: babyId,
    activity_template_id: t.id,
    date: pickDate,
    pick_date: pickDate,
    pick_position: idx + 1,
    source: 'library' as const,
    custom_data: null,
    completed: false,
    completed_at: null,
    saved: false,
  }));

  const { data, error } = await supabase
    .from('activity_log')
    .insert(inserts)
    .select();

  if (error || !data) {
    console.error('Failed to persist picks:', error?.message);
    return [];
  }

  return data as ActivityLog[];
}

// Export scoring functions for testing
export const _testExports = {
  scoreFocusAreaGap,
  scoreDifficultyVariety,
  scoreMaterialSimplicity,
  weightedRandomSelect,
  countFocusAreas,
  countDifficulties,
};
