# Plan 2: Activities Tab — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Activities tab — daily picks with selection algorithm, activity cards, completion tracking, favorites, refresh logic, explore section with filters, prep supply list card, and premium gate for custom activities.

**Architecture:** The activity selection algorithm runs client-side in `services/activitySelection.ts`, reading from the MMKV-cached content library and writing picks to `activity_log` via Supabase. The `activityStore` manages UI state (today's picks, favorites, explore filters) and delegates persistence to Supabase. Activity cards are feature composites in `components/features/` that consume store state. Refresh tracking uses MMKV counters that reset at midnight local time. The explore section filters the cached content library in-memory.

**Tech Stack:** Expo Router, Zustand, Supabase JS, MMKV, date-fns, React Native Reanimated, TypeScript

**Design Spec:** docs/superpowers/specs/2026-04-09-babybloom-mvp-design.md

**Depends on:** Plan 1 (Foundation)

---

## File Structure

```
babybloom/
├── app/
│   └── (tabs)/
│       └── activities/
│           ├── index.tsx              # Activities home screen (Modify)
│           ├── saved.tsx              # Saved/favorites screen (Create)
│           └── explore.tsx            # Explore filtered library (Create)
├── components/
│   ├── ui/
│   │   ├── Card.tsx                   # Reusable card wrapper (Create)
│   │   ├── BottomSheet.tsx            # Reusable bottom sheet (Create)
│   │   └── Chip.tsx                   # Tappable filter chip (Create)
│   └── features/
│       ├── ActivityCard.tsx           # Collapsed + expanded activity card (Create)
│       ├── DateStrip.tsx              # Horizontal scrollable week strip (Create)
│       ├── PrepSupplyList.tsx         # "Get Ready" supply list card (Create)
│       └── PremiumGate.tsx            # Premium bottom sheet (Create)
├── stores/
│   └── activityStore.ts              # Activity state management (Create)
├── services/
│   └── activitySelection.ts          # Daily pick algorithm (Create)
└── __tests__/
    └── services/
        └── activitySelection.test.ts # Algorithm unit tests (Create)
```

---

## Task 1: UI Primitives — Card, BottomSheet, Chip

**Files:**
- Create: `components/ui/Card.tsx`, `components/ui/BottomSheet.tsx`, `components/ui/Chip.tsx`

- [ ] **Step 1: Create Card component**

Create `components/ui/Card.tsx`:

```typescript
import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/colors';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  accentColor?: string;
}

export function Card({ children, style, accentColor }: CardProps) {
  return (
    <View style={[styles.card, style]}>
      {accentColor && (
        <View style={[styles.accent, { backgroundColor: accentColor }]} />
      )}
      <View style={[styles.content, accentColor && styles.contentWithAccent]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  accent: {
    width: 5,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  contentWithAccent: {
    paddingLeft: 12,
  },
});
```

- [ ] **Step 2: Create BottomSheet component**

Create `components/ui/BottomSheet.tsx`:

```typescript
import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function BottomSheet({ visible, onClose, children, style }: BottomSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheet, style]}>
              <View style={styles.handle} />
              {children}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    minHeight: 200,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
});
```

- [ ] **Step 3: Create Chip component**

Create `components/ui/Chip.tsx`:

```typescript
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  color?: string;
  style?: ViewStyle;
}

export function Chip({
  label,
  selected = false,
  onPress,
  color = Colors.primary,
  style,
}: ChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[
        styles.chip,
        selected && { backgroundColor: color, borderColor: color },
        !selected && styles.chipUnselected,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          selected && styles.labelSelected,
          !selected && { color: Colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    marginRight: 8,
    marginBottom: 8,
  },
  chipUnselected: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  label: {
    ...Typography.caption,
    fontWeight: '600',
  },
  labelSelected: {
    color: Colors.textOnPrimary,
  },
});
```

- [ ] **Step 4: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/ui/Card.tsx components/ui/BottomSheet.tsx components/ui/Chip.tsx
git commit -m "feat: add Card, BottomSheet, and Chip UI primitives"
```

---

## Task 2: Activity Selection Algorithm

**Files:**
- Create: `services/activitySelection.ts`
- Test: `__tests__/services/activitySelection.test.ts`

- [ ] **Step 1: Create the selection algorithm**

Create `services/activitySelection.ts`:

```typescript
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
```

- [ ] **Step 2: Create algorithm unit tests**

Create `__tests__/services/activitySelection.test.ts`:

```typescript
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
```

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add services/activitySelection.ts __tests__/services/activitySelection.test.ts
git commit -m "feat: add daily activity selection algorithm with scoring and tests"
```

---

## Task 3: Activity Store

**Files:**
- Create: `stores/activityStore.ts`

- [ ] **Step 1: Create activity store**

Create `stores/activityStore.ts`:

```typescript
import { create } from 'zustand';
import { format } from 'date-fns';
import { supabase } from '@/lib/supabase';
import { ContentCache } from '@/lib/mmkv';
import { getCachedActivities } from '@/services/contentSync';
import { getTodaysPicks, generateDailyPicks } from '@/services/activitySelection';
import {
  ActivityLog,
  ActivityTemplate,
  FocusArea,
} from '@/types/database';

const MAX_FREE_REFRESHES = 3;

interface ActivityState {
  // Today's picks
  todaysPicks: ActivityLog[];
  todaysPicksLoading: boolean;

  // Templates lookup (for resolving template details from log entries)
  templateMap: Map<string, ActivityTemplate>;

  // Favorites
  savedActivities: ActivityLog[];
  savedLoading: boolean;

  // Explore
  exploreFocusArea: FocusArea | null;
  exploreTags: string[];
  exploreResults: ActivityTemplate[];

  // Refresh
  refreshCount: number;
  refreshDate: string;

  // Actions
  loadTodaysPicks: (babyId: string, ageInMonths: number, focusPreferences: string[]) => Promise<void>;
  refreshPicks: (babyId: string, ageInMonths: number, focusPreferences: string[]) => Promise<boolean>;
  toggleCompletion: (logId: string) => Promise<void>;
  toggleSaved: (logId: string) => Promise<void>;
  loadSavedActivities: (babyId: string) => Promise<void>;
  addToToday: (babyId: string, templateId: string) => Promise<void>;
  setExploreFocusArea: (area: FocusArea | null) => void;
  setExploreTags: (tags: string[]) => void;
  applyExploreFilters: (ageInMonths: number) => void;
  getRefreshesRemaining: () => number;
  buildTemplateMap: () => void;
}

function getRefreshState(): { count: number; date: string } {
  const { count, date } = ContentCache.getRefreshCount();
  const today = format(new Date(), 'yyyy-MM-dd');
  // Reset at midnight
  if (date !== today) {
    ContentCache.setRefreshCount(0, today);
    return { count: 0, date: today };
  }
  return { count, date };
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  todaysPicks: [],
  todaysPicksLoading: false,
  templateMap: new Map(),
  savedActivities: [],
  savedLoading: false,
  exploreFocusArea: null,
  exploreTags: [],
  exploreResults: [],
  refreshCount: getRefreshState().count,
  refreshDate: getRefreshState().date,

  buildTemplateMap: () => {
    const activities = getCachedActivities();
    const map = new Map<string, ActivityTemplate>();
    for (const a of activities) {
      map.set(a.id, a);
    }
    set({ templateMap: map });
  },

  loadTodaysPicks: async (babyId, ageInMonths, focusPreferences) => {
    set({ todaysPicksLoading: true });
    try {
      const { picks } = await getTodaysPicks(babyId, ageInMonths, focusPreferences);
      set({ todaysPicks: picks, todaysPicksLoading: false });
    } catch (error) {
      console.error('Failed to load today\'s picks:', error);
      set({ todaysPicksLoading: false });
    }
  },

  refreshPicks: async (babyId, ageInMonths, focusPreferences) => {
    const { refreshCount, refreshDate } = get();
    const today = format(new Date(), 'yyyy-MM-dd');

    // Reset count if new day
    let currentCount = refreshCount;
    if (refreshDate !== today) {
      currentCount = 0;
    }

    if (currentCount >= MAX_FREE_REFRESHES) {
      return false; // Hit limit
    }

    set({ todaysPicksLoading: true });

    // Delete today's existing non-completed, non-saved picks
    const existingPicks = get().todaysPicks;
    const toDelete = existingPicks.filter((p) => !p.completed && !p.saved);
    const excludeIds = existingPicks
      .map((p) => p.activity_template_id)
      .filter((id): id is string => id !== null);

    if (toDelete.length > 0) {
      await supabase
        .from('activity_log')
        .delete()
        .in(
          'id',
          toDelete.map((p) => p.id)
        );
    }

    // Keep completed/saved picks from today
    const keptPicks = existingPicks.filter((p) => p.completed || p.saved);
    const neededCount = 3 - keptPicks.length;

    if (neededCount > 0) {
      const newPicks = await generateDailyPicks(
        babyId,
        ageInMonths,
        focusPreferences,
        excludeIds
      );
      set({
        todaysPicks: [...keptPicks, ...newPicks.slice(0, neededCount)],
        todaysPicksLoading: false,
        refreshCount: currentCount + 1,
        refreshDate: today,
      });
    } else {
      set({ todaysPicksLoading: false });
    }

    ContentCache.setRefreshCount(currentCount + 1, today);
    return true;
  },

  toggleCompletion: async (logId) => {
    const picks = get().todaysPicks;
    const pick = picks.find((p) => p.id === logId);
    if (!pick) return;

    const newCompleted = !pick.completed;
    const completedAt = newCompleted ? new Date().toISOString() : null;

    const { error } = await supabase
      .from('activity_log')
      .update({ completed: newCompleted, completed_at: completedAt })
      .eq('id', logId);

    if (!error) {
      set({
        todaysPicks: picks.map((p) =>
          p.id === logId
            ? { ...p, completed: newCompleted, completed_at: completedAt }
            : p
        ),
      });
    }
  },

  toggleSaved: async (logId) => {
    const picks = get().todaysPicks;
    const saved = get().savedActivities;

    // Check in both today's picks and saved list
    const allEntries = [...picks, ...saved];
    const entry = allEntries.find((p) => p.id === logId);
    if (!entry) return;

    const newSaved = !entry.saved;

    const { error } = await supabase
      .from('activity_log')
      .update({ saved: newSaved })
      .eq('id', logId);

    if (!error) {
      // Update today's picks if the entry is there
      set({
        todaysPicks: picks.map((p) =>
          p.id === logId ? { ...p, saved: newSaved } : p
        ),
        savedActivities: newSaved
          ? [...saved.filter((s) => s.id !== logId), { ...entry, saved: true }]
          : saved.filter((s) => s.id !== logId),
      });
    }
  },

  loadSavedActivities: async (babyId) => {
    set({ savedLoading: true });
    const { data, error } = await supabase
      .from('activity_log')
      .select('*')
      .eq('baby_id', babyId)
      .eq('saved', true)
      .order('created_at', { ascending: false });

    if (!error && data) {
      set({ savedActivities: data as ActivityLog[], savedLoading: false });
    } else {
      set({ savedLoading: false });
    }
  },

  addToToday: async (babyId, templateId) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const currentPicks = get().todaysPicks;

    const { data, error } = await supabase
      .from('activity_log')
      .insert({
        baby_id: babyId,
        activity_template_id: templateId,
        date: today,
        pick_date: today,
        pick_position: currentPicks.length + 1,
        source: 'library',
        custom_data: null,
        completed: false,
        completed_at: null,
        saved: false,
      })
      .select()
      .single();

    if (!error && data) {
      set({ todaysPicks: [...currentPicks, data as ActivityLog] });
    }
  },

  setExploreFocusArea: (area) => {
    set({ exploreFocusArea: area });
  },

  setExploreTags: (tags) => {
    set({ exploreTags: tags });
  },

  applyExploreFilters: (ageInMonths) => {
    const { exploreFocusArea, exploreTags } = get();
    const allActivities = getCachedActivities();
    const { isAgeEligible } = require('@/constants/ageRanges');

    let filtered = allActivities.filter(
      (a) => a.is_active && isAgeEligible(ageInMonths, a.age_range_min_months, a.age_range_max_months)
    );

    if (exploreFocusArea) {
      filtered = filtered.filter((a) => a.focus_area === exploreFocusArea);
    }

    if (exploreTags.length > 0) {
      filtered = filtered.filter((a) =>
        exploreTags.some((tag) => a.tags.includes(tag))
      );
    }

    set({ exploreResults: filtered });
  },

  getRefreshesRemaining: () => {
    const { refreshCount, refreshDate } = get();
    const today = format(new Date(), 'yyyy-MM-dd');
    if (refreshDate !== today) return MAX_FREE_REFRESHES;
    return Math.max(0, MAX_FREE_REFRESHES - refreshCount);
  },
}));
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add stores/activityStore.ts
git commit -m "feat: add activity store with picks, completion, favorites, and explore"
```

---

## Task 4: DateStrip Component

**Files:**
- Create: `components/features/DateStrip.tsx`

- [ ] **Step 1: Create the DateStrip component**

Create `components/features/DateStrip.tsx`:

```typescript
import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { format, startOfWeek, addDays, isToday, isSameDay } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface DateStripProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

export function DateStrip({ selectedDate, onDateSelect }: DateStripProps) {
  const scrollRef = useRef<ScrollView>(null);

  // Show current week (Mon-Sun)
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    // Scroll to today on mount
    const todayIndex = days.findIndex((d) => isToday(d));
    if (todayIndex > 0 && scrollRef.current) {
      scrollRef.current.scrollTo({ x: todayIndex * 60 - 100, animated: false });
    }
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {days.map((day) => {
        const selected = isSameDay(day, selectedDate);
        const today = isToday(day);

        return (
          <TouchableOpacity
            key={day.toISOString()}
            onPress={() => onDateSelect(day)}
            activeOpacity={0.7}
            style={[
              styles.dayButton,
              selected && styles.dayButtonSelected,
              today && !selected && styles.dayButtonToday,
            ]}
          >
            <Text
              style={[
                styles.dayLabel,
                selected && styles.dayLabelSelected,
              ]}
            >
              {format(day, 'EEE')}
            </Text>
            <Text
              style={[
                styles.dayNumber,
                selected && styles.dayNumberSelected,
              ]}
            >
              {format(day, 'd')}
            </Text>
            {today && <View style={[styles.todayDot, selected && styles.todayDotSelected]} />}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  dayButton: {
    width: 52,
    height: 72,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    marginRight: 8,
  },
  dayButtonSelected: {
    backgroundColor: Colors.primary,
  },
  dayButtonToday: {
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  dayLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  dayLabelSelected: {
    color: Colors.textOnPrimary,
  },
  dayNumber: {
    ...Typography.h3,
    color: Colors.text,
  },
  dayNumberSelected: {
    color: Colors.textOnPrimary,
  },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
    marginTop: 4,
  },
  todayDotSelected: {
    backgroundColor: Colors.textOnPrimary,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/DateStrip.tsx
git commit -m "feat: add DateStrip horizontal week view component"
```

---

## Task 5: ActivityCard Component

**Files:**
- Create: `components/features/ActivityCard.tsx`

- [ ] **Step 1: Create ActivityCard component**

Create `components/features/ActivityCard.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { ActivityTemplate, ActivityLog, FocusArea } from '@/types/database';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FOCUS_AREA_LABELS: Record<FocusArea, string> = {
  gross_motor: 'Gross Motor',
  fine_motor: 'Fine Motor',
  language: 'Language',
  cognitive: 'Cognitive',
  social_emotional: 'Social-Emotional',
  sensory: 'Sensory',
  creative: 'Creative',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  simple: 'Simple',
  moderate: 'Moderate',
  involved: 'Involved',
};

interface ActivityCardProps {
  template: ActivityTemplate;
  log?: ActivityLog;
  onToggleComplete?: (logId: string) => void;
  onToggleSaved?: (logId: string) => void;
  showActions?: boolean;
}

export function ActivityCard({
  template,
  log,
  onToggleComplete,
  onToggleSaved,
  showActions = true,
}: ActivityCardProps) {
  const [expanded, setExpanded] = useState(false);

  const accentColor = Colors.focusArea[template.focus_area] ?? Colors.primary;
  const materialCount = template.materials.filter(
    (m) => !['none', 'household items', 'no materials needed'].includes(m.toLowerCase())
  ).length;

  const handleToggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <Card accentColor={accentColor} style={styles.card}>
      <TouchableOpacity onPress={handleToggleExpand} activeOpacity={0.8}>
        {/* Header Row */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Badge
              label={FOCUS_AREA_LABELS[template.focus_area]}
              backgroundColor={accentColor + '20'}
              color={accentColor}
              style={styles.focusBadge}
            />
            <Text style={styles.title} numberOfLines={expanded ? undefined : 2}>
              {template.title}
            </Text>
          </View>

          {showActions && log && (
            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={() => onToggleSaved?.(log.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.iconButton}
              >
                <Ionicons
                  name={log.saved ? 'bookmark' : 'bookmark-outline'}
                  size={22}
                  color={log.saved ? Colors.primary : Colors.textTertiary}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Meta Row */}
        <View style={styles.metaRow}>
          {template.duration_minutes && (
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.metaText}>{template.duration_minutes} min</Text>
            </View>
          )}
          <View style={styles.metaItem}>
            <Ionicons name="speedometer-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.metaText}>
              {DIFFICULTY_LABELS[template.difficulty] ?? template.difficulty}
            </Text>
          </View>
          {materialCount > 0 && (
            <View style={styles.metaItem}>
              <Ionicons name="cube-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.metaText}>
                {materialCount} item{materialCount !== 1 ? 's' : ''}
              </Text>
            </View>
          )}

          {/* Completion checkbox */}
          {showActions && log && onToggleComplete && (
            <TouchableOpacity
              onPress={() => onToggleComplete(log.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.checkbox}
            >
              <Ionicons
                name={log.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={26}
                color={log.completed ? Colors.success : Colors.border}
              />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>

      {/* Expanded Content */}
      {expanded && (
        <View style={styles.expandedContent}>
          {/* Instructions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How to Play</Text>
            <Text style={styles.sectionBody}>{template.instructions}</Text>
          </View>

          {/* Developmental Benefit */}
          {template.developmental_benefit && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="sparkles" size={16} color={Colors.primary} />
                <Text style={[styles.sectionTitle, styles.sectionTitleWithIcon]}>
                  Why It Matters
                </Text>
              </View>
              <Text style={styles.sectionBody}>{template.developmental_benefit}</Text>
            </View>
          )}

          {/* Parent Tip */}
          {template.tip && (
            <View style={[styles.section, styles.tipSection]}>
              <View style={styles.sectionHeader}>
                <Ionicons name="bulb-outline" size={16} color={Colors.warning} />
                <Text style={[styles.sectionTitle, styles.sectionTitleWithIcon]}>Tip</Text>
              </View>
              <Text style={styles.sectionBody}>{template.tip}</Text>
            </View>
          )}

          {/* Materials List */}
          {template.materials.length > 0 &&
            !template.materials.every((m) =>
              ['none', 'household items', 'no materials needed'].includes(m.toLowerCase())
            ) && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Materials</Text>
                {template.materials.map((material, idx) => (
                  <View key={idx} style={styles.materialItem}>
                    <View style={styles.materialDot} />
                    <Text style={styles.materialText}>{material}</Text>
                  </View>
                ))}
              </View>
            )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    marginRight: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  focusBadge: {
    marginBottom: 8,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  iconButton: {
    padding: 4,
  },
  checkbox: {
    marginLeft: 'auto',
  },
  expandedContent: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  sectionTitleWithIcon: {
    marginLeft: 6,
    marginBottom: 0,
  },
  sectionBody: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  tipSection: {
    backgroundColor: Colors.premiumBackground,
    padding: 12,
    borderRadius: 12,
  },
  materialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  materialDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginRight: 10,
  },
  materialText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/ActivityCard.tsx
git commit -m "feat: add ActivityCard component with collapsed and expanded states"
```

---

## Task 6: PremiumGate Component

**Files:**
- Create: `components/features/PremiumGate.tsx`

- [ ] **Step 1: Create PremiumGate bottom sheet component**

Create `components/features/PremiumGate.tsx`:

```typescript
import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface PremiumGateProps {
  visible: boolean;
  onClose: () => void;
  feature: string;
  description: string;
  iconName?: keyof typeof Ionicons.glyphMap;
}

export function PremiumGate({
  visible,
  onClose,
  feature,
  description,
  iconName = 'diamond-outline',
}: PremiumGateProps) {
  const [notified, setNotified] = useState(false);

  const handleNotifyMe = () => {
    // For MVP, just show confirmation. Phase 2 will store interest flag.
    setNotified(true);
  };

  const handleClose = () => {
    setNotified(false);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name={iconName} size={48} color={Colors.premium} />
        </View>

        <Text style={styles.title}>{feature}</Text>
        <Text style={styles.description}>{description}</Text>

        <View style={styles.premiumBanner}>
          <Ionicons name="star" size={18} color={Colors.premium} />
          <Text style={styles.premiumText}>Coming with BabyBloom Premium</Text>
        </View>

        {notified ? (
          <View style={styles.confirmedContainer}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
            <Text style={styles.confirmedText}>
              We'll let you know when it's available!
            </Text>
          </View>
        ) : (
          <Button
            title="Notify Me"
            onPress={handleNotifyMe}
            variant="primary"
            style={styles.notifyButton}
          />
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.premiumBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    ...Typography.h2,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.premiumBackground,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 24,
    gap: 8,
  },
  premiumText: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.premium,
  },
  notifyButton: {
    width: '100%',
  },
  confirmedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  confirmedText: {
    ...Typography.body,
    color: Colors.success,
    fontWeight: '600',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/PremiumGate.tsx
git commit -m "feat: add PremiumGate bottom sheet component for premium feature previews"
```

---

## Task 7: PrepSupplyList Component

**Files:**
- Create: `components/features/PrepSupplyList.tsx`

- [ ] **Step 1: Create PrepSupplyList component**

Create `components/features/PrepSupplyList.tsx`:

```typescript
import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { getCachedActivities } from '@/services/contentSync';
import { isAgeEligible, AGE_BRACKETS } from '@/constants/ageRanges';
import { ContentCache } from '@/lib/mmkv';
import { ActivityTemplate } from '@/types/database';

const TRIVIAL_MATERIALS = new Set([
  'none',
  'household items',
  'no materials needed',
  'nothing',
]);

const MATERIAL_CATEGORIES: Record<string, string[]> = {
  Sensory: [
    'play dough', 'playdough', 'slime', 'sand', 'water beads', 'rice', 'beans',
    'pasta', 'shaving cream', 'finger paint', 'sensory bin', 'water',
  ],
  Art: [
    'paint', 'crayons', 'markers', 'paper', 'construction paper', 'glue',
    'stickers', 'stamps', 'scissors', 'tape', 'brushes', 'canvas',
  ],
  Motor: [
    'ball', 'balls', 'blocks', 'stacking cups', 'puzzle', 'threading beads',
    'lacing cards', 'tweezers', 'tongs', 'peg board',
  ],
  Outdoor: [
    'chalk', 'sidewalk chalk', 'bubbles', 'bucket', 'shovel', 'watering can',
    'magnifying glass', 'nature items', 'leaves',
  ],
  Household: [
    'boxes', 'cardboard', 'containers', 'spoons', 'cups', 'bowls', 'pillows',
    'blankets', 'towels', 'socks', 'basket', 'mirror', 'scarf',
  ],
};

function categorizeMaterial(material: string): string {
  const lower = material.toLowerCase();
  for (const [category, keywords] of Object.entries(MATERIAL_CATEGORIES)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return 'Household';
}

interface PrepSupplyListProps {
  ageInMonths: number;
  onDismiss: () => void;
}

export function PrepSupplyList({ ageInMonths, onDismiss }: PrepSupplyListProps) {
  // Find current and next bracket
  const currentBracket = AGE_BRACKETS.find(
    (b) => ageInMonths >= b.min && ageInMonths < b.max
  );
  const currentIdx = currentBracket ? AGE_BRACKETS.indexOf(currentBracket) : 0;
  const nextBracket = AGE_BRACKETS[currentIdx + 1];

  // Check dismissal
  const bracketId = currentBracket?.id ?? 'unknown';
  if (ContentCache.isSupplyListDismissed(bracketId)) {
    return null;
  }

  const categorizedMaterials = useMemo(() => {
    const activities = getCachedActivities();

    // Get activities for current + next bracket
    const eligible = activities.filter((a) => {
      if (!a.is_active) return false;
      // Include current bracket
      if (currentBracket && isAgeEligible(ageInMonths, a.age_range_min_months, a.age_range_max_months)) {
        return true;
      }
      // Include next bracket
      if (nextBracket && a.age_range_min_months >= nextBracket.min && a.age_range_max_months <= nextBracket.max) {
        return true;
      }
      return false;
    });

    // Collect unique non-trivial materials
    const uniqueMaterials = new Set<string>();
    for (const activity of eligible) {
      for (const material of activity.materials) {
        if (!TRIVIAL_MATERIALS.has(material.toLowerCase())) {
          uniqueMaterials.add(material);
        }
      }
    }

    // Group by category
    const grouped: Record<string, string[]> = {};
    for (const material of uniqueMaterials) {
      const category = categorizeMaterial(material);
      if (!grouped[category]) grouped[category] = [];
      grouped[category].push(material);
    }

    return grouped;
  }, [ageInMonths, currentBracket, nextBracket]);

  const categoryEntries = Object.entries(categorizedMaterials);
  if (categoryEntries.length === 0) return null;

  const handleDismiss = () => {
    ContentCache.dismissSupplyList(bracketId);
    onDismiss();
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="cart-outline" size={22} color={Colors.primary} />
          <Text style={styles.title}>Get Ready</Text>
        </View>
        <TouchableOpacity
          onPress={handleDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={22} color={Colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>
        Supplies for upcoming activities ({currentBracket?.label}
        {nextBracket ? ` & ${nextBracket.label}` : ''})
      </Text>

      {categoryEntries.map(([category, materials]) => (
        <View key={category} style={styles.categorySection}>
          <Text style={styles.categoryTitle}>{category}</Text>
          <View style={styles.materialsRow}>
            {materials.map((material, idx) => (
              <View key={idx} style={styles.materialChip}>
                <Text style={styles.materialChipText}>{material}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  categorySection: {
    marginBottom: 12,
  },
  categoryTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  materialsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  materialChip: {
    backgroundColor: Colors.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  materialChipText: {
    ...Typography.caption,
    color: Colors.text,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/PrepSupplyList.tsx
git commit -m "feat: add PrepSupplyList Get Ready card with material categorization"
```

---

## Task 8: Activities Home Screen

**Files:**
- Modify: `app/(tabs)/activities/index.tsx`

- [ ] **Step 1: Build the Activities home screen**

Replace `app/(tabs)/activities/index.tsx`:

```typescript
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useActivityStore } from '@/stores/activityStore';
import { getAgeInMonths } from '@/lib/utils';
import { isAgeEligible } from '@/constants/ageRanges';
import { getCachedActivities } from '@/services/contentSync';
import { DateStrip } from '@/components/features/DateStrip';
import { ActivityCard } from '@/components/features/ActivityCard';
import { PrepSupplyList } from '@/components/features/PrepSupplyList';
import { PremiumGate } from '@/components/features/PremiumGate';
import { Chip } from '@/components/ui/Chip';
import { Badge } from '@/components/ui/Badge';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { FocusArea } from '@/types/database';

const FOCUS_AREA_CONFIG: { id: FocusArea; label: string; color: string }[] = [
  { id: 'gross_motor', label: 'Gross Motor', color: Colors.focusArea.gross_motor },
  { id: 'fine_motor', label: 'Fine Motor', color: Colors.focusArea.fine_motor },
  { id: 'language', label: 'Language', color: Colors.focusArea.language },
  { id: 'cognitive', label: 'Cognitive', color: Colors.focusArea.cognitive },
  { id: 'social_emotional', label: 'Social-Emotional', color: Colors.focusArea.social_emotional },
  { id: 'sensory', label: 'Sensory', color: Colors.focusArea.sensory },
  { id: 'creative', label: 'Creative', color: Colors.focusArea.creative },
];

const TAG_FILTERS = [
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'no-prep', label: 'No Prep' },
  { id: 'messy', label: 'Messy' },
  { id: 'quiet', label: 'Quiet' },
];

export default function ActivitiesScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    todaysPicks,
    todaysPicksLoading,
    templateMap,
    loadTodaysPicks,
    refreshPicks,
    toggleCompletion,
    toggleSaved,
    buildTemplateMap,
    getRefreshesRemaining,
    setExploreFocusArea,
    exploreFocusArea,
    setExploreTags,
    exploreTags,
    applyExploreFilters,
    exploreResults,
  } = useActivityStore();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [showPremiumGate, setShowPremiumGate] = useState(false);
  const [showSupplyList, setShowSupplyList] = useState(true);

  const ageInMonths = activeBaby ? getAgeInMonths(activeBaby.date_of_birth) : 0;

  // Load data on mount
  useEffect(() => {
    if (activeBaby) {
      buildTemplateMap();
      loadTodaysPicks(
        activeBaby.id,
        ageInMonths,
        activeBaby.focus_preferences
      );
      applyExploreFilters(ageInMonths);
    }
  }, [activeBaby?.id]);

  // Update explore results when filters change
  useEffect(() => {
    if (activeBaby) {
      applyExploreFilters(ageInMonths);
    }
  }, [exploreFocusArea, exploreTags]);

  const handleRefresh = async () => {
    if (!activeBaby) return;

    const remaining = getRefreshesRemaining();
    if (remaining <= 0) {
      setShowPremiumGate(true);
      return;
    }

    setRefreshing(true);
    await refreshPicks(
      activeBaby.id,
      ageInMonths,
      activeBaby.focus_preferences
    );
    setRefreshing(false);
  };

  const handlePullRefresh = useCallback(async () => {
    if (!activeBaby) return;
    setRefreshing(true);
    await loadTodaysPicks(
      activeBaby.id,
      ageInMonths,
      activeBaby.focus_preferences
    );
    setRefreshing(false);
  }, [activeBaby?.id, ageInMonths]);

  const handleFocusAreaPress = (area: FocusArea) => {
    setExploreFocusArea(exploreFocusArea === area ? null : area);
  };

  const handleTagPress = (tag: string) => {
    const current = exploreTags;
    if (current.includes(tag)) {
      setExploreTags(current.filter((t) => t !== tag));
    } else {
      setExploreTags([...current, tag]);
    }
  };

  const refreshesRemaining = getRefreshesRemaining();

  if (!activeBaby) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activities</Text>
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/activities/saved')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="bookmark-outline" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Date Strip */}
        <DateStrip
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
        />

        {/* Prep Supply List */}
        {showSupplyList && (
          <View style={styles.section}>
            <PrepSupplyList
              ageInMonths={ageInMonths}
              onDismiss={() => setShowSupplyList(false)}
            />
          </View>
        )}

        {/* Today's Picks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Picks</Text>

          {todaysPicksLoading ? (
            <View style={styles.loadingContainer}>
              <LoadingScreen />
            </View>
          ) : todaysPicks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="sparkles-outline" size={48} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>
                No activities available yet. Check back soon!
              </Text>
            </View>
          ) : (
            todaysPicks.map((pick) => {
              const template = templateMap.get(pick.activity_template_id ?? '');
              if (!template) return null;
              return (
                <ActivityCard
                  key={pick.id}
                  template={template}
                  log={pick}
                  onToggleComplete={toggleCompletion}
                  onToggleSaved={toggleSaved}
                />
              );
            })
          )}

          {/* Refresh Button */}
          <TouchableOpacity
            onPress={handleRefresh}
            style={styles.refreshButton}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color={Colors.primary} />
            <Text style={styles.refreshText}>Refresh picks</Text>
            <Badge
              label={`${refreshesRemaining} left`}
              backgroundColor={
                refreshesRemaining > 0 ? Colors.primaryLight + '40' : Colors.disabled + '40'
              }
              color={refreshesRemaining > 0 ? Colors.primary : Colors.textTertiary}
            />
          </TouchableOpacity>
        </View>

        {/* Explore Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Explore</Text>

          {/* Focus Area Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {FOCUS_AREA_CONFIG.map((area) => (
              <Chip
                key={area.id}
                label={area.label}
                selected={exploreFocusArea === area.id}
                onPress={() => handleFocusAreaPress(area.id)}
                color={area.color}
              />
            ))}
          </ScrollView>

          {/* Tag Filters */}
          <View style={styles.tagRow}>
            {TAG_FILTERS.map((tag) => (
              <Chip
                key={tag.id}
                label={tag.label}
                selected={exploreTags.includes(tag.id)}
                onPress={() => handleTagPress(tag.id)}
              />
            ))}
          </View>

          {/* Filtered Results */}
          {exploreResults.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                No activities match these filters. Try adjusting your selection.
              </Text>
            </View>
          ) : (
            exploreResults.slice(0, 10).map((template) => (
              <ActivityCard
                key={template.id}
                template={template}
                showActions={false}
              />
            ))
          )}

          {exploreResults.length > 10 && (
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/activities/explore')}
              style={styles.viewAllButton}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>
                View all {exploreResults.length} activities
              </Text>
              <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
            </TouchableOpacity>
          )}

          {/* Create Custom Activity — Premium Gate */}
          <TouchableOpacity
            onPress={() => setShowPremiumGate(true)}
            style={styles.customActivityButton}
            activeOpacity={0.7}
          >
            <View style={styles.customActivityLeft}>
              <Ionicons name="add-circle-outline" size={22} color={Colors.textSecondary} />
              <Text style={styles.customActivityText}>Create Custom Activity</Text>
            </View>
            <View style={styles.lockContainer}>
              <Ionicons name="lock-closed" size={16} color={Colors.premium} />
              <Badge
                label="Premium"
                backgroundColor={Colors.premiumBackground}
                color={Colors.premium}
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Premium Gate Bottom Sheet */}
      <PremiumGate
        visible={showPremiumGate}
        onClose={() => setShowPremiumGate(false)}
        feature="Create Custom Activity"
        description="Design personalized activities tailored to your baby's unique interests and developmental needs."
        iconName="create-outline"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 8,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    ...Typography.h1,
    color: Colors.text,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 16,
    marginTop: 8,
  },
  loadingContainer: {
    height: 200,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    borderRadius: 16,
    marginTop: 4,
    backgroundColor: Colors.surface,
  },
  refreshText: {
    ...Typography.button,
    color: Colors.primary,
  },
  chipsRow: {
    paddingBottom: 8,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  viewAllText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  customActivityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    marginTop: 8,
  },
  customActivityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  customActivityText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  lockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/activities/index.tsx
git commit -m "feat: build Activities home screen with picks, refresh, and explore"
```

---

## Task 9: Saved Activities Screen

**Files:**
- Create: `app/(tabs)/activities/saved.tsx`

- [ ] **Step 1: Create saved activities screen**

Create `app/(tabs)/activities/saved.tsx`:

```typescript
import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useActivityStore } from '@/stores/activityStore';
import { ActivityCard } from '@/components/features/ActivityCard';
import { Button } from '@/components/ui/Button';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { ActivityLog } from '@/types/database';

export default function SavedActivitiesScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    savedActivities,
    savedLoading,
    templateMap,
    loadSavedActivities,
    toggleSaved,
    addToToday,
    buildTemplateMap,
  } = useActivityStore();

  useEffect(() => {
    if (activeBaby) {
      buildTemplateMap();
      loadSavedActivities(activeBaby.id);
    }
  }, [activeBaby?.id]);

  const handleAddToToday = (templateId: string) => {
    if (activeBaby) {
      addToToday(activeBaby.id, templateId);
    }
  };

  const renderItem = ({ item }: { item: ActivityLog }) => {
    const template = templateMap.get(item.activity_template_id ?? '');
    if (!template) return null;

    return (
      <View style={styles.cardContainer}>
        <ActivityCard
          template={template}
          log={item}
          onToggleSaved={toggleSaved}
          showActions={true}
        />
        <TouchableOpacity
          onPress={() => handleAddToToday(template.id)}
          style={styles.addButton}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
          <Text style={styles.addButtonText}>Add to Today</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Activities</Text>
        <View style={{ width: 24 }} />
      </View>

      {savedLoading ? (
        <LoadingScreen />
      ) : savedActivities.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="bookmark-outline" size={64} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>No saved activities yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the bookmark icon on any activity to save it for later.
          </Text>
          <Button
            title="Back to Activities"
            onPress={() => router.back()}
            variant="outline"
            style={styles.emptyButton}
          />
        </View>
      ) : (
        <FlatList
          data={savedActivities}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  cardContainer: {
    marginBottom: 4,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: -4,
    marginBottom: 12,
  },
  addButtonText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginTop: 8,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 16,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/activities/saved.tsx
git commit -m "feat: add Saved Activities screen with Add to Today action"
```

---

## Task 10: Explore Screen

**Files:**
- Create: `app/(tabs)/activities/explore.tsx`

- [ ] **Step 1: Create explore screen**

Create `app/(tabs)/activities/explore.tsx`:

```typescript
import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useActivityStore } from '@/stores/activityStore';
import { getAgeInMonths } from '@/lib/utils';
import { ActivityCard } from '@/components/features/ActivityCard';
import { Chip } from '@/components/ui/Chip';
import { ActivityTemplate, FocusArea } from '@/types/database';

const FOCUS_AREA_CONFIG: { id: FocusArea; label: string; color: string }[] = [
  { id: 'gross_motor', label: 'Gross Motor', color: Colors.focusArea.gross_motor },
  { id: 'fine_motor', label: 'Fine Motor', color: Colors.focusArea.fine_motor },
  { id: 'language', label: 'Language', color: Colors.focusArea.language },
  { id: 'cognitive', label: 'Cognitive', color: Colors.focusArea.cognitive },
  { id: 'social_emotional', label: 'Social-Emotional', color: Colors.focusArea.social_emotional },
  { id: 'sensory', label: 'Sensory', color: Colors.focusArea.sensory },
  { id: 'creative', label: 'Creative', color: Colors.focusArea.creative },
];

const TAG_FILTERS = [
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'no-prep', label: 'No Prep' },
  { id: 'messy', label: 'Messy' },
  { id: 'quiet', label: 'Quiet' },
];

export default function ExploreScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    exploreFocusArea,
    exploreTags,
    exploreResults,
    setExploreFocusArea,
    setExploreTags,
    applyExploreFilters,
  } = useActivityStore();

  const ageInMonths = activeBaby ? getAgeInMonths(activeBaby.date_of_birth) : 0;

  useEffect(() => {
    applyExploreFilters(ageInMonths);
  }, [exploreFocusArea, exploreTags]);

  const handleFocusAreaPress = (area: FocusArea) => {
    setExploreFocusArea(exploreFocusArea === area ? null : area);
  };

  const handleTagPress = (tag: string) => {
    const current = exploreTags;
    if (current.includes(tag)) {
      setExploreTags(current.filter((t) => t !== tag));
    } else {
      setExploreTags([...current, tag]);
    }
  };

  const renderItem = ({ item }: { item: ActivityTemplate }) => (
    <ActivityCard
      template={item}
      showActions={false}
    />
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Explore Activities</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {FOCUS_AREA_CONFIG.map((area) => (
            <Chip
              key={area.id}
              label={area.label}
              selected={exploreFocusArea === area.id}
              onPress={() => handleFocusAreaPress(area.id)}
              color={area.color}
            />
          ))}
        </ScrollView>

        <View style={styles.tagRow}>
          {TAG_FILTERS.map((tag) => (
            <Chip
              key={tag.id}
              label={tag.label}
              selected={exploreTags.includes(tag.id)}
              onPress={() => handleTagPress(tag.id)}
            />
          ))}
        </View>

        <Text style={styles.resultCount}>
          {exploreResults.length} activit{exploreResults.length === 1 ? 'y' : 'ies'} found
        </Text>
      </View>

      {/* Results */}
      {exploreResults.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.emptyText}>
            No activities match these filters. Try adjusting your selection.
          </Text>
        </View>
      ) : (
        <FlatList
          data={exploreResults}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  filtersContainer: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  chipsRow: {
    paddingBottom: 8,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  resultCount: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginBottom: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/activities/explore.tsx
git commit -m "feat: add Explore screen with focus area and tag filtering"
```

---

## Task 11: Activities Stack Layout

**Files:**
- Create: `app/(tabs)/activities/_layout.tsx`

- [ ] **Step 1: Create activities stack layout**

Create `app/(tabs)/activities/_layout.tsx`:

```typescript
import { Stack } from 'expo-router';

export default function ActivitiesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="saved"
        options={{
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="explore"
        options={{
          presentation: 'card',
        }}
      />
    </Stack>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/activities/_layout.tsx
git commit -m "feat: add Activities tab stack layout with nested screens"
```

---

## Task 12: Install Icon Library & Verify

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install @expo/vector-icons if not already present**

```bash
cd /Users/indigo/programming/babybloom
npx expo install @expo/vector-icons
```

Note: `@expo/vector-icons` is included by default in Expo projects. If it is already installed, this command is a no-op.

- [ ] **Step 2: Run TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Fix any type errors that surface. Common issues to watch for:
- Ensure `@expo/vector-icons` types are available (they ship with the package)
- Verify path aliases resolve (`@/*` in `tsconfig.json`)
- Confirm all imports from Plan 1 files exist

- [ ] **Step 3: Run tests**

```bash
cd /Users/indigo/programming/babybloom
npx jest __tests__/services/activitySelection.test.ts
```

If jest is not configured, install it:

```bash
npx expo install jest-expo @types/jest
```

Add to `package.json`:

```json
{
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)"
    ],
    "moduleNameMapper": {
      "^@/(.*)$": "<rootDir>/$1"
    }
  }
}
```

- [ ] **Step 4: Verify in simulator**

```bash
cd /Users/indigo/programming/babybloom
npx expo start
```

Expected behavior:
1. Activities tab shows the header with "Activities" title and bookmark icon
2. Date strip shows the current week with today highlighted
3. Today's picks load (3 activity cards if seed data is present)
4. Each card shows focus area badge, title, meta row, checkbox, and bookmark
5. Tapping a card expands to show instructions, benefit, tip, and materials
6. Refresh button shows remaining count
7. Explore section shows focus area chips and tag filters
8. "Create Custom Activity" shows lock icon and premium badge
9. Tapping it opens the premium gate bottom sheet
10. Saved screen (via bookmark icon in header) loads saved activities
11. "Add to Today" on saved screen adds activity to today's picks

- [ ] **Step 5: Final commit**

```bash
cd /Users/indigo/programming/babybloom
git add -A
git commit -m "chore: Activities tab complete — picks, explore, favorites, premium gate"
```

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | UI Primitives — Card, BottomSheet, Chip | `components/ui/Card.tsx`, `components/ui/BottomSheet.tsx`, `components/ui/Chip.tsx` |
| 2 | Activity selection algorithm + tests | `services/activitySelection.ts`, `__tests__/services/activitySelection.test.ts` |
| 3 | Activity store | `stores/activityStore.ts` |
| 4 | DateStrip component | `components/features/DateStrip.tsx` |
| 5 | ActivityCard component | `components/features/ActivityCard.tsx` |
| 6 | PremiumGate component | `components/features/PremiumGate.tsx` |
| 7 | PrepSupplyList component | `components/features/PrepSupplyList.tsx` |
| 8 | Activities home screen | `app/(tabs)/activities/index.tsx` |
| 9 | Saved activities screen | `app/(tabs)/activities/saved.tsx` |
| 10 | Explore screen | `app/(tabs)/activities/explore.tsx` |
| 11 | Activities stack layout | `app/(tabs)/activities/_layout.tsx` |
| 12 | Install dependencies & verify | `package.json`, manual testing |
