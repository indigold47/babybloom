# Plan 4: Milestones & Growth Tracking Tab — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Milestones tab — a segmented Growth / Milestones view with latest stats cards, weight and height charts (victory-native), growth record add/edit/delete, a checklist of ~30 pre-loaded CDC milestone templates grouped by category, a chronological timeline view, and custom milestone creation.

**Architecture:** A single `milestoneStore` owns both `growth_records` and `milestones` state because they live in the same tab and are loaded together. Growth values are stored in metric (kg/cm) in Supabase and converted to the user's preferred display unit in the UI layer via `lib/utils.ts`. Milestone templates come from the MMKV content cache (seeded in Plan 1); a milestone is "achieved" when a row exists in `milestones` with a matching `suggested_template_id`. The screen uses a reusable `SegmentedControl` primitive for the top Growth/Milestones toggle and again for the nested Checklist/Timeline toggle. Charts are built on `victory-native`, which requires `react-native-svg`.

**Tech Stack:** Expo Router, Zustand, Supabase JS, MMKV, date-fns, victory-native, react-native-svg, @expo/vector-icons, TypeScript

**Design Spec:** `docs/superpowers/specs/2026-04-09-babybloom-mvp-design.md` (Section 7)

**Depends on:** Plan 1 (Foundation), Plan 2 (UI primitives — Card, BottomSheet, Chip, PremiumGate)

---

## File Structure

```
babybloom/
├── app/
│   └── (tabs)/
│       └── milestones/
│           ├── _layout.tsx                    # Stack layout (Create)
│           ├── index.tsx                      # Main screen: segmented Growth/Milestones (Modify)
│           ├── add-growth.tsx                 # Growth entry form (create & edit) (Create)
│           └── add-milestone.tsx              # Custom milestone form (Create)
├── components/
│   ├── ui/
│   │   └── SegmentedControl.tsx               # Reusable 2-segment toggle (Create)
│   └── features/
│       ├── LatestStatsCard.tsx                # Latest weight/height/head circ card (Create)
│       ├── GrowthChart.tsx                    # victory-native line chart wrapper (Create)
│       ├── GrowthLogItem.tsx                  # Swipe-to-delete growth row (Create)
│       ├── MilestoneChecklistItem.tsx         # Checklist row with checkbox + achieve sheet (Create)
│       └── MilestoneTimelineItem.tsx          # Timeline entry card (Create)
├── stores/
│   └── milestoneStore.ts                      # Growth records + milestones state (Create)
└── __tests__/
    └── lib/
        └── utils.test.ts                      # Unit conversion tests (Create)
```

---

## Task 1: Install victory-native and react-native-svg

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install victory-native + svg peer dep**

```bash
cd /Users/indigo/programming/babybloom
npx expo install victory-native react-native-svg
```

Expected: Both packages added to `package.json`. `victory-native` on latest, `react-native-svg` at the Expo-compatible version.

- [ ] **Step 2: Verify the install**

```bash
cd /Users/indigo/programming/babybloom
node -e "console.log(require('victory-native').VictoryChart ? 'ok' : 'missing')"
```

Expected: prints `ok`.

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add package.json package-lock.json
git commit -m "chore: install victory-native and react-native-svg for growth charts"
```

---

## Task 2: SegmentedControl UI Primitive

**Files:**
- Create: `components/ui/SegmentedControl.tsx`

- [ ] **Step 1: Create SegmentedControl**

Create `components/ui/SegmentedControl.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export interface SegmentOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: ViewStyle;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  return (
    <View style={[styles.container, style]}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <TouchableOpacity
            key={option.id}
            onPress={() => onChange(option.id)}
            activeOpacity={0.8}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.borderLight,
    borderRadius: 14,
    padding: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  label: {
    ...Typography.button,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  labelSelected: {
    color: Colors.text,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/ui/SegmentedControl.tsx
git commit -m "feat: add SegmentedControl UI primitive"
```

---

## Task 3: Unit Conversion Tests

**Files:**
- Create: `__tests__/lib/utils.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `__tests__/lib/utils.test.ts`:

```typescript
import {
  kgToLb,
  lbToKg,
  cmToIn,
  inToCm,
  displayWeight,
  displayHeight,
  getAgeInMonths,
  formatAge,
} from '@/lib/utils';

describe('unit conversion', () => {
  test('kg → lb rounds to one decimal', () => {
    expect(kgToLb(1)).toBeCloseTo(2.2, 1);
    expect(kgToLb(5)).toBeCloseTo(11.0, 1);
    expect(kgToLb(10)).toBeCloseTo(22.0, 1);
  });

  test('lb → kg rounds to three decimals', () => {
    expect(lbToKg(2.2)).toBeCloseTo(0.998, 2);
    expect(lbToKg(10)).toBeCloseTo(4.536, 2);
  });

  test('round-trip kg → lb → kg is close', () => {
    const original = 7.5;
    const roundTripped = lbToKg(kgToLb(original));
    expect(roundTripped).toBeCloseTo(original, 1);
  });

  test('cm → in rounds to one decimal', () => {
    expect(cmToIn(10)).toBeCloseTo(3.9, 1);
    expect(cmToIn(50)).toBeCloseTo(19.7, 1);
    expect(cmToIn(100)).toBeCloseTo(39.4, 1);
  });

  test('in → cm rounds to one decimal', () => {
    expect(inToCm(10)).toBeCloseTo(25.4, 1);
    expect(inToCm(24)).toBeCloseTo(61.0, 1);
  });
});

describe('display helpers', () => {
  test('displayWeight respects unit preference', () => {
    expect(displayWeight(5, 'metric')).toBe('5 kg');
    expect(displayWeight(5, 'imperial')).toBe('11 lb');
  });

  test('displayHeight respects unit preference', () => {
    expect(displayHeight(50, 'metric')).toBe('50 cm');
    expect(displayHeight(50, 'imperial')).toBe('19.7 in');
  });
});

describe('age calculation', () => {
  test('getAgeInMonths returns 0 for a newborn', () => {
    const today = new Date();
    const dob = today.toISOString().slice(0, 10);
    expect(getAgeInMonths(dob)).toBe(0);
  });

  test('getAgeInMonths returns 12 for a 1-year-old (approx)', () => {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const dob = oneYearAgo.toISOString().slice(0, 10);
    expect(getAgeInMonths(dob)).toBe(12);
  });

  test('formatAge handles months only', () => {
    const fourMonthsAgo = new Date();
    fourMonthsAgo.setMonth(fourMonthsAgo.getMonth() - 4);
    const dob = fourMonthsAgo.toISOString().slice(0, 10);
    expect(formatAge(dob)).toBe('4 months');
  });

  test('formatAge handles year without extra months', () => {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const dob = oneYearAgo.toISOString().slice(0, 10);
    expect(formatAge(dob)).toBe('1 year');
  });

  test('formatAge handles years and months', () => {
    const mixedAge = new Date();
    mixedAge.setFullYear(mixedAge.getFullYear() - 2);
    mixedAge.setMonth(mixedAge.getMonth() - 3);
    const dob = mixedAge.toISOString().slice(0, 10);
    expect(formatAge(dob)).toBe('2 years 3 months');
  });
});
```

- [ ] **Step 2: Run the tests**

```bash
cd /Users/indigo/programming/babybloom
npx jest __tests__/lib/utils.test.ts
```

Expected: All tests PASS (the implementation in `lib/utils.ts` was created in Plan 1 Task 5).

If jest is not yet configured, follow the jest setup instructions from Plan 2 Task 12 Step 3 before running.

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add __tests__/lib/utils.test.ts
git commit -m "test: add unit conversion and age formatting tests"
```

---

## Task 4: Milestone Store

**Files:**
- Create: `stores/milestoneStore.ts`

- [ ] **Step 1: Create the milestone store**

Create `stores/milestoneStore.ts`:

```typescript
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import {
  GrowthRecord,
  GrowthRecordInsert,
  Milestone,
  MilestoneInsert,
} from '@/types/database';

interface MilestoneState {
  // Growth records (canonical metric values from DB, sorted by date ASC for charts)
  growthRecords: GrowthRecord[];
  growthLoading: boolean;

  fetchGrowthRecords: (babyId: string) => Promise<void>;
  addGrowthRecord: (
    record: GrowthRecordInsert
  ) => Promise<{ data: GrowthRecord | null; error: string | null }>;
  updateGrowthRecord: (
    id: string,
    updates: Partial<GrowthRecordInsert>
  ) => Promise<{ error: string | null }>;
  deleteGrowthRecord: (id: string) => Promise<{ error: string | null }>;

  // Milestones
  milestones: Milestone[];
  milestonesLoading: boolean;

  fetchMilestones: (babyId: string) => Promise<void>;
  addMilestone: (
    milestone: MilestoneInsert
  ) => Promise<{ data: Milestone | null; error: string | null }>;
  updateMilestone: (
    id: string,
    updates: Partial<MilestoneInsert>
  ) => Promise<{ error: string | null }>;
  deleteMilestone: (id: string) => Promise<{ error: string | null }>;

  // Template helpers — a template is "achieved" iff a milestone exists for it.
  markTemplateAchieved: (
    babyId: string,
    templateId: string,
    category: Milestone['category'],
    title: string,
    date: string,
    notes: string | null
  ) => Promise<{ error: string | null }>;
  unmarkTemplateAchieved: (
    babyId: string,
    templateId: string
  ) => Promise<{ error: string | null }>;
  isTemplateAchieved: (templateId: string) => Milestone | undefined;
}

export const useMilestoneStore = create<MilestoneState>((set, get) => ({
  growthRecords: [],
  growthLoading: false,

  fetchGrowthRecords: async (babyId) => {
    set({ growthLoading: true });
    const { data, error } = await supabase
      .from('growth_records')
      .select('*')
      .eq('baby_id', babyId)
      .order('date', { ascending: true });

    if (error || !data) {
      console.error('Failed to fetch growth records:', error?.message);
      set({ growthLoading: false });
      return;
    }
    set({ growthRecords: data as GrowthRecord[], growthLoading: false });
  },

  addGrowthRecord: async (record) => {
    const { data, error } = await supabase
      .from('growth_records')
      .insert(record)
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    const newRecord = data as GrowthRecord;
    const records = [...get().growthRecords, newRecord].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    set({ growthRecords: records });
    return { data: newRecord, error: null };
  },

  updateGrowthRecord: async (id, updates) => {
    const { error } = await supabase
      .from('growth_records')
      .update(updates)
      .eq('id', id);

    if (error) return { error: error.message };

    const records = get().growthRecords.map((r) =>
      r.id === id ? { ...r, ...updates } : r
    );
    records.sort((a, b) => a.date.localeCompare(b.date));
    set({ growthRecords: records });
    return { error: null };
  },

  deleteGrowthRecord: async (id) => {
    const { error } = await supabase.from('growth_records').delete().eq('id', id);
    if (error) return { error: error.message };
    set({ growthRecords: get().growthRecords.filter((r) => r.id !== id) });
    return { error: null };
  },

  milestones: [],
  milestonesLoading: false,

  fetchMilestones: async (babyId) => {
    set({ milestonesLoading: true });
    const { data, error } = await supabase
      .from('milestones')
      .select('*')
      .eq('baby_id', babyId)
      .order('date', { ascending: false, nullsFirst: false });

    if (error || !data) {
      console.error('Failed to fetch milestones:', error?.message);
      set({ milestonesLoading: false });
      return;
    }
    set({ milestones: data as Milestone[], milestonesLoading: false });
  },

  addMilestone: async (milestone) => {
    const { data, error } = await supabase
      .from('milestones')
      .insert(milestone)
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    const newMilestone = data as Milestone;
    set({ milestones: [newMilestone, ...get().milestones] });
    return { data: newMilestone, error: null };
  },

  updateMilestone: async (id, updates) => {
    const { error } = await supabase
      .from('milestones')
      .update(updates)
      .eq('id', id);

    if (error) return { error: error.message };

    set({
      milestones: get().milestones.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      ),
    });
    return { error: null };
  },

  deleteMilestone: async (id) => {
    const { error } = await supabase.from('milestones').delete().eq('id', id);
    if (error) return { error: error.message };
    set({ milestones: get().milestones.filter((m) => m.id !== id) });
    return { error: null };
  },

  markTemplateAchieved: async (babyId, templateId, category, title, date, notes) => {
    const { data, error } = await supabase
      .from('milestones')
      .insert({
        baby_id: babyId,
        date,
        category,
        title,
        notes,
        photo_url: null,
        is_suggested: true,
        suggested_template_id: templateId,
      })
      .select()
      .single();

    if (error) return { error: error.message };

    set({ milestones: [data as Milestone, ...get().milestones] });
    return { error: null };
  },

  unmarkTemplateAchieved: async (babyId, templateId) => {
    const match = get().milestones.find(
      (m) => m.suggested_template_id === templateId && m.baby_id === babyId
    );
    if (!match) return { error: null };

    const { error } = await supabase
      .from('milestones')
      .delete()
      .eq('id', match.id);

    if (error) return { error: error.message };

    set({ milestones: get().milestones.filter((m) => m.id !== match.id) });
    return { error: null };
  },

  isTemplateAchieved: (templateId) => {
    return get().milestones.find((m) => m.suggested_template_id === templateId);
  },
}));
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add stores/milestoneStore.ts
git commit -m "feat: add milestone store with growth records and milestones CRUD"
```

---

## Task 5: LatestStatsCard Component

**Files:**
- Create: `components/features/LatestStatsCard.tsx`

- [ ] **Step 1: Create the component**

Create `components/features/LatestStatsCard.tsx`:

```typescript
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrowthRecord } from '@/types/database';
import { displayWeight, displayHeight } from '@/lib/utils';

interface LatestStatsCardProps {
  records: GrowthRecord[];
  units: 'imperial' | 'metric';
}

/**
 * Show the most recent non-null measurement for each metric, independently.
 * A parent may log weight at one visit and height at another — we surface
 * the latest value for each regardless of whether it was in the same record.
 */
function getLatest(records: GrowthRecord[], field: 'weight_kg' | 'height_cm' | 'head_circ_cm'):
  | { value: number; date: string }
  | null {
  // records are sorted ascending by date in the store; walk backward
  for (let i = records.length - 1; i >= 0; i--) {
    const v = records[i][field];
    if (v !== null && v !== undefined) {
      return { value: Number(v), date: records[i].date };
    }
  }
  return null;
}

export function LatestStatsCard({ records, units }: LatestStatsCardProps) {
  const weight = getLatest(records, 'weight_kg');
  const height = getLatest(records, 'height_cm');
  const headCirc = getLatest(records, 'head_circ_cm');

  if (!weight && !height && !headCirc) {
    return (
      <Card style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No measurements yet</Text>
        <Text style={styles.emptyBody}>
          Add your first entry to start tracking growth.
        </Text>
      </Card>
    );
  }

  return (
    <Card>
      <Text style={styles.header}>Latest Measurements</Text>
      <View style={styles.grid}>
        <StatCell
          label="Weight"
          value={weight ? displayWeight(weight.value, units) : '—'}
          date={weight?.date}
        />
        <StatCell
          label="Height"
          value={height ? displayHeight(height.value, units) : '—'}
          date={height?.date}
        />
        <StatCell
          label="Head"
          value={headCirc ? displayHeight(headCirc.value, units) : '—'}
          date={headCirc?.date}
        />
      </View>
    </Card>
  );
}

function StatCell({
  label,
  value,
  date,
}: {
  label: string;
  value: string;
  date?: string;
}) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellValue}>{value}</Text>
      {date && (
        <Text style={styles.cellDate}>{format(new Date(date), 'MMM d')}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    alignItems: 'center',
    padding: 24,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 4,
  },
  emptyBody: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  header: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  cellLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  cellValue: {
    ...Typography.h2,
    color: Colors.text,
  },
  cellDate: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginTop: 4,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/LatestStatsCard.tsx
git commit -m "feat: add LatestStatsCard component for growth tab"
```

---

## Task 6: GrowthChart Component

**Files:**
- Create: `components/features/GrowthChart.tsx`

- [ ] **Step 1: Create the chart wrapper**

Create `components/features/GrowthChart.tsx`:

```typescript
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import {
  VictoryChart,
  VictoryLine,
  VictoryAxis,
  VictoryScatter,
  VictoryTheme,
} from 'victory-native';
import { differenceInMonths } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrowthRecord } from '@/types/database';
import { kgToLb, cmToIn } from '@/lib/utils';

interface GrowthChartProps {
  records: GrowthRecord[];
  metric: 'weight' | 'height';
  units: 'imperial' | 'metric';
  dateOfBirth: string;
}

interface DataPoint {
  x: number; // age in months
  y: number; // measurement in display unit
}

export function GrowthChart({
  records,
  metric,
  units,
  dateOfBirth,
}: GrowthChartProps) {
  const points: DataPoint[] = useMemo(() => {
    const field = metric === 'weight' ? 'weight_kg' : 'height_cm';
    const dob = new Date(dateOfBirth);

    return records
      .filter((r) => r[field] !== null && r[field] !== undefined)
      .map((r) => {
        const ageMonths = differenceInMonths(new Date(r.date), dob);
        let value = Number(r[field]);
        if (units === 'imperial') {
          value = metric === 'weight' ? kgToLb(value) : cmToIn(value);
        }
        return { x: Math.max(0, ageMonths), y: value };
      })
      .sort((a, b) => a.x - b.x);
  }, [records, metric, units, dateOfBirth]);

  const unitLabel =
    metric === 'weight'
      ? units === 'metric'
        ? 'kg'
        : 'lb'
      : units === 'metric'
      ? 'cm'
      : 'in';

  const title = metric === 'weight' ? 'Weight' : 'Height';

  if (points.length < 2) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>{title}</Text>
        <Text style={styles.emptyText}>
          Add one more measurement to see your growth chart
        </Text>
      </View>
    );
  }

  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 40; // account for section padding (20 each side)

  const accent =
    metric === 'weight' ? Colors.focusArea.gross_motor : Colors.focusArea.language;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.unit}>({unitLabel})</Text>
      </View>

      <VictoryChart
        theme={VictoryTheme.material}
        width={chartWidth}
        height={220}
        padding={{ top: 20, bottom: 40, left: 50, right: 20 }}
        domainPadding={{ y: 10 }}
      >
        <VictoryAxis
          label="Age (months)"
          style={{
            axisLabel: { padding: 28, fontSize: 11, fill: Colors.textSecondary },
            tickLabels: { fontSize: 10, fill: Colors.textSecondary },
            grid: { stroke: Colors.borderLight, strokeDasharray: '0' },
          }}
        />
        <VictoryAxis
          dependentAxis
          style={{
            tickLabels: { fontSize: 10, fill: Colors.textSecondary },
            grid: { stroke: Colors.borderLight, strokeDasharray: '0' },
          }}
        />
        <VictoryLine
          data={points}
          style={{
            data: { stroke: accent, strokeWidth: 3 },
          }}
          interpolation="monotoneX"
        />
        <VictoryScatter
          data={points}
          size={4}
          style={{
            data: { fill: accent, stroke: Colors.surface, strokeWidth: 2 },
          }}
        />
      </VictoryChart>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginBottom: 4,
    paddingHorizontal: 8,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  unit: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/GrowthChart.tsx
git commit -m "feat: add GrowthChart component using victory-native"
```

---

## Task 7: GrowthLogItem Component (swipe-to-delete)

**Files:**
- Create: `components/features/GrowthLogItem.tsx`

- [ ] **Step 1: Create GrowthLogItem**

Create `components/features/GrowthLogItem.tsx`:

```typescript
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrowthRecord } from '@/types/database';
import { displayWeight, displayHeight } from '@/lib/utils';

interface GrowthLogItemProps {
  record: GrowthRecord;
  units: 'imperial' | 'metric';
  onEdit: (record: GrowthRecord) => void;
  onDelete: (record: GrowthRecord) => void;
}

export function GrowthLogItem({
  record,
  units,
  onEdit,
  onDelete,
}: GrowthLogItemProps) {
  const handleLongPress = () => {
    Alert.alert(
      'Delete Entry?',
      `This will remove the measurement from ${format(
        new Date(record.date),
        'MMM d, yyyy'
      )}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(record),
        },
      ]
    );
  };

  const parts: string[] = [];
  if (record.weight_kg !== null) {
    parts.push(displayWeight(Number(record.weight_kg), units));
  }
  if (record.height_cm !== null) {
    parts.push(displayHeight(Number(record.height_cm), units));
  }
  if (record.head_circ_cm !== null) {
    parts.push(`head ${displayHeight(Number(record.head_circ_cm), units)}`);
  }

  return (
    <TouchableOpacity
      onPress={() => onEdit(record)}
      onLongPress={handleLongPress}
      activeOpacity={0.7}
      style={styles.container}
    >
      <View style={styles.dateColumn}>
        <Text style={styles.dateDay}>
          {format(new Date(record.date), 'd')}
        </Text>
        <Text style={styles.dateMonth}>
          {format(new Date(record.date), 'MMM').toUpperCase()}
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.values}>{parts.join(' · ') || 'No values'}</Text>
        {record.notes && (
          <Text style={styles.notes} numberOfLines={1}>
            {record.notes}
          </Text>
        )}
      </View>

      <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dateColumn: {
    width: 44,
    alignItems: 'center',
    marginRight: 12,
  },
  dateDay: {
    ...Typography.h3,
    color: Colors.text,
    lineHeight: 22,
  },
  dateMonth: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  values: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '500',
  },
  notes: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/GrowthLogItem.tsx
git commit -m "feat: add GrowthLogItem with tap-to-edit and long-press-to-delete"
```

---

## Task 8: Add Growth Entry Screen

**Files:**
- Create: `app/(tabs)/milestones/add-growth.tsx`

- [ ] **Step 1: Create the add-growth screen**

Create `app/(tabs)/milestones/add-growth.tsx`:

```typescript
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useBabyStore } from '@/stores/babyStore';
import { useMilestoneStore } from '@/stores/milestoneStore';
import { lbToKg, inToCm, kgToLb, cmToIn } from '@/lib/utils';

type UnitMode = 'imperial' | 'metric';

function parseNumberInput(value: string): number | null {
  if (value.trim() === '') return null;
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export default function AddGrowthScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { activeBaby } = useBabyStore();
  const {
    growthRecords,
    addGrowthRecord,
    updateGrowthRecord,
  } = useMilestoneStore();

  const isEditing = !!id;
  const editingRecord = growthRecords.find((r) => r.id === id);

  // User's baby preference sets the initial unit mode
  const [unitMode, setUnitMode] = useState<UnitMode>(
    activeBaby?.preferred_units ?? 'imperial'
  );

  const [date, setDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [headCirc, setHeadCirc] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Pre-fill form if editing
  useEffect(() => {
    if (!editingRecord) return;
    setDate(new Date(editingRecord.date));
    if (editingRecord.weight_kg !== null) {
      const kg = Number(editingRecord.weight_kg);
      setWeight(
        unitMode === 'metric' ? String(kg) : String(kgToLb(kg))
      );
    }
    if (editingRecord.height_cm !== null) {
      const cm = Number(editingRecord.height_cm);
      setHeight(
        unitMode === 'metric' ? String(cm) : String(cmToIn(cm))
      );
    }
    if (editingRecord.head_circ_cm !== null) {
      const cm = Number(editingRecord.head_circ_cm);
      setHeadCirc(
        unitMode === 'metric' ? String(cm) : String(cmToIn(cm))
      );
    }
    setNotes(editingRecord.notes ?? '');
  }, [editingRecord?.id]);

  // When unit mode toggles, convert the field values so the user sees the
  // same measurement in the new unit.
  const handleUnitChange = (next: UnitMode) => {
    if (next === unitMode) return;

    const convert = (value: string, kind: 'weight' | 'length'): string => {
      const n = parseNumberInput(value);
      if (n === null) return value;
      if (kind === 'weight') {
        return next === 'metric'
          ? String(lbToKg(n))
          : String(kgToLb(n));
      }
      return next === 'metric' ? String(inToCm(n)) : String(cmToIn(n));
    };

    setWeight(convert(weight, 'weight'));
    setHeight(convert(height, 'length'));
    setHeadCirc(convert(headCirc, 'length'));
    setUnitMode(next);
  };

  const handleSave = async () => {
    if (!activeBaby) return;

    const w = parseNumberInput(weight);
    const h = parseNumberInput(height);
    const hc = parseNumberInput(headCirc);

    if (w === null && h === null && hc === null) {
      Alert.alert(
        'Missing values',
        'Please enter at least one measurement.'
      );
      return;
    }

    // Convert to canonical metric for storage
    const weight_kg = w !== null ? (unitMode === 'metric' ? w : lbToKg(w)) : null;
    const height_cm = h !== null ? (unitMode === 'metric' ? h : inToCm(h)) : null;
    const head_circ_cm =
      hc !== null ? (unitMode === 'metric' ? hc : inToCm(hc)) : null;

    setSaving(true);

    if (isEditing && editingRecord) {
      const { error } = await updateGrowthRecord(editingRecord.id, {
        date: format(date, 'yyyy-MM-dd'),
        weight_kg,
        height_cm,
        head_circ_cm,
        notes: notes.trim() || null,
      });
      setSaving(false);
      if (error) {
        Alert.alert('Save failed', error);
        return;
      }
    } else {
      const { error } = await addGrowthRecord({
        baby_id: activeBaby.id,
        date: format(date, 'yyyy-MM-dd'),
        weight_kg,
        height_cm,
        head_circ_cm,
        notes: notes.trim() || null,
      });
      setSaving(false);
      if (error) {
        Alert.alert('Save failed', error);
        return;
      }
    }

    router.back();
  };

  const weightUnit = unitMode === 'metric' ? 'kg' : 'lb';
  const lengthUnit = unitMode === 'metric' ? 'cm' : 'in';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Entry' : 'Add Measurement'}
        </Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Unit toggle */}
        <SegmentedControl
          options={[
            { id: 'imperial', label: 'Imperial (lb/in)' },
            { id: 'metric', label: 'Metric (kg/cm)' },
          ]}
          value={unitMode}
          onChange={handleUnitChange}
          style={styles.unitToggle}
        />

        {/* Date */}
        <Text style={styles.label}>Date</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateText}>
            {format(date, 'MMMM d, yyyy')}
          </Text>
          <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            maximumDate={new Date()}
            onChange={(_event, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        )}

        {/* Measurements */}
        <Input
          label={`Weight (${weightUnit})`}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <Input
          label={`Height (${lengthUnit})`}
          value={height}
          onChangeText={setHeight}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <Input
          label={`Head circumference (${lengthUnit})`}
          value={headCirc}
          onChangeText={setHeadCirc}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <Input
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Growth spurt, pediatrician visit, etc."
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />

        <Button
          title={isEditing ? 'Save Changes' : 'Add Entry'}
          onPress={handleSave}
          loading={saving}
          style={styles.saveButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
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
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  unitToggle: {
    marginBottom: 24,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  dateText: {
    ...Typography.body,
    color: Colors.text,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    marginTop: 12,
  },
});
```

- [ ] **Step 2: Install the date picker dependency**

```bash
cd /Users/indigo/programming/babybloom
npx expo install @react-native-community/datetimepicker
```

Note: This is the same package used by `(onboarding)/baby-profile.tsx` in Plan 1. If it is already installed, the command is a no-op.

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/milestones/add-growth.tsx package.json
git commit -m "feat: add growth entry screen with unit conversion and edit mode"
```

---

## Task 9: MilestoneChecklistItem Component

**Files:**
- Create: `components/features/MilestoneChecklistItem.tsx`

- [ ] **Step 1: Create the checklist item**

Create `components/features/MilestoneChecklistItem.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { MilestoneTemplate, Milestone } from '@/types/database';

interface MilestoneChecklistItemProps {
  template: MilestoneTemplate;
  achievedMilestone: Milestone | undefined;
  categoryColor: string;
  onAchieve: (
    template: MilestoneTemplate,
    date: string,
    notes: string | null
  ) => Promise<void>;
  onUnachieve: (template: MilestoneTemplate) => Promise<void>;
}

function formatAgeRange(min: number, max: number): string {
  if (max <= 24) {
    return `${min}–${max} months`;
  }
  if (min >= 24) {
    return `${Math.floor(min / 12)}–${Math.floor(max / 12)} years`;
  }
  return `${min} months – ${Math.floor(max / 12)} years`;
}

export function MilestoneChecklistItem({
  template,
  achievedMilestone,
  categoryColor,
  onAchieve,
  onUnachieve,
}: MilestoneChecklistItemProps) {
  const achieved = !!achievedMilestone;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePress = async () => {
    if (achieved) {
      // Unmark immediately — no confirmation needed; it's reversible
      await onUnachieve(template);
    } else {
      setDate(new Date());
      setNotes('');
      setSheetVisible(true);
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    await onAchieve(template, format(date, 'yyyy-MM-dd'), notes.trim() || null);
    setSaving(false);
    setSheetVisible(false);
  };

  return (
    <>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.7}
        style={[
          styles.container,
          achieved && { backgroundColor: categoryColor + '12' },
        ]}
      >
        <View
          style={[
            styles.checkbox,
            { borderColor: categoryColor },
            achieved && { backgroundColor: categoryColor },
          ]}
        >
          {achieved && (
            <Ionicons name="checkmark" size={16} color={Colors.surface} />
          )}
        </View>

        <View style={styles.content}>
          <Text
            style={[styles.title, achieved && styles.titleAchieved]}
            numberOfLines={2}
          >
            {template.title}
          </Text>
          <Text style={styles.age}>
            {formatAgeRange(template.age_range_min_months, template.age_range_max_months)}
          </Text>
          {achieved && achievedMilestone?.date && (
            <Text style={[styles.achievedOn, { color: categoryColor }]}>
              ✓ {format(new Date(achievedMilestone.date), 'MMM d, yyyy')}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      <BottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
      >
        <Text style={styles.sheetTitle}>Mark as achieved</Text>
        <Text style={styles.sheetSubtitle}>{template.title}</Text>

        <Text style={styles.sheetLabel}>When?</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateText}>{format(date, 'MMMM d, yyyy')}</Text>
          <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            maximumDate={new Date()}
            onChange={(_event, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        )}

        <Input
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="First time, where it happened…"
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />

        <Button
          title="Save"
          onPress={handleConfirm}
          loading={saving}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  content: {
    flex: 1,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '500',
  },
  titleAchieved: {
    color: Colors.textSecondary,
  },
  age: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  achievedOn: {
    ...Typography.caption,
    fontWeight: '600',
    marginTop: 4,
  },
  sheetTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 4,
  },
  sheetSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  sheetLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  dateText: {
    ...Typography.body,
    color: Colors.text,
  },
  notesInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/MilestoneChecklistItem.tsx
git commit -m "feat: add MilestoneChecklistItem with achievement bottom sheet"
```

---

## Task 10: MilestoneTimelineItem Component

**Files:**
- Create: `components/features/MilestoneTimelineItem.tsx`

- [ ] **Step 1: Create the timeline item**

Create `components/features/MilestoneTimelineItem.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Milestone, MilestoneCategory } from '@/types/database';

interface MilestoneTimelineItemProps {
  milestone: Milestone;
  isFirst: boolean;
  isLast: boolean;
  onDelete: (milestone: Milestone) => void;
}

function categoryColor(category: MilestoneCategory): string {
  return Colors.milestone[category];
}

function categoryLabel(category: MilestoneCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export function MilestoneTimelineItem({
  milestone,
  isFirst,
  isLast,
  onDelete,
}: MilestoneTimelineItemProps) {
  const color = categoryColor(milestone.category);

  const handleLongPress = () => {
    Alert.alert('Delete milestone?', `"${milestone.title}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onDelete(milestone),
      },
    ]);
  };

  return (
    <TouchableOpacity
      onLongPress={handleLongPress}
      activeOpacity={0.8}
      style={styles.row}
    >
      {/* Left rail with dot + line */}
      <View style={styles.rail}>
        <View style={[styles.line, isFirst && { top: 18 }]} />
        {isLast && <View style={[styles.line, styles.lineHide]} />}
        <View style={[styles.dot, { backgroundColor: color }]} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {milestone.date && (
          <Text style={styles.date}>
            {format(new Date(milestone.date), 'MMM d, yyyy')}
          </Text>
        )}
        <View style={[styles.categoryChip, { backgroundColor: color + '20' }]}>
          <Text style={[styles.categoryText, { color }]}>
            {categoryLabel(milestone.category)}
          </Text>
        </View>
        <Text style={styles.title}>{milestone.title}</Text>
        {milestone.notes && (
          <Text style={styles.notes} numberOfLines={3}>
            {milestone.notes}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingLeft: 4,
  },
  rail: {
    width: 28,
    alignItems: 'center',
    position: 'relative',
  },
  line: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.borderLight,
  },
  lineHide: {
    bottom: '50%',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 14,
    borderWidth: 3,
    borderColor: Colors.background,
    zIndex: 1,
  },
  content: {
    flex: 1,
    paddingBottom: 16,
    paddingLeft: 8,
  },
  date: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  categoryChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 6,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    fontSize: 10,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  notes: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/MilestoneTimelineItem.tsx
git commit -m "feat: add MilestoneTimelineItem with category-colored rail"
```

---

## Task 11: Add Custom Milestone Screen

**Files:**
- Create: `app/(tabs)/milestones/add-milestone.tsx`

- [ ] **Step 1: Create the custom milestone screen**

Create `app/(tabs)/milestones/add-milestone.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useBabyStore } from '@/stores/babyStore';
import { useMilestoneStore } from '@/stores/milestoneStore';
import { MilestoneCategory } from '@/types/database';

const CATEGORIES: { id: MilestoneCategory; label: string }[] = [
  { id: 'physical', label: 'Physical' },
  { id: 'language', label: 'Language' },
  { id: 'cognitive', label: 'Cognitive' },
  { id: 'social', label: 'Social' },
];

export default function AddMilestoneScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const { addMilestone } = useMilestoneStore();
  const { category: initialCategory } = useLocalSearchParams<{
    category?: MilestoneCategory;
  }>();

  const [category, setCategory] = useState<MilestoneCategory>(
    initialCategory ?? 'physical'
  );
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!activeBaby) return;
    if (title.trim().length < 2) {
      Alert.alert('Missing title', 'Please enter a milestone title.');
      return;
    }

    setSaving(true);
    const { error } = await addMilestone({
      baby_id: activeBaby.id,
      date: format(date, 'yyyy-MM-dd'),
      category,
      title: title.trim(),
      notes: notes.trim() || null,
      photo_url: null,
      is_suggested: false,
      suggested_template_id: null,
    });
    setSaving(false);

    if (error) {
      Alert.alert('Save failed', error);
      return;
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom Milestone</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((c) => {
            const selected = category === c.id;
            const color = Colors.milestone[c.id];
            return (
              <TouchableOpacity
                key={c.id}
                onPress={() => setCategory(c.id)}
                activeOpacity={0.7}
                style={[
                  styles.categoryButton,
                  selected && { backgroundColor: color + '20', borderColor: color },
                ]}
              >
                <View style={[styles.categoryDot, { backgroundColor: color }]} />
                <Text
                  style={[
                    styles.categoryText,
                    selected && { color, fontWeight: '700' },
                  ]}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Input
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="First steps, waved goodbye, etc."
        />

        <Text style={styles.label}>Date</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateText}>
            {format(date, 'MMMM d, yyyy')}
          </Text>
          <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            maximumDate={new Date()}
            onChange={(_event, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        )}

        <Input
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Details, feelings, context…"
          multiline
          numberOfLines={4}
          style={styles.notesInput}
        />

        <Button
          title="Save Milestone"
          onPress={handleSave}
          loading={saving}
          style={styles.saveButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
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
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  dateText: {
    ...Typography.body,
    color: Colors.text,
  },
  notesInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    marginTop: 12,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/milestones/add-milestone.tsx
git commit -m "feat: add custom milestone form screen"
```

---

## Task 12: Milestones Tab Home Screen

**Files:**
- Modify: `app/(tabs)/milestones/index.tsx` (replace placeholder from Plan 1 Task 13)

- [ ] **Step 1: Replace the placeholder with the full screen**

Replace the contents of `app/(tabs)/milestones/index.tsx`:

```typescript
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useMilestoneStore } from '@/stores/milestoneStore';
import { getCachedMilestoneTemplates } from '@/services/contentSync';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { LatestStatsCard } from '@/components/features/LatestStatsCard';
import { GrowthChart } from '@/components/features/GrowthChart';
import { GrowthLogItem } from '@/components/features/GrowthLogItem';
import { MilestoneChecklistItem } from '@/components/features/MilestoneChecklistItem';
import { MilestoneTimelineItem } from '@/components/features/MilestoneTimelineItem';
import {
  GrowthRecord,
  Milestone,
  MilestoneCategory,
  MilestoneTemplate,
} from '@/types/database';

type TopSegment = 'growth' | 'milestones';
type MilestoneSegment = 'checklist' | 'timeline';

const MILESTONE_CATEGORIES: {
  id: MilestoneCategory;
  label: string;
}[] = [
  { id: 'physical', label: 'Physical' },
  { id: 'language', label: 'Language' },
  { id: 'cognitive', label: 'Cognitive' },
  { id: 'social', label: 'Social' },
];

export default function MilestonesScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    growthRecords,
    growthLoading,
    fetchGrowthRecords,
    deleteGrowthRecord,
    milestones,
    milestonesLoading,
    fetchMilestones,
    markTemplateAchieved,
    unmarkTemplateAchieved,
    isTemplateAchieved,
    deleteMilestone,
  } = useMilestoneStore();

  const [topSegment, setTopSegment] = useState<TopSegment>('growth');
  const [milestoneSegment, setMilestoneSegment] =
    useState<MilestoneSegment>('checklist');
  const [timelineFilter, setTimelineFilter] =
    useState<MilestoneCategory | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const units = activeBaby?.preferred_units ?? 'imperial';

  // Load data on mount / baby change
  useEffect(() => {
    if (!activeBaby) return;
    fetchGrowthRecords(activeBaby.id);
    fetchMilestones(activeBaby.id);
  }, [activeBaby?.id]);

  const handlePullRefresh = useCallback(async () => {
    if (!activeBaby) return;
    setRefreshing(true);
    await Promise.all([
      fetchGrowthRecords(activeBaby.id),
      fetchMilestones(activeBaby.id),
    ]);
    setRefreshing(false);
  }, [activeBaby?.id]);

  // Load templates from the MMKV cache once per render
  const templates = useMemo(() => getCachedMilestoneTemplates(), [activeBaby?.id]);

  // Group templates by category, sort each group by typical age
  const templatesByCategory = useMemo(() => {
    const grouped: Record<MilestoneCategory, MilestoneTemplate[]> = {
      physical: [],
      language: [],
      cognitive: [],
      social: [],
    };
    for (const t of templates) {
      const cat = t.category as MilestoneCategory;
      if (grouped[cat]) grouped[cat].push(t);
    }
    for (const cat of Object.keys(grouped) as MilestoneCategory[]) {
      grouped[cat].sort((a, b) => a.age_range_min_months - b.age_range_min_months);
    }
    return grouped;
  }, [templates]);

  // Timeline data: sort all milestones descending by date
  const timelineMilestones = useMemo(() => {
    const sorted = [...milestones].sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    });
    if (timelineFilter) {
      return sorted.filter((m) => m.category === timelineFilter);
    }
    return sorted;
  }, [milestones, timelineFilter]);

  if (!activeBaby) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Milestones & Growth</Text>
      </View>

      <View style={styles.topSegmentContainer}>
        <SegmentedControl<TopSegment>
          options={[
            { id: 'growth', label: 'Growth' },
            { id: 'milestones', label: 'Milestones' },
          ]}
          value={topSegment}
          onChange={setTopSegment}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {topSegment === 'growth' ? (
          <GrowthView
            records={growthRecords}
            loading={growthLoading}
            units={units}
            dateOfBirth={activeBaby.date_of_birth}
            onAddEntry={() => router.push('/(tabs)/milestones/add-growth')}
            onEditRecord={(r) =>
              router.push({
                pathname: '/(tabs)/milestones/add-growth',
                params: { id: r.id },
              })
            }
            onDeleteRecord={(r) => deleteGrowthRecord(r.id)}
          />
        ) : (
          <MilestonesView
            segment={milestoneSegment}
            onSegmentChange={setMilestoneSegment}
            templatesByCategory={templatesByCategory}
            loading={milestonesLoading}
            timelineMilestones={timelineMilestones}
            timelineFilter={timelineFilter}
            onTimelineFilterChange={setTimelineFilter}
            onAchieveTemplate={async (template, date, notes) => {
              await markTemplateAchieved(
                activeBaby.id,
                template.id,
                template.category as MilestoneCategory,
                template.title,
                date,
                notes
              );
            }}
            onUnachieveTemplate={async (template) => {
              await unmarkTemplateAchieved(activeBaby.id, template.id);
            }}
            onDeleteMilestone={(m) => deleteMilestone(m.id)}
            isTemplateAchieved={isTemplateAchieved}
            onAddCustom={(category) =>
              router.push({
                pathname: '/(tabs)/milestones/add-milestone',
                params: { category },
              })
            }
          />
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

// --------------------------------------------------------
// Growth sub-view
// --------------------------------------------------------

interface GrowthViewProps {
  records: GrowthRecord[];
  loading: boolean;
  units: 'imperial' | 'metric';
  dateOfBirth: string;
  onAddEntry: () => void;
  onEditRecord: (r: GrowthRecord) => void;
  onDeleteRecord: (r: GrowthRecord) => void;
}

function GrowthView({
  records,
  loading,
  units,
  dateOfBirth,
  onAddEntry,
  onEditRecord,
  onDeleteRecord,
}: GrowthViewProps) {
  const sortedDesc = useMemo(
    () => [...records].sort((a, b) => b.date.localeCompare(a.date)),
    [records]
  );

  return (
    <View style={styles.subView}>
      <LatestStatsCard records={records} units={units} />

      <Button
        title="+ Add Measurement"
        onPress={onAddEntry}
        variant="primary"
        style={styles.addButton}
      />

      <Text style={styles.sectionHeader}>Charts</Text>
      <GrowthChart
        records={records}
        metric="weight"
        units={units}
        dateOfBirth={dateOfBirth}
      />
      <GrowthChart
        records={records}
        metric="height"
        units={units}
        dateOfBirth={dateOfBirth}
      />

      <Text style={styles.sectionHeader}>Log</Text>
      {loading && records.length === 0 ? (
        <Text style={styles.emptyText}>Loading…</Text>
      ) : sortedDesc.length === 0 ? (
        <Text style={styles.emptyText}>
          No measurements yet. Add your first entry above.
        </Text>
      ) : (
        sortedDesc.map((record) => (
          <GrowthLogItem
            key={record.id}
            record={record}
            units={units}
            onEdit={onEditRecord}
            onDelete={onDeleteRecord}
          />
        ))
      )}
    </View>
  );
}

// --------------------------------------------------------
// Milestones sub-view (Checklist | Timeline)
// --------------------------------------------------------

interface MilestonesViewProps {
  segment: MilestoneSegment;
  onSegmentChange: (s: MilestoneSegment) => void;
  templatesByCategory: Record<MilestoneCategory, MilestoneTemplate[]>;
  loading: boolean;
  timelineMilestones: Milestone[];
  timelineFilter: MilestoneCategory | null;
  onTimelineFilterChange: (c: MilestoneCategory | null) => void;
  onAchieveTemplate: (
    template: MilestoneTemplate,
    date: string,
    notes: string | null
  ) => Promise<void>;
  onUnachieveTemplate: (template: MilestoneTemplate) => Promise<void>;
  onDeleteMilestone: (m: Milestone) => void;
  isTemplateAchieved: (templateId: string) => Milestone | undefined;
  onAddCustom: (category: MilestoneCategory) => void;
}

function MilestonesView({
  segment,
  onSegmentChange,
  templatesByCategory,
  loading,
  timelineMilestones,
  timelineFilter,
  onTimelineFilterChange,
  onAchieveTemplate,
  onUnachieveTemplate,
  onDeleteMilestone,
  isTemplateAchieved,
  onAddCustom,
}: MilestonesViewProps) {
  return (
    <View style={styles.subView}>
      <SegmentedControl<MilestoneSegment>
        options={[
          { id: 'checklist', label: 'Checklist' },
          { id: 'timeline', label: 'Timeline' },
        ]}
        value={segment}
        onChange={onSegmentChange}
        style={styles.innerSegment}
      />

      {segment === 'checklist' ? (
        <>
          {MILESTONE_CATEGORIES.map((cat) => {
            const list = templatesByCategory[cat.id];
            const color = Colors.milestone[cat.id];
            return (
              <View key={cat.id} style={styles.categorySection}>
                <View style={styles.categoryHeader}>
                  <View style={[styles.categoryDot, { backgroundColor: color }]} />
                  <Text style={styles.categoryHeaderText}>{cat.label}</Text>
                </View>

                {list.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No templates loaded for this category.
                  </Text>
                ) : (
                  list.map((template) => (
                    <MilestoneChecklistItem
                      key={template.id}
                      template={template}
                      achievedMilestone={isTemplateAchieved(template.id)}
                      categoryColor={color}
                      onAchieve={async (t, date, notes) => {
                        await onAchieveTemplate(t, date, notes);
                      }}
                      onUnachieve={async (t) => {
                        await onUnachieveTemplate(t);
                      }}
                    />
                  ))
                )}

                <TouchableOpacity
                  onPress={() => onAddCustom(cat.id)}
                  style={styles.addCustomButton}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={18} color={color} />
                  <Text style={[styles.addCustomText, { color }]}>
                    Add Custom Milestone
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      ) : (
        <>
          {/* Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Chip
              label="All"
              selected={timelineFilter === null}
              onPress={() => onTimelineFilterChange(null)}
            />
            {MILESTONE_CATEGORIES.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.label}
                selected={timelineFilter === cat.id}
                onPress={() =>
                  onTimelineFilterChange(
                    timelineFilter === cat.id ? null : cat.id
                  )
                }
                color={Colors.milestone[cat.id]}
              />
            ))}
          </ScrollView>

          {loading && timelineMilestones.length === 0 ? (
            <Text style={styles.emptyText}>Loading…</Text>
          ) : timelineMilestones.length === 0 ? (
            <Text style={styles.emptyText}>
              No milestones recorded yet. Start with the checklist or add a
              custom one.
            </Text>
          ) : (
            timelineMilestones.map((m, i) => (
              <MilestoneTimelineItem
                key={m.id}
                milestone={m}
                isFirst={i === 0}
                isLast={i === timelineMilestones.length - 1}
                onDelete={onDeleteMilestone}
              />
            ))
          )}
        </>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
  },
  headerTitle: {
    ...Typography.h1,
    color: Colors.text,
  },
  topSegmentContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  subView: {
    gap: 0,
  },
  addButton: {
    marginVertical: 16,
  },
  sectionHeader: {
    ...Typography.h3,
    color: Colors.text,
    marginTop: 16,
    marginBottom: 12,
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  innerSegment: {
    marginBottom: 16,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  categoryHeaderText: {
    ...Typography.h3,
    color: Colors.text,
  },
  addCustomButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: 12,
  },
  addCustomText: {
    ...Typography.bodySmall,
    fontWeight: '600',
  },
  chipsRow: {
    paddingBottom: 12,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/milestones/index.tsx
git commit -m "feat: build Milestones tab home with Growth and Milestones views"
```

---

## Task 13: Milestones Stack Layout

**Files:**
- Create: `app/(tabs)/milestones/_layout.tsx`

- [ ] **Step 1: Create the stack layout**

Create `app/(tabs)/milestones/_layout.tsx`:

```typescript
import { Stack } from 'expo-router';

export default function MilestonesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="add-growth"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="add-milestone"
        options={{
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/milestones/_layout.tsx
git commit -m "feat: add Milestones tab stack layout with modal screens"
```

---

## Task 14: Verify the Full Milestones Tab Works

- [ ] **Step 1: Run TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors. Common issues:
- If `victory-native` types are missing, confirm `npm ls victory-native` shows it installed
- If `react-native-svg` types are missing, reinstall with `npx expo install react-native-svg`

- [ ] **Step 2: Run tests**

```bash
cd /Users/indigo/programming/babybloom
npx jest __tests__/lib/utils.test.ts
```

Expected: all 11 tests PASS.

- [ ] **Step 3: Start the dev server**

```bash
cd /Users/indigo/programming/babybloom
npx expo start
```

- [ ] **Step 4: Manual QA — Growth sub-view**

In the simulator, navigate to the Milestones tab and verify:

1. Top segmented control shows "Growth | Milestones", Growth is selected by default
2. "Latest Measurements" card shows "No measurements yet" initially
3. Tapping "+ Add Measurement" opens the modal
4. In the modal, the unit toggle defaults to the baby's preferred units
5. Toggling between imperial and metric converts values in each field in place
6. Entering a weight only, a height only, or all three saves successfully
7. Attempting to save with all fields empty shows "Missing values" alert
8. After saving, Latest Measurements card updates with the new value
9. Weight chart shows "Add one more measurement…" until 2 points exist; then renders a line
10. Height chart behaves the same
11. Growth Log shows entries in reverse-chronological order
12. Tapping a log row opens the add-growth modal in edit mode with pre-filled values
13. Long-pressing a log row shows "Delete Entry?" confirmation
14. Confirming delete removes the row and updates charts + latest card

- [ ] **Step 5: Manual QA — Milestones sub-view**

Switch to the "Milestones" segment and verify:

1. Inner segmented control shows "Checklist | Timeline", Checklist is selected by default
2. Four category sections render: Physical (blue), Language (green), Cognitive (purple), Social (orange)
3. Each section shows milestone templates from the MMKV cache (seeded in Plan 1)
4. Tapping an unchecked item opens the "Mark as achieved" bottom sheet
5. In the sheet, picking a date and saving marks the item as achieved — checkbox fills with the category color and shows the achieved date
6. Tapping an achieved item immediately un-marks it
7. Tapping "Add Custom Milestone" under a category opens the custom milestone modal with the category pre-selected
8. Saving a custom milestone makes it appear in the Timeline view but not the checklist (custom milestones have no `suggested_template_id`)
9. Switching to Timeline shows all achieved + custom milestones sorted newest-first
10. Filter chips (All, Physical, Language, Cognitive, Social) filter the timeline correctly
11. Each timeline entry shows a colored dot, category chip, date, title, and notes
12. Long-pressing a timeline entry shows "Delete milestone?" and removes it on confirm

- [ ] **Step 6: Verify unit preference persistence**

1. Open the add-growth modal, toggle units to metric, enter a weight of `5`, save
2. Latest Measurements should show weight in the baby's preferred unit (e.g., "11 lb" if imperial)
3. Open the Growth chart — the y-axis should be in the baby's preferred unit

- [ ] **Step 7: Final commit**

```bash
cd /Users/indigo/programming/babybloom
git add -A
git commit -m "chore: Milestones tab complete — growth tracking, charts, milestone checklist & timeline"
```

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | Install victory-native + react-native-svg | `package.json` |
| 2 | SegmentedControl UI primitive | `components/ui/SegmentedControl.tsx` |
| 3 | Unit conversion tests | `__tests__/lib/utils.test.ts` |
| 4 | Milestone store (growth + milestones) | `stores/milestoneStore.ts` |
| 5 | LatestStatsCard component | `components/features/LatestStatsCard.tsx` |
| 6 | GrowthChart component | `components/features/GrowthChart.tsx` |
| 7 | GrowthLogItem component | `components/features/GrowthLogItem.tsx` |
| 8 | Add Growth Entry screen | `app/(tabs)/milestones/add-growth.tsx` |
| 9 | MilestoneChecklistItem component | `components/features/MilestoneChecklistItem.tsx` |
| 10 | MilestoneTimelineItem component | `components/features/MilestoneTimelineItem.tsx` |
| 11 | Add Custom Milestone screen | `app/(tabs)/milestones/add-milestone.tsx` |
| 12 | Milestones tab home screen | `app/(tabs)/milestones/index.tsx` |
| 13 | Milestones stack layout | `app/(tabs)/milestones/_layout.tsx` |
| 14 | Verify everything works | Manual testing + tsc + jest |
