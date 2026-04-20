# Plan 5: Journal & Letters Tab — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Journal tab — a reverse-chronological feed of journal entries and letters with two distinct visual treatments, a daily prompt card driven by the MMKV-cached prompts library, a 14-day mood strip, filter chips (All / Journal / Letters), full-text search, three creation flows (free-form entry, letter, template), a mood selector with 8 options, and device-native voice transcription via `expo-speech-recognition`.

**Architecture:** A single `journalStore` owns the list of entries for the active baby and handles CRUD against `journal_entries` in Supabase. Journal prompts and templates come from the MMKV content cache (seeded in Plan 1) via `getCachedJournalPrompts` / `getCachedJournalTemplates`. Prompt dismissals are tracked in MMKV (not Supabase) through the existing `ContentCache.getDismissedPrompts` / `setDismissedPrompts` helpers. The feed, search, and mood strip all compute from the in-memory entries list — no server-side filtering for MVP. Letters render on a warm parchment-tinted `Card` variant to distinguish them visually from journal cards. Voice input populates the content field; the parent reviews and edits before saving, and a `voice_transcribed` flag is persisted on the entry.

**Tech Stack:** Expo Router, Zustand, Supabase JS, MMKV, date-fns, expo-speech-recognition, @expo/vector-icons, TypeScript

**Design Spec:** `docs/superpowers/specs/2026-04-09-babybloom-mvp-design.md` (Section 8)

**Depends on:** Plan 1 (Foundation — types, mmkv helpers, auth/baby stores, seed data), Plan 2 (UI primitives — Card, BottomSheet, Chip)

---

## File Structure

```
babybloom/
├── app/
│   └── (tabs)/
│       └── journal/
│           ├── _layout.tsx                    # Stack layout (Create)
│           ├── index.tsx                      # Main feed with filters + mood strip (Modify)
│           ├── new-entry.tsx                  # Journal or letter form (Create)
│           ├── new-template.tsx               # Template picker + form (Create)
│           └── entry/[id].tsx                 # Read-only entry detail (Create)
├── components/
│   └── features/
│       ├── JournalEntryCard.tsx               # Regular journal card (Create)
│       ├── LetterCard.tsx                     # Parchment-styled letter card (Create)
│       ├── DailyPromptCard.tsx                # "[Baby] wants to know..." card (Create)
│       ├── MoodStrip.tsx                      # Last 14 days horizontal strip (Create)
│       ├── MoodSelector.tsx                   # 8-emoji single-select (Create)
│       ├── NewEntryFab.tsx                    # FAB with 3-option action sheet (Create)
│       └── VoiceInputButton.tsx               # Mic icon + expo-speech-recognition (Create)
├── constants/
│   └── moods.ts                               # Mood enum, emojis, labels (Create)
├── services/
│   └── dailyPrompt.ts                         # Selects daily prompt from cache (Create)
├── stores/
│   └── journalStore.ts                        # Entries CRUD + search (Create)
└── __tests__/
    └── services/
        └── dailyPrompt.test.ts                # Daily prompt selection tests (Create)
```

---

## Task 1: Install expo-speech-recognition

**Files:**
- Modify: `package.json`, `app.json`

- [ ] **Step 1: Install expo-speech-recognition**

```bash
cd /Users/indigo/programming/babybloom
npx expo install expo-speech-recognition
```

Expected: `expo-speech-recognition` added to `dependencies` in `package.json`.

- [ ] **Step 2: Add microphone + speech permissions to app.json**

Open `app.json` and add the plugin entry + iOS permission strings inside `expo.plugins` (create the array if absent) and `expo.ios.infoPlist`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-speech-recognition",
        {
          "microphonePermission": "BabyBloom needs microphone access so you can dictate journal entries.",
          "speechRecognitionPermission": "BabyBloom uses on-device speech recognition to transcribe journal entries."
        }
      ]
    ],
    "ios": {
      "infoPlist": {
        "NSMicrophoneUsageDescription": "BabyBloom needs microphone access so you can dictate journal entries.",
        "NSSpeechRecognitionUsageDescription": "BabyBloom uses on-device speech recognition to transcribe journal entries."
      }
    },
    "android": {
      "permissions": [
        "android.permission.RECORD_AUDIO"
      ]
    }
  }
}
```

If `plugins`, `ios.infoPlist`, or `android.permissions` already exist, **merge** these entries — do not overwrite existing entries.

- [ ] **Step 3: Verify the install**

```bash
cd /Users/indigo/programming/babybloom
node -e "console.log(Object.keys(require('expo-speech-recognition')).slice(0,5))"
```

Expected: prints an array including `ExpoSpeechRecognitionModule` or a similar exported symbol.

- [ ] **Step 4: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add package.json package-lock.json app.json
git commit -m "chore: install expo-speech-recognition and add mic/speech permissions"
```

---

## Task 2: Moods Constant

**Files:**
- Create: `constants/moods.ts`

- [ ] **Step 1: Create moods constant**

Create `constants/moods.ts`:

```typescript
import { Colors } from './colors';

export type MoodKey =
  | 'happy'
  | 'tired'
  | 'anxious'
  | 'loving'
  | 'frustrated'
  | 'sad'
  | 'strong'
  | 'reflective';

export interface MoodOption {
  key: MoodKey;
  emoji: string;
  label: string;
  color: string;
}

export const MOODS: readonly MoodOption[] = [
  { key: 'happy', emoji: '😊', label: 'Happy', color: Colors.mood.happy },
  { key: 'tired', emoji: '😴', label: 'Tired', color: Colors.mood.tired },
  { key: 'anxious', emoji: '😰', label: 'Anxious', color: Colors.mood.anxious },
  { key: 'loving', emoji: '🥰', label: 'Loving', color: Colors.mood.loving },
  { key: 'frustrated', emoji: '😤', label: 'Frustrated', color: Colors.mood.frustrated },
  { key: 'sad', emoji: '😢', label: 'Sad', color: Colors.mood.sad },
  { key: 'strong', emoji: '💪', label: 'Strong', color: Colors.mood.strong },
  { key: 'reflective', emoji: '🤔', label: 'Reflective', color: Colors.mood.reflective },
] as const;

/**
 * Look up a mood by its key. Returns undefined for unknown keys.
 */
export function getMood(key: string | null | undefined): MoodOption | undefined {
  if (!key) return undefined;
  return MOODS.find((m) => m.key === key);
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add constants/moods.ts
git commit -m "feat: add mood constant with 8 options and lookup helper"
```

---

## Task 3: Daily Prompt Selection Service + Tests

**Files:**
- Create: `services/dailyPrompt.ts`, `__tests__/services/dailyPrompt.test.ts`

- [ ] **Step 1: Write failing test**

Create `__tests__/services/dailyPrompt.test.ts`:

```typescript
import { pickDailyPrompt } from '@/services/dailyPrompt';
import { JournalPrompt } from '@/types/database';

const mkPrompt = (id: string): JournalPrompt => ({
  id,
  prompt_text: `Prompt ${id}`,
  theme: 'memories',
  is_active: true,
});

describe('pickDailyPrompt', () => {
  it('returns null when there are no prompts', () => {
    expect(pickDailyPrompt([], [], 'seed-1')).toBeNull();
  });

  it('returns a prompt that is not in the dismissed list', () => {
    const prompts = [mkPrompt('a'), mkPrompt('b'), mkPrompt('c')];
    const picked = pickDailyPrompt(prompts, ['a', 'b'], 'seed-1');
    expect(picked?.id).toBe('c');
  });

  it('returns the same prompt for the same seed (stable per-day)', () => {
    const prompts = [mkPrompt('a'), mkPrompt('b'), mkPrompt('c'), mkPrompt('d')];
    const first = pickDailyPrompt(prompts, [], '2026-04-09');
    const second = pickDailyPrompt(prompts, [], '2026-04-09');
    expect(first?.id).toBe(second?.id);
  });

  it('returns a different prompt for a different seed (over time)', () => {
    const prompts = Array.from({ length: 20 }, (_, i) => mkPrompt(String(i)));
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const picked = pickDailyPrompt(prompts, [], `seed-${i}`);
      if (picked) seen.add(picked.id);
    }
    // At least two distinct prompts should appear across 10 seeds.
    expect(seen.size).toBeGreaterThan(1);
  });

  it('skips inactive prompts', () => {
    const prompts: JournalPrompt[] = [
      { id: 'a', prompt_text: 'a', theme: null, is_active: false },
      { id: 'b', prompt_text: 'b', theme: null, is_active: true },
    ];
    const picked = pickDailyPrompt(prompts, [], 'x');
    expect(picked?.id).toBe('b');
  });

  it('falls back to the full active pool when every prompt is dismissed', () => {
    const prompts = [mkPrompt('a'), mkPrompt('b')];
    const picked = pickDailyPrompt(prompts, ['a', 'b'], 'seed-1');
    expect(picked).not.toBeNull();
    expect(['a', 'b']).toContain(picked!.id);
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
cd /Users/indigo/programming/babybloom
npx jest __tests__/services/dailyPrompt.test.ts
```

Expected: FAIL (module not found — `services/dailyPrompt.ts` does not exist yet).

- [ ] **Step 3: Implement the service**

Create `services/dailyPrompt.ts`:

```typescript
import { JournalPrompt } from '@/types/database';

/**
 * Deterministic tiny string hash. Same seed → same index.
 * Used so a user sees the same "prompt of the day" on every app open.
 */
function hashString(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  // Force positive
  return Math.abs(hash);
}

/**
 * Pick a daily prompt from the cached library.
 *
 * Rules:
 * - Only active prompts are eligible.
 * - Prompts in `dismissedIds` are filtered out.
 * - If all active prompts are dismissed, we fall back to the full active pool
 *   rather than returning null, so the user always sees *something*.
 * - Selection is deterministic for a given (pool, seed) pair so the UI is
 *   stable across re-renders within the same day.
 */
export function pickDailyPrompt(
  prompts: JournalPrompt[],
  dismissedIds: string[],
  seed: string
): JournalPrompt | null {
  const active = prompts.filter((p) => p.is_active);
  if (active.length === 0) return null;

  const dismissedSet = new Set(dismissedIds);
  const eligible = active.filter((p) => !dismissedSet.has(p.id));
  const pool = eligible.length > 0 ? eligible : active;

  const index = hashString(seed) % pool.length;
  return pool[index];
}
```

- [ ] **Step 4: Run the test and verify it passes**

```bash
cd /Users/indigo/programming/babybloom
npx jest __tests__/services/dailyPrompt.test.ts
```

Expected: PASS — all six test cases green.

- [ ] **Step 5: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add services/dailyPrompt.ts __tests__/services/dailyPrompt.test.ts
git commit -m "feat: add daily prompt selection service with deterministic seeding"
```

---

## Task 4: Journal Store

**Files:**
- Create: `stores/journalStore.ts`

- [ ] **Step 1: Create journal store**

Create `stores/journalStore.ts`:

```typescript
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { JournalEntry, JournalEntryInsert, JournalEntryType } from '@/types/database';

export type EntryFilter = 'all' | 'journal' | 'letter';

interface JournalState {
  entries: JournalEntry[];
  loading: boolean;
  filter: EntryFilter;
  searchQuery: string;

  // Actions
  loadEntries: (babyId: string) => Promise<void>;
  addEntry: (input: JournalEntryInsert) => Promise<JournalEntry | null>;
  updateEntry: (id: string, patch: Partial<JournalEntryInsert>) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  setFilter: (filter: EntryFilter) => void;
  setSearchQuery: (query: string) => void;
  getFilteredEntries: () => JournalEntry[];
  getEntryById: (id: string) => JournalEntry | undefined;
  getRecentMoods: (days: number) => Array<{ date: string; mood: string | null }>;
}

function normalizeQuery(q: string): string {
  return q.trim().toLowerCase();
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  loading: false,
  filter: 'all',
  searchQuery: '',

  loadEntries: async (babyId) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('baby_id', babyId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load journal entries:', error);
      set({ loading: false });
      return;
    }
    set({ entries: (data ?? []) as JournalEntry[], loading: false });
  },

  addEntry: async (input) => {
    const { data, error } = await supabase
      .from('journal_entries')
      .insert(input)
      .select()
      .single();

    if (error || !data) {
      console.error('Failed to create journal entry:', error);
      return null;
    }
    const entry = data as JournalEntry;
    set({ entries: [entry, ...get().entries] });
    return entry;
  },

  updateEntry: async (id, patch) => {
    const { data, error } = await supabase
      .from('journal_entries')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      console.error('Failed to update journal entry:', error);
      return;
    }
    const updated = data as JournalEntry;
    set({
      entries: get()
        .entries.map((e) => (e.id === id ? updated : e))
        // Re-sort in case date changed
        .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)),
    });
  },

  deleteEntry: async (id) => {
    const { error } = await supabase.from('journal_entries').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete journal entry:', error);
      return;
    }
    set({ entries: get().entries.filter((e) => e.id !== id) });
  },

  setFilter: (filter) => set({ filter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  getFilteredEntries: () => {
    const { entries, filter, searchQuery } = get();
    const query = normalizeQuery(searchQuery);
    return entries.filter((e) => {
      if (filter !== 'all' && e.entry_type !== (filter as JournalEntryType)) {
        return false;
      }
      if (query.length === 0) return true;
      const title = (e.title ?? '').toLowerCase();
      const content = e.content.toLowerCase();
      return title.includes(query) || content.includes(query);
    });
  },

  getEntryById: (id) => get().entries.find((e) => e.id === id),

  getRecentMoods: (days) => {
    const today = new Date();
    const result: Array<{ date: string; mood: string | null }> = [];
    // Build a map from date → most recent mood that day
    const byDate = new Map<string, string | null>();
    for (const e of get().entries) {
      if (!byDate.has(e.date)) {
        byDate.set(e.date, e.mood);
      }
    }
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({ date: key, mood: byDate.get(key) ?? null });
    }
    return result;
  },
}));
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors. (If `JournalEntryType` is not exported from `types/database`, it is defined in Plan 1 Task 6 and should be present already.)

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add stores/journalStore.ts
git commit -m "feat: add journal store with CRUD, filter, search, and mood helpers"
```

---

## Task 5: MoodSelector Component

**Files:**
- Create: `components/features/MoodSelector.tsx`

- [ ] **Step 1: Create MoodSelector**

Create `components/features/MoodSelector.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MOODS, MoodKey } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface MoodSelectorProps {
  value: MoodKey | null;
  onChange: (mood: MoodKey | null) => void;
}

export function MoodSelector({ value, onChange }: MoodSelectorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>How are you feeling?</Text>
      <View style={styles.grid}>
        {MOODS.map((mood) => {
          const selected = value === mood.key;
          return (
            <TouchableOpacity
              key={mood.key}
              onPress={() => onChange(selected ? null : mood.key)}
              activeOpacity={0.7}
              style={[
                styles.item,
                selected && {
                  backgroundColor: mood.color + '22',
                  borderColor: mood.color,
                },
              ]}
            >
              <Text style={styles.emoji}>{mood.emoji}</Text>
              <Text
                style={[
                  styles.itemLabel,
                  selected && { color: Colors.text, fontWeight: '700' },
                ]}
              >
                {mood.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  item: {
    width: '23%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  emoji: {
    fontSize: 26,
    marginBottom: 2,
  },
  itemLabel: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontSize: 10,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/MoodSelector.tsx
git commit -m "feat: add MoodSelector component with 8 emoji options"
```

---

## Task 6: MoodStrip Component

**Files:**
- Create: `components/features/MoodStrip.tsx`

- [ ] **Step 1: Create MoodStrip**

Create `components/features/MoodStrip.tsx`:

```typescript
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useJournalStore } from '@/stores/journalStore';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

const DAYS = 14;

export function MoodStrip() {
  const entries = useJournalStore((s) => s.entries);

  const { days, summary } = useMemo(() => {
    // Recompute via store selector semantics — call the pure helper directly
    const days = useJournalStore.getState().getRecentMoods(DAYS);
    const logged = days.filter((d) => d.mood !== null);
    let summary: string | null = null;
    if (logged.length >= 7) {
      const counts = new Map<string, number>();
      for (const d of logged) {
        if (d.mood) counts.set(d.mood, (counts.get(d.mood) ?? 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      const mood = getMood(top?.[0]);
      if (mood) {
        summary = `You've been feeling mostly ${mood.emoji} ${mood.label.toLowerCase()} this week`;
      }
    }
    return { days, summary };
    // We intentionally recompute when `entries` changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  return (
    <View style={styles.container}>
      <View style={styles.strip}>
        {days.map((d) => {
          const mood = getMood(d.mood);
          return (
            <View key={d.date} style={styles.slot}>
              {mood ? (
                <View style={[styles.filled, { backgroundColor: mood.color + '33' }]}>
                  <Text style={styles.emoji}>{mood.emoji}</Text>
                </View>
              ) : (
                <View style={styles.empty} />
              )}
            </View>
          );
        })}
      </View>
      {summary && <Text style={styles.summary}>{summary}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  strip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  filled: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  emoji: {
    fontSize: 14,
  },
  summary: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/MoodStrip.tsx
git commit -m "feat: add MoodStrip — 14-day mood history with weekly summary"
```

---

## Task 7: DailyPromptCard Component

**Files:**
- Create: `components/features/DailyPromptCard.tsx`

- [ ] **Step 1: Create DailyPromptCard**

Create `components/features/DailyPromptCard.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { JournalPrompt } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface DailyPromptCardProps {
  prompt: JournalPrompt;
  babyName: string;
  onTap: () => void;
  onDismiss: () => void;
}

export function DailyPromptCard({
  prompt,
  babyName,
  onTap,
  onDismiss,
}: DailyPromptCardProps) {
  return (
    <TouchableOpacity
      onPress={onTap}
      activeOpacity={0.85}
      style={styles.card}
    >
      <View style={styles.header}>
        <Text style={styles.title}>💬 {babyName} wants to know...</Text>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={18} color={Colors.textTertiary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.prompt}>{prompt.prompt_text}</Text>
      <View style={styles.cta}>
        <Text style={styles.ctaText}>Write about it</Text>
        <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF9EC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE8B0',
    marginVertical: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  prompt: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 12,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ctaText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/DailyPromptCard.tsx
git commit -m "feat: add DailyPromptCard component"
```

---

## Task 8: JournalEntryCard Component

**Files:**
- Create: `components/features/JournalEntryCard.tsx`

- [ ] **Step 1: Create JournalEntryCard**

Create `components/features/JournalEntryCard.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { JournalEntry } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface JournalEntryCardProps {
  entry: JournalEntry;
  onPress: () => void;
  onDelete: () => void;
}

function firstLine(content: string): string {
  const line = content.split('\n')[0] ?? '';
  return line.length > 80 ? line.slice(0, 80) + '…' : line;
}

function preview(content: string): string {
  const trimmed = content.trim();
  if (trimmed.length <= 160) return trimmed;
  return trimmed.slice(0, 160) + '…';
}

export function JournalEntryCard({ entry, onPress, onDelete }: JournalEntryCardProps) {
  const mood = getMood(entry.mood);
  const displayTitle = entry.title?.trim() || firstLine(entry.content);

  const handleLongPress = () => {
    Alert.alert(
      'Delete entry',
      'This journal entry will be permanently removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={handleLongPress}
      activeOpacity={0.85}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.date}>
            {format(new Date(entry.date + 'T00:00:00'), 'MMM d, yyyy')}
          </Text>
          <View style={styles.headerRight}>
            {entry.voice_transcribed && (
              <Ionicons
                name="mic"
                size={14}
                color={Colors.textTertiary}
                style={{ marginRight: 6 }}
              />
            )}
            {mood && <Text style={styles.moodEmoji}>{mood.emoji}</Text>}
          </View>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {displayTitle}
        </Text>
        {entry.title?.trim() ? (
          <Text style={styles.preview} numberOfLines={3}>
            {preview(entry.content)}
          </Text>
        ) : null}
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  date: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  moodEmoji: {
    fontSize: 18,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
    marginBottom: 4,
  },
  preview: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/JournalEntryCard.tsx
git commit -m "feat: add JournalEntryCard with long-press delete"
```

---

## Task 9: LetterCard Component

**Files:**
- Create: `components/features/LetterCard.tsx`

- [ ] **Step 1: Create LetterCard**

Create `components/features/LetterCard.tsx`:

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { JournalEntry } from '@/types/database';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface LetterCardProps {
  entry: JournalEntry;
  babyName: string;
  onPress: () => void;
  onDelete: () => void;
}

function preview(content: string): string {
  const trimmed = content.trim();
  if (trimmed.length <= 180) return trimmed;
  return trimmed.slice(0, 180) + '…';
}

export function LetterCard({ entry, babyName, onPress, onDelete }: LetterCardProps) {
  const mood = getMood(entry.mood);

  const handleLongPress = () => {
    Alert.alert(
      'Delete letter',
      'This letter will be permanently removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={handleLongPress}
      activeOpacity={0.9}
      style={styles.wrapper}
    >
      <View style={styles.card}>
        <View style={styles.sealRow}>
          <View style={styles.sealCircle}>
            <Ionicons name="mail" size={14} color="#8B5A2B" />
          </View>
          <Text style={styles.date}>
            {format(new Date(entry.date + 'T00:00:00'), 'MMMM d, yyyy')}
          </Text>
          {mood && <Text style={styles.moodEmoji}>{mood.emoji}</Text>}
        </View>
        <Text style={styles.salutation}>Dear {babyName},</Text>
        <Text style={styles.body} numberOfLines={4}>
          {preview(entry.content)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FDF6E3',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E8D8A8',
    shadowColor: '#8B5A2B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  sealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sealCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3E1B3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D9BE7A',
  },
  date: {
    ...Typography.caption,
    color: '#8B5A2B',
    fontWeight: '600',
    flex: 1,
  },
  moodEmoji: {
    fontSize: 18,
  },
  salutation: {
    ...Typography.h3,
    color: '#5C3A0E',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  body: {
    ...Typography.body,
    color: '#5C3A0E',
    lineHeight: 22,
    fontStyle: 'italic',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/LetterCard.tsx
git commit -m "feat: add LetterCard component with parchment styling"
```

---

## Task 10: VoiceInputButton Component

**Files:**
- Create: `components/features/VoiceInputButton.tsx`

- [ ] **Step 1: Create VoiceInputButton**

Create `components/features/VoiceInputButton.tsx`:

```typescript
import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { Colors } from '@/constants/colors';

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  onStart?: () => void;
  onStop?: () => void;
}

export function VoiceInputButton({
  onTranscript,
  onStart,
  onStop,
}: VoiceInputButtonProps) {
  const [isRecording, setIsRecording] = useState(false);

  useSpeechRecognitionEvent('start', () => setIsRecording(true));
  useSpeechRecognitionEvent('end', () => {
    setIsRecording(false);
    onStop?.();
  });
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results?.[0]?.transcript;
    if (text && event.isFinal) {
      onTranscript(text);
    }
  });
  useSpeechRecognitionEvent('error', (event) => {
    setIsRecording(false);
    onStop?.();
    Alert.alert(
      'Speech recognition failed',
      event.message ?? 'Please try again or type your entry.'
    );
  });

  // Safety: make sure recognition stops if the component unmounts mid-recording.
  useEffect(() => {
    return () => {
      if (isRecording) {
        ExpoSpeechRecognitionModule.stop();
      }
    };
  }, [isRecording]);

  const handleStart = async () => {
    try {
      const result =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!result.granted) {
        Alert.alert(
          'Permission required',
          'Please allow microphone and speech recognition access in Settings to dictate entries.'
        );
        return;
      }
      onStart?.();
      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: false,
        continuous: true,
      });
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      Alert.alert('Could not start recording', 'Please try again.');
    }
  };

  const handleStop = () => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch (err) {
      console.error('Failed to stop speech recognition:', err);
    }
  };

  const handlePress = () => {
    if (isRecording) handleStop();
    else handleStart();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      style={[styles.button, isRecording && styles.buttonActive]}
    >
      {isRecording ? (
        <ActivityIndicator color={Colors.textOnPrimary} />
      ) : (
        <Ionicons name="mic" size={22} color={Colors.primary} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/VoiceInputButton.tsx
git commit -m "feat: add VoiceInputButton using expo-speech-recognition"
```

---

## Task 11: NewEntryFab Component

**Files:**
- Create: `components/features/NewEntryFab.tsx`

- [ ] **Step 1: Create NewEntryFab**

Create `components/features/NewEntryFab.tsx`:

```typescript
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface NewEntryFabProps {
  babyName: string;
  onPickJournal: () => void;
  onPickLetter: () => void;
  onPickTemplate: () => void;
}

export function NewEntryFab({
  babyName,
  onPickJournal,
  onPickLetter,
  onPickTemplate,
}: NewEntryFabProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const handlePick = (handler: () => void) => {
    setSheetOpen(false);
    // Defer navigation until after the sheet dismisses
    setTimeout(handler, 200);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setSheetOpen(true)}
        activeOpacity={0.85}
        style={styles.fab}
      >
        <Ionicons name="add" size={28} color={Colors.textOnPrimary} />
      </TouchableOpacity>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <Text style={styles.sheetTitle}>New entry</Text>
        <View style={styles.options}>
          <Option
            icon="book-outline"
            title="Journal Entry"
            subtitle="Free-form thoughts and memories"
            onPress={() => handlePick(onPickJournal)}
          />
          <Option
            icon="mail-outline"
            title={`Letter to ${babyName}`}
            subtitle="A love note for them to read one day"
            onPress={() => handlePick(onPickLetter)}
          />
          <Option
            icon="list-outline"
            title="Use a Template"
            subtitle="Guided prompts with section headers"
            onPress={() => handlePick(onPickTemplate)}
          />
        </View>
      </BottomSheet>
    </>
  );
}

function Option({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.option} activeOpacity={0.7}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={22} color={Colors.primary} />
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  sheetTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 16,
  },
  options: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
  },
  optionSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add components/features/NewEntryFab.tsx
git commit -m "feat: add NewEntryFab with 3-option bottom sheet"
```

---

## Task 12: New Entry Screen (Journal + Letter form)

**Files:**
- Create: `app/(tabs)/journal/new-entry.tsx`

- [ ] **Step 1: Create new-entry screen**

Create `app/(tabs)/journal/new-entry.tsx`:

```typescript
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useBabyStore } from '@/stores/babyStore';
import { useJournalStore } from '@/stores/journalStore';
import { Button } from '@/components/ui/Button';
import { MoodSelector } from '@/components/features/MoodSelector';
import { VoiceInputButton } from '@/components/features/VoiceInputButton';
import { MoodKey } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { JournalEntryType } from '@/types/database';

export default function NewEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    type?: string;
    promptId?: string;
    promptText?: string;
  }>();

  const { activeBaby } = useBabyStore();
  const { addEntry, updateEntry, getEntryById } = useJournalStore();

  const existing = params.id ? getEntryById(params.id) : undefined;
  const isEdit = !!existing;
  const entryType: JournalEntryType =
    (existing?.entry_type as JournalEntryType) ||
    (params.type === 'letter' ? 'letter' : 'journal');
  const isLetter = entryType === 'letter';

  const [date, setDate] = useState<Date>(
    existing ? new Date(existing.date + 'T00:00:00') : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [title, setTitle] = useState(
    existing?.title ?? (params.promptText ? String(params.promptText) : '')
  );
  const [content, setContent] = useState(
    existing?.content ??
      (isLetter && activeBaby ? `Dear ${activeBaby.name},\n\n` : '')
  );
  const [mood, setMood] = useState<MoodKey | null>(
    (existing?.mood as MoodKey | null) ?? null
  );
  const [voiceTranscribed, setVoiceTranscribed] = useState(
    existing?.voice_transcribed ?? false
  );
  const [saving, setSaving] = useState(false);

  // If launched from the daily prompt but user cleared the title, keep the
  // prompt id for linkage regardless.
  const promptId = params.promptId ? String(params.promptId) : null;

  useEffect(() => {
    if (!activeBaby) {
      router.back();
    }
  }, [activeBaby, router]);

  const handleVoiceTranscript = (text: string) => {
    setContent((prev) => {
      const sep = prev.trim().length === 0 ? '' : prev.endsWith('\n') ? '' : ' ';
      return prev + sep + text;
    });
    setVoiceTranscribed(true);
  };

  const handleSave = async () => {
    if (!activeBaby) return;
    if (content.trim().length === 0) {
      Alert.alert('Empty entry', 'Please write something before saving.');
      return;
    }
    setSaving(true);
    const dateString = format(date, 'yyyy-MM-dd');

    if (isEdit && existing) {
      await updateEntry(existing.id, {
        baby_id: existing.baby_id,
        date: dateString,
        entry_type: entryType,
        title: isLetter ? null : title.trim() || null,
        content: content.trim(),
        mood,
        photo_urls: existing.photo_urls,
        template_id: existing.template_id,
        prompt_id: existing.prompt_id,
        voice_transcribed: voiceTranscribed,
      });
    } else {
      await addEntry({
        baby_id: activeBaby.id,
        date: dateString,
        entry_type: entryType,
        title: isLetter ? null : title.trim() || null,
        content: content.trim(),
        mood,
        photo_urls: [],
        template_id: null,
        prompt_id: promptId,
        voice_transcribed: voiceTranscribed,
      });
    }
    setSaving(false);
    router.back();
  };

  const screenTitle = isEdit
    ? isLetter
      ? 'Edit Letter'
      : 'Edit Entry'
    : isLetter
      ? `Letter to ${activeBaby?.name ?? ''}`
      : 'New Journal Entry';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {screenTitle}
        </Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={styles.dateRow}
        >
          <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
          <Text style={styles.dateText}>{format(date, 'EEEE, MMMM d, yyyy')}</Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            maximumDate={new Date()}
            onChange={(_, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        )}

        {!isLetter && (
          <TextInput
            style={styles.titleInput}
            placeholder="Title (optional)"
            placeholderTextColor={Colors.textTertiary}
            value={title}
            onChangeText={setTitle}
            returnKeyType="next"
          />
        )}

        <View style={styles.contentWrapper}>
          <TextInput
            style={[styles.contentInput, isLetter && styles.contentInputLetter]}
            placeholder={
              isLetter
                ? 'Write from the heart...'
                : "What happened today? What's on your mind?"
            }
            placeholderTextColor={Colors.textTertiary}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
          <View style={styles.voiceRow}>
            <VoiceInputButton onTranscript={handleVoiceTranscript} />
            <Text style={styles.voiceHint}>Tap to dictate</Text>
          </View>
        </View>

        <MoodSelector value={mood} onChange={setMood} />
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Entry'}
          onPress={handleSave}
          variant="primary"
          disabled={saving || content.trim().length === 0}
        />
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 4,
  },
  dateText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  titleInput: {
    ...Typography.h2,
    color: Colors.text,
    paddingVertical: 8,
    marginBottom: 4,
  },
  contentWrapper: {
    marginBottom: 16,
  },
  contentInput: {
    ...Typography.body,
    color: Colors.text,
    minHeight: 200,
    paddingVertical: 12,
    lineHeight: 24,
  },
  contentInputLetter: {
    fontStyle: 'italic',
    color: '#5C3A0E',
    backgroundColor: '#FDF6E3',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8D8A8',
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  voiceHint: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
});
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors. If `@react-native-community/datetimepicker` is missing, install it: `npx expo install @react-native-community/datetimepicker` (it was already installed in Plan 4 Task 8, so this should be a no-op).

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/journal/new-entry.tsx
git commit -m "feat: add new-entry screen for journal entries and letters"
```

---

## Task 13: Template Picker Screen

**Files:**
- Create: `app/(tabs)/journal/new-template.tsx`

- [ ] **Step 1: Create new-template screen**

Create `app/(tabs)/journal/new-template.tsx`:

```typescript
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { getCachedJournalTemplates } from '@/services/contentSync';
import { useBabyStore } from '@/stores/babyStore';
import { useJournalStore } from '@/stores/journalStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MoodSelector } from '@/components/features/MoodSelector';
import { MoodKey } from '@/constants/moods';
import { JournalTemplate } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function NewTemplateScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const { addEntry } = useJournalStore();

  const templates = useMemo(() => getCachedJournalTemplates(), []);
  const [selected, setSelected] = useState<JournalTemplate | null>(null);
  const [sectionValues, setSectionValues] = useState<Record<string, string>>({});
  const [mood, setMood] = useState<MoodKey | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!activeBaby) router.back();
  }, [activeBaby, router]);

  const buildContent = (): string => {
    if (!selected) return '';
    return selected.sections
      .map((section) => {
        const value = sectionValues[section.heading]?.trim() ?? '';
        return `${section.heading}\n${value}`;
      })
      .join('\n\n');
  };

  const hasAnyContent = (): boolean => {
    return Object.values(sectionValues).some((v) => v.trim().length > 0);
  };

  const handleSave = async () => {
    if (!activeBaby || !selected) return;
    if (!hasAnyContent()) {
      Alert.alert('Empty entry', 'Please fill in at least one section.');
      return;
    }
    setSaving(true);
    await addEntry({
      baby_id: activeBaby.id,
      date: format(new Date(), 'yyyy-MM-dd'),
      entry_type: 'journal',
      title: selected.title,
      content: buildContent(),
      mood,
      photo_urls: [],
      template_id: selected.id,
      prompt_id: null,
      voice_transcribed: false,
    });
    setSaving(false);
    router.back();
  };

  if (!selected) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="close" size={26} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pick a Template</Text>
          <View style={{ width: 26 }} />
        </View>
        <ScrollView contentContainerStyle={styles.list}>
          {templates.length === 0 ? (
            <Text style={styles.empty}>
              No templates available yet. Check back once content has synced.
            </Text>
          ) : (
            templates.map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => {
                  setSelected(t);
                  const initial: Record<string, string> = {};
                  for (const s of t.sections) initial[s.heading] = '';
                  setSectionValues(initial);
                }}
                activeOpacity={0.85}
              >
                <Card style={styles.templateCard}>
                  <Text style={styles.templateTitle}>{t.title}</Text>
                  <Text style={styles.templateMeta}>
                    {t.sections.length} section{t.sections.length === 1 ? '' : 's'}
                  </Text>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setSelected(null)} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {selected.title}
        </Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
      >
        {selected.sections.map((section) => (
          <View key={section.heading} style={styles.sectionWrapper}>
            <Text style={styles.sectionHeading}>{section.heading}</Text>
            <TextInput
              style={styles.sectionInput}
              placeholder={section.placeholder_text}
              placeholderTextColor={Colors.textTertiary}
              value={sectionValues[section.heading] ?? ''}
              onChangeText={(text) =>
                setSectionValues((prev) => ({ ...prev, [section.heading]: text }))
              }
              multiline
              textAlignVertical="top"
            />
          </View>
        ))}
        <MoodSelector value={mood} onChange={setMood} />
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={saving ? 'Saving...' : 'Save Entry'}
          onPress={handleSave}
          variant="primary"
          disabled={saving}
        />
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  empty: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 32,
  },
  templateCard: {
    marginBottom: 12,
  },
  templateTitle: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
    marginBottom: 2,
  },
  templateMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  formContent: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionWrapper: {
    marginBottom: 16,
  },
  sectionHeading: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionInput: {
    ...Typography.body,
    color: Colors.text,
    minHeight: 80,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    lineHeight: 22,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/journal/new-template.tsx
git commit -m "feat: add template picker + guided template entry screen"
```

---

## Task 14: Entry Detail Screen

**Files:**
- Create: `app/(tabs)/journal/entry/[id].tsx`

- [ ] **Step 1: Create entry detail screen**

Create `app/(tabs)/journal/entry/[id].tsx`:

```typescript
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { useJournalStore } from '@/stores/journalStore';
import { useBabyStore } from '@/stores/babyStore';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function EntryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useJournalStore((s) => s.getEntryById(id));
  const deleteEntry = useJournalStore((s) => s.deleteEntry);
  const { activeBaby } = useBabyStore();

  if (!entry) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="close" size={26} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ width: 26 }} />
        </View>
        <View style={styles.centerContent}>
          <Text style={styles.notFound}>Entry not found.</Text>
        </View>
      </View>
    );
  }

  const isLetter = entry.entry_type === 'letter';
  const mood = getMood(entry.mood);

  const handleEdit = () => {
    router.push(`/(tabs)/journal/new-entry?id=${entry.id}`);
  };

  const handleDelete = () => {
    Alert.alert(
      isLetter ? 'Delete letter' : 'Delete entry',
      'This will be permanently removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteEntry(entry.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, isLetter && styles.containerLetter]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleEdit} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="create-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={22} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.metaRow}>
          <Text style={[styles.date, isLetter && styles.dateLetter]}>
            {format(new Date(entry.date + 'T00:00:00'), 'EEEE, MMMM d, yyyy')}
          </Text>
          {mood && (
            <View style={styles.moodBadge}>
              <Text style={styles.moodEmoji}>{mood.emoji}</Text>
              <Text style={styles.moodLabel}>{mood.label}</Text>
            </View>
          )}
        </View>

        {isLetter ? (
          <Text style={styles.salutation}>Dear {activeBaby?.name ?? 'little one'},</Text>
        ) : entry.title ? (
          <Text style={styles.title}>{entry.title}</Text>
        ) : null}

        <Text style={[styles.body, isLetter && styles.bodyLetter]}>
          {entry.content}
        </Text>

        {entry.voice_transcribed && (
          <View style={styles.voiceBadge}>
            <Ionicons name="mic" size={12} color={Colors.textTertiary} />
            <Text style={styles.voiceText}>Dictated with voice input</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  containerLetter: {
    backgroundColor: '#FDF6E3',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 16,
  },
  iconBtn: {
    padding: 4,
  },
  content: {
    padding: 24,
    paddingTop: 8,
    paddingBottom: 48,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  date: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateLetter: {
    color: '#8B5A2B',
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.surface,
  },
  moodEmoji: {
    fontSize: 16,
  },
  moodLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 16,
  },
  salutation: {
    ...Typography.h1,
    color: '#5C3A0E',
    fontStyle: 'italic',
    marginBottom: 16,
  },
  body: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 26,
  },
  bodyLetter: {
    color: '#5C3A0E',
    fontStyle: 'italic',
  },
  voiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 24,
    alignSelf: 'flex-start',
  },
  voiceText: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
});
```

- [ ] **Step 2: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/journal/entry/\[id\].tsx
git commit -m "feat: add journal entry detail screen with edit and delete"
```

---

## Task 15: Journal Home Screen

**Files:**
- Modify: `app/(tabs)/journal/index.tsx`

- [ ] **Step 1: Replace the Plan 1 placeholder with the real feed**

Overwrite `app/(tabs)/journal/index.tsx`:

```typescript
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { useBabyStore } from '@/stores/babyStore';
import { useJournalStore, EntryFilter } from '@/stores/journalStore';
import { getCachedJournalPrompts } from '@/services/contentSync';
import { pickDailyPrompt } from '@/services/dailyPrompt';
import { ContentCache } from '@/lib/mmkv';
import { JournalPrompt } from '@/types/database';
import { Chip } from '@/components/ui/Chip';
import { JournalEntryCard } from '@/components/features/JournalEntryCard';
import { LetterCard } from '@/components/features/LetterCard';
import { DailyPromptCard } from '@/components/features/DailyPromptCard';
import { MoodStrip } from '@/components/features/MoodStrip';
import { NewEntryFab } from '@/components/features/NewEntryFab';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

const FILTERS: Array<{ key: EntryFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'journal', label: 'Journal' },
  { key: 'letter', label: 'Letters' },
];

export default function JournalScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    loading,
    filter,
    searchQuery,
    loadEntries,
    deleteEntry,
    setFilter,
    setSearchQuery,
    getFilteredEntries,
  } = useJournalStore();
  const entries = useJournalStore((s) => s.entries); // subscribe for re-renders
  void entries;

  const [searchOpen, setSearchOpen] = useState(false);
  const [dailyPrompt, setDailyPrompt] = useState<JournalPrompt | null>(null);

  useEffect(() => {
    if (activeBaby) {
      loadEntries(activeBaby.id);
    }
  }, [activeBaby, loadEntries]);

  useEffect(() => {
    const prompts = getCachedJournalPrompts();
    const dismissed = ContentCache.getDismissedPrompts();
    const seed = format(new Date(), 'yyyy-MM-dd');
    setDailyPrompt(pickDailyPrompt(prompts, dismissed, seed));
  }, []);

  const handlePromptDismiss = () => {
    if (!dailyPrompt) return;
    const dismissed = ContentCache.getDismissedPrompts();
    // Keep only the last 60 dismissals to cap MMKV growth.
    const next = [dailyPrompt.id, ...dismissed.filter((id) => id !== dailyPrompt.id)].slice(0, 60);
    ContentCache.setDismissedPrompts(next);
    // Recompute from full pool so the user still sees a prompt.
    const prompts = getCachedJournalPrompts();
    const seed = format(new Date(), 'yyyy-MM-dd') + '-' + next.length;
    setDailyPrompt(pickDailyPrompt(prompts, next, seed));
  };

  const handlePromptTap = () => {
    if (!dailyPrompt) return;
    router.push({
      pathname: '/(tabs)/journal/new-entry',
      params: {
        type: 'journal',
        promptId: dailyPrompt.id,
        promptText: dailyPrompt.prompt_text,
      },
    });
  };

  const filteredEntries = useMemo(
    () => getFilteredEntries(),
    // `getFilteredEntries` reads from store; recompute when entries/filter/search change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [useJournalStore((s) => s.entries), filter, searchQuery]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Journal</Text>
        <TouchableOpacity
          onPress={() => setSearchOpen((o) => !o)}
          hitSlop={10}
        >
          <Ionicons
            name={searchOpen ? 'close' : 'search'}
            size={22}
            color={Colors.text}
          />
        </TouchableOpacity>
      </View>

      {searchOpen && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search entries..."
            placeholderTextColor={Colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => activeBaby && loadEntries(activeBaby.id)}
            tintColor={Colors.primary}
          />
        }
      >
        {dailyPrompt && activeBaby && searchQuery.length === 0 && (
          <DailyPromptCard
            prompt={dailyPrompt}
            babyName={activeBaby.name}
            onTap={handlePromptTap}
            onDismiss={handlePromptDismiss}
          />
        )}

        {searchQuery.length === 0 && <MoodStrip />}

        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              selected={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </View>

        {filteredEntries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {searchQuery.length > 0
                ? 'No entries match your search'
                : 'No entries yet'}
            </Text>
            {searchQuery.length === 0 && (
              <Text style={styles.emptyBody}>
                Tap the + button to write your first journal entry or letter.
              </Text>
            )}
          </View>
        ) : (
          filteredEntries.map((entry) =>
            entry.entry_type === 'letter' ? (
              <LetterCard
                key={entry.id}
                entry={entry}
                babyName={activeBaby?.name ?? 'little one'}
                onPress={() => router.push(`/(tabs)/journal/entry/${entry.id}`)}
                onDelete={() => deleteEntry(entry.id)}
              />
            ) : (
              <JournalEntryCard
                key={entry.id}
                entry={entry}
                onPress={() => router.push(`/(tabs)/journal/entry/${entry.id}`)}
                onDelete={() => deleteEntry(entry.id)}
              />
            )
          )
        )}
      </ScrollView>

      {activeBaby && (
        <NewEntryFab
          babyName={activeBaby.name}
          onPickJournal={() =>
            router.push('/(tabs)/journal/new-entry?type=journal')
          }
          onPickLetter={() =>
            router.push('/(tabs)/journal/new-entry?type=letter')
          }
          onPickTemplate={() => router.push('/(tabs)/journal/new-template')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    ...Typography.body,
    flex: 1,
    color: Colors.text,
    padding: 0,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 12,
    marginTop: 4,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyBody: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/indigo/programming/babybloom
git add app/\(tabs\)/journal/index.tsx
git commit -m "feat: implement journal home screen with feed, prompts, mood strip, search"
```

---

## Task 16: Journal Stack Layout

**Files:**
- Create: `app/(tabs)/journal/_layout.tsx`

- [ ] **Step 1: Create journal stack layout**

Create `app/(tabs)/journal/_layout.tsx`:

```typescript
import { Stack } from 'expo-router';

export default function JournalLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="new-entry"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="new-template"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="entry/[id]"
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
git add app/\(tabs\)/journal/_layout.tsx
git commit -m "feat: add Journal tab stack layout with modal and card presentations"
```

---

## Task 17: Verify the Full Journal Tab Works

**Files:** none (verification only)

- [ ] **Step 1: Run TypeScript check across the whole project**

```bash
cd /Users/indigo/programming/babybloom
npx tsc --noEmit
```

Expected: no errors anywhere.

- [ ] **Step 2: Run the test suite**

```bash
cd /Users/indigo/programming/babybloom
npx jest
```

Expected: all tests pass, including `__tests__/services/dailyPrompt.test.ts` (6 tests) plus all tests from prior plans (`activitySelection`, `utils`, etc.).

- [ ] **Step 3: Launch the simulator and walk through the flows**

```bash
cd /Users/indigo/programming/babybloom
npx expo start
```

Manual QA checklist (walk through each item on iOS simulator):

1. Journal tab shows "Journal" header with search icon.
2. Daily prompt card shows "💬 [Baby name] wants to know..." with a prompt from the seed pool.
3. Tap the prompt card → opens new entry screen with the prompt text pre-filled as the title.
4. Dismiss the prompt card → a different prompt loads (or the same if the pool is exhausted).
5. Mood strip shows 14 dots, empty if no mood history.
6. Filter chips "All", "Journal", "Letters" are shown; tapping switches the visible entries.
7. Tap the search icon → search bar appears, typing filters the feed by title and content.
8. FAB opens a bottom sheet with three options: "Journal Entry", "Letter to [baby]", "Use a Template".
9. "Journal Entry" → new-entry screen with title field, content field, mood selector, mic button, date picker.
10. "Letter to [baby]" → new-entry screen with no title, content pre-filled "Dear [baby],\n\n", parchment styling on the textarea.
11. "Use a Template" → template picker list, tap one → form with section headings, save creates a structured entry.
12. Tap the mic button → iOS asks for mic + speech recognition permission on first use → dictated text appears in the content field.
13. Save a journal entry with a mood → it appears at the top of the feed, mood emoji shown on card.
14. Save a letter → distinct parchment card in feed with "Dear [baby]," salutation.
15. Tap any entry → detail screen shows full content, edit button opens the form pre-filled, delete button asks for confirmation.
16. Long-press an entry card from the feed → delete confirmation Alert.
17. After logging 7+ moods across different days, the mood strip shows the weekly summary line.
18. Pull-to-refresh on the feed reloads entries from Supabase.

- [ ] **Step 4: Final commit**

```bash
cd /Users/indigo/programming/babybloom
git add -A
git commit --allow-empty -m "chore: Journal tab complete — feed, prompts, mood strip, voice, templates"
```

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | Install expo-speech-recognition + permissions | `package.json`, `app.json` |
| 2 | Moods constant (8 options) | `constants/moods.ts` |
| 3 | Daily prompt selection service + tests | `services/dailyPrompt.ts`, `__tests__/services/dailyPrompt.test.ts` |
| 4 | Journal store (CRUD, filter, search, moods) | `stores/journalStore.ts` |
| 5 | MoodSelector component | `components/features/MoodSelector.tsx` |
| 6 | MoodStrip component | `components/features/MoodStrip.tsx` |
| 7 | DailyPromptCard component | `components/features/DailyPromptCard.tsx` |
| 8 | JournalEntryCard component | `components/features/JournalEntryCard.tsx` |
| 9 | LetterCard component | `components/features/LetterCard.tsx` |
| 10 | VoiceInputButton (expo-speech-recognition) | `components/features/VoiceInputButton.tsx` |
| 11 | NewEntryFab with 3-option sheet | `components/features/NewEntryFab.tsx` |
| 12 | New entry screen (journal + letter) | `app/(tabs)/journal/new-entry.tsx` |
| 13 | Template picker + guided form screen | `app/(tabs)/journal/new-template.tsx` |
| 14 | Entry detail screen | `app/(tabs)/journal/entry/[id].tsx` |
| 15 | Journal home screen | `app/(tabs)/journal/index.tsx` |
| 16 | Journal stack layout | `app/(tabs)/journal/_layout.tsx` |
| 17 | Verify the full Journal tab works | — |

**Total:** 17 tasks. On completion, the Journal tab is fully functional: reverse-chronological feed with two visual treatments, daily prompts, 14-day mood strip, search, filters, three creation flows, mood tagging, and voice transcription.
