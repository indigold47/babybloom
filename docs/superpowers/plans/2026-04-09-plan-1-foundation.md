# Plan 1: Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up the Expo project, Supabase schema with RLS, auth flow, onboarding, navigation shell, content sync infrastructure, and seed data — everything the feature tabs depend on.

**Architecture:** Expo managed workflow with Expo Router for file-based navigation. Supabase direct from client via `@supabase/supabase-js`. Auth state managed in Zustand, session tokens in expo-secure-store. Content library cached in MMKV. All user data scoped to `baby_id` with RLS enforced at the DB level.

**Tech Stack:** Expo SDK 52, Expo Router v4, Supabase JS v2, Zustand v4, react-native-mmkv, expo-secure-store, date-fns, TypeScript

**Design Spec:** `docs/superpowers/specs/2026-04-09-babybloom-mvp-design.md`

---

## File Structure

```
babybloom/
├── app/
│   ├── _layout.tsx                    # Root layout — auth guard routing
│   ├── index.tsx                      # Redirect based on auth state
│   ├── (auth)/
│   │   ├── _layout.tsx                # Auth group layout (no tabs)
│   │   ├── login.tsx                  # Login screen
│   │   ├── signup.tsx                 # Signup screen
│   │   └── forgot-password.tsx        # Forgot password screen
│   ├── (onboarding)/
│   │   ├── _layout.tsx                # Onboarding group layout (no tabs)
│   │   ├── baby-profile.tsx           # Step 1: name + DOB
│   │   ├── dietary-info.tsx           # Step 2: allergies + feeding approach
│   │   └── preferences.tsx            # Step 3: focus area priorities
│   └── (tabs)/
│       ├── _layout.tsx                # Tab navigator layout
│       ├── activities/
│       │   └── index.tsx              # Placeholder screen
│       ├── meals/
│       │   └── index.tsx              # Placeholder screen
│       ├── milestones/
│       │   └── index.tsx              # Placeholder screen
│       ├── journal/
│       │   └── index.tsx              # Placeholder screen
│       └── profile/
│           └── index.tsx              # Placeholder screen
├── components/
│   └── ui/
│       ├── Button.tsx                 # Reusable button component
│       ├── Input.tsx                  # Text input with label + error
│       ├── Badge.tsx                  # Colored badge/chip
│       └── LoadingScreen.tsx          # Full-screen loading spinner
├── lib/
│   ├── supabase.ts                    # Supabase client init
│   ├── mmkv.ts                        # MMKV storage instance
│   └── utils.ts                       # Age calculation, unit conversion
├── stores/
│   ├── authStore.ts                   # Auth state + session management
│   └── babyStore.ts                   # Active baby + baby CRUD
├── services/
│   └── contentSync.ts                 # Content library sync logic
├── constants/
│   ├── colors.ts                      # Color palette
│   ├── typography.ts                  # Font scale
│   └── ageRanges.ts                   # Age bracket definitions
├── types/
│   └── database.ts                    # TypeScript types for all DB tables
├── supabase/
│   ├── schema.sql                     # Full database schema
│   ├── rls.sql                        # RLS policies
│   └── seed/
│       ├── activities.json            # ~20 seed activities
│       ├── meals.json                 # ~20 seed meals
│       ├── milestone-templates.json   # ~30 seed milestone templates
│       ├── journal-prompts.json       # ~20 seed prompts
│       └── journal-templates.json     # ~8 seed templates
└── package.json
```

---

## Task 1: Initialize Expo Project

**Files:**
- Create: `package.json`, `app.json`, `tsconfig.json`, `app/_layout.tsx`, `.gitignore`

- [ ] **Step 1: Create the Expo project**

```bash
cd /Users/indigo/programming/babybloom
npx create-expo-app@latest . --template blank-typescript
```

If the directory isn't empty, move the `docs/` folder out temporarily, create the project, then move it back:

```bash
mv docs /tmp/babybloom-docs
npx create-expo-app@latest . --template blank-typescript
mv /tmp/babybloom-docs docs
```

- [ ] **Step 2: Install core dependencies**

```bash
npx expo install expo-router expo-secure-store expo-linking expo-constants expo-status-bar react-native-screens react-native-safe-area-context react-native-gesture-handler react-native-reanimated react-native-mmkv @supabase/supabase-js zustand date-fns
```

- [ ] **Step 3: Configure Expo Router in app.json**

Update `app.json` to use Expo Router:

```json
{
  "expo": {
    "name": "BabyBloom",
    "slug": "babybloom",
    "version": "1.0.0",
    "scheme": "babybloom",
    "platforms": ["ios", "android"],
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "plugins": ["expo-router", "expo-secure-store"],
    "experiments": {
      "typedRoutes": true
    }
  }
}
```

- [ ] **Step 4: Configure TypeScript**

Update `tsconfig.json`:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]
}
```

- [ ] **Step 5: Add .gitignore entries**

Append to `.gitignore`:

```
# Superpowers brainstorm
.superpowers/
```

- [ ] **Step 6: Initialize git and commit**

```bash
cd /Users/indigo/programming/babybloom
git init
git add -A
git commit -m "chore: initialize Expo project with TypeScript and core dependencies"
```

---

## Task 2: Color Palette, Typography & Constants

**Files:**
- Create: `constants/colors.ts`, `constants/typography.ts`, `constants/ageRanges.ts`

- [ ] **Step 1: Create color palette**

Create `constants/colors.ts`:

```typescript
export const Colors = {
  // Brand
  primary: '#6C63FF',       // Vibrant purple — main CTA, active tab
  primaryLight: '#A5A0FF',
  primaryDark: '#4A42CC',

  // Background
  background: '#FAFBFF',    // Soft off-white
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Text
  text: '#1A1D26',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textOnPrimary: '#FFFFFF',

  // Focus area colors (activities)
  focusArea: {
    gross_motor: '#FF6B6B',      // Coral
    fine_motor: '#FF9F43',       // Orange
    language: '#2ED8A3',         // Teal
    cognitive: '#A855F7',        // Purple
    social_emotional: '#F472B6', // Pink
    sensory: '#FBBF24',          // Yellow
    creative: '#34D399',         // Green
  } as const,

  // Milestone category colors
  milestone: {
    physical: '#3B82F6',    // Blue
    language: '#22C55E',    // Green
    cognitive: '#A855F7',   // Purple
    social: '#F97316',      // Orange
  } as const,

  // Mood colors
  mood: {
    happy: '#FBBF24',
    tired: '#94A3B8',
    anxious: '#F87171',
    loving: '#F472B6',
    frustrated: '#EF4444',
    sad: '#60A5FA',
    strong: '#34D399',
    reflective: '#A78BFA',
  } as const,

  // UI
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  disabled: '#D1D5DB',

  // Premium
  premium: '#F59E0B',
  premiumBackground: '#FFFBEB',
} as const;
```

- [ ] **Step 2: Create typography scale**

Create `constants/typography.ts`:

```typescript
import { TextStyle } from 'react-native';

export const Typography = {
  h1: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.5,
  } as TextStyle,
  h2: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.3,
  } as TextStyle,
  h3: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  } as TextStyle,
  body: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 22,
  } as TextStyle,
  bodySmall: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  } as TextStyle,
  caption: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  } as TextStyle,
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  } as TextStyle,
  button: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  } as TextStyle,
} as const;
```

- [ ] **Step 3: Create age range constants**

Create `constants/ageRanges.ts`:

```typescript
export interface AgeBracket {
  id: string;
  label: string;
  min: number; // months
  max: number; // months
}

export const AGE_BRACKETS: AgeBracket[] = [
  { id: '0-3m',   label: '0–3 months',   min: 0,  max: 3  },
  { id: '3-6m',   label: '3–6 months',   min: 3,  max: 6  },
  { id: '6-9m',   label: '6–9 months',   min: 6,  max: 9  },
  { id: '9-12m',  label: '9–12 months',  min: 9,  max: 12 },
  { id: '12-18m', label: '12–18 months', min: 12, max: 18 },
  { id: '18-24m', label: '18–24 months', min: 18, max: 24 },
  { id: '2-3y',   label: '2–3 years',    min: 24, max: 36 },
];

// 1-month overlap: content from adjacent brackets is eligible
export const OVERLAP_MONTHS = 1;

/**
 * Get all age brackets eligible for a baby of the given age.
 * Includes a 1-month overlap window so content doesn't cliff on birthdays.
 */
export function getEligibleBrackets(ageInMonths: number): AgeBracket[] {
  return AGE_BRACKETS.filter(
    (b) => ageInMonths >= b.min - OVERLAP_MONTHS && ageInMonths <= b.max
  );
}

/**
 * Check if a content item's age range is eligible for a baby of the given age.
 */
export function isAgeEligible(
  ageInMonths: number,
  minMonths: number,
  maxMonths: number
): boolean {
  return ageInMonths >= minMonths - OVERLAP_MONTHS && ageInMonths <= maxMonths;
}
```

- [ ] **Step 4: Commit**

```bash
git add constants/
git commit -m "feat: add color palette, typography scale, and age range constants"
```

---

## Task 3: TypeScript Types

**Files:**
- Create: `types/database.ts`

- [ ] **Step 1: Create database types**

Create `types/database.ts`:

```typescript
// ============================================================
// Database row types — match Supabase schema exactly
// ============================================================

export interface Baby {
  id: string;
  user_id: string;
  name: string;
  date_of_birth: string; // ISO date string
  photo_url: string | null;
  allergies: string[];
  dietary_restrictions: string[];
  feeding_approach: 'blw' | 'puree' | 'combo' | null;
  focus_preferences: string[];
  preferred_units: 'imperial' | 'metric';
  created_at: string;
}

export type BabyInsert = Omit<Baby, 'id' | 'created_at'>;

export type FocusArea =
  | 'gross_motor'
  | 'fine_motor'
  | 'language'
  | 'cognitive'
  | 'social_emotional'
  | 'sensory'
  | 'creative';

export type Difficulty = 'simple' | 'moderate' | 'involved';

export interface ActivityTemplate {
  id: string;
  age_range_min_months: number;
  age_range_max_months: number;
  focus_area: FocusArea;
  title: string;
  duration_minutes: number | null;
  materials: string[];
  difficulty: Difficulty;
  instructions: string;
  developmental_benefit: string | null;
  tip: string | null;
  tags: string[];
  source: string | null;
  is_active: boolean;
  created_at: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Ingredient {
  name: string;
  amount: number;
  unit: string;
  category: string; // produce, dairy, protein, grains, pantry, frozen, other
}

export interface MealTemplate {
  id: string;
  age_range_min_months: number;
  age_range_max_months: number;
  meal_type: MealType;
  title: string;
  ingredients: Ingredient[];
  instructions: string;
  prep_time_minutes: number | null;
  feeding_approach: string[];
  allergens: string[];
  freezer_friendly: boolean;
  batch_friendly: boolean;
  nutrition_notes: string | null;
  tags: string[];
  is_active: boolean;
  created_at: string;
}

export type ActivitySource = 'library' | 'custom';

export interface ActivityLog {
  id: string;
  baby_id: string;
  activity_template_id: string | null;
  date: string;
  pick_date: string | null;
  pick_position: number | null;
  source: ActivitySource;
  custom_data: Record<string, unknown> | null;
  completed: boolean;
  completed_at: string | null;
  saved: boolean;
  created_at: string;
}

export type ActivityLogInsert = Omit<ActivityLog, 'id' | 'created_at'>;

export interface MealPlanDay {
  date: string;
  breakfast_id: string;
  lunch_id: string;
  dinner_id: string;
  snack_id: string;
}

export interface PrepDay {
  meals_to_prep: string[];
  total_prep_minutes: number;
  instructions: string;
}

export interface MealPlanMeals {
  days: MealPlanDay[];
  prep_day: PrepDay | null;
}

export type MealPlanStyle = 'weekly' | 'batch';

export interface MealPlan {
  id: string;
  baby_id: string;
  week_start: string;
  style: MealPlanStyle;
  meals: MealPlanMeals;
  created_at: string;
}

export type MealPlanInsert = Omit<MealPlan, 'id' | 'created_at'>;

export interface GroceryItem {
  name: string;
  amount: number;
  unit: string;
  section: string;
  checked: boolean;
}

export interface GroceryList {
  id: string;
  meal_plan_id: string;
  items: GroceryItem[];
  created_at: string;
}

export type GroceryListInsert = Omit<GroceryList, 'id' | 'created_at'>;

export interface GrowthRecord {
  id: string;
  baby_id: string;
  date: string;
  weight_kg: number | null;
  height_cm: number | null;
  head_circ_cm: number | null;
  notes: string | null;
  created_at: string;
}

export type GrowthRecordInsert = Omit<GrowthRecord, 'id' | 'created_at'>;

export type MilestoneCategory = 'physical' | 'language' | 'cognitive' | 'social';

export interface Milestone {
  id: string;
  baby_id: string;
  date: string | null;
  category: MilestoneCategory;
  title: string;
  notes: string | null;
  photo_url: string | null;
  is_suggested: boolean;
  suggested_template_id: string | null;
  created_at: string;
}

export type MilestoneInsert = Omit<Milestone, 'id' | 'created_at'>;

export interface MilestoneTemplate {
  id: string;
  age_range_min_months: number;
  age_range_max_months: number;
  category: MilestoneCategory;
  title: string;
  description: string | null;
  source: string | null;
}

export type JournalEntryType = 'journal' | 'letter';

export interface JournalEntry {
  id: string;
  baby_id: string;
  date: string;
  entry_type: JournalEntryType;
  title: string | null;
  content: string;
  mood: string | null;
  photo_urls: string[];
  template_id: string | null;
  prompt_id: string | null;
  voice_transcribed: boolean;
  created_at: string;
  updated_at: string;
}

export type JournalEntryInsert = Omit<JournalEntry, 'id' | 'created_at' | 'updated_at'>;

export interface JournalPrompt {
  id: string;
  prompt_text: string;
  theme: string | null;
  is_active: boolean;
}

export interface JournalTemplateSection {
  heading: string;
  placeholder_text: string;
}

export interface JournalTemplate {
  id: string;
  title: string;
  sections: JournalTemplateSection[];
  is_active: boolean;
}

export type SubscriptionStatus = 'free' | 'trial' | 'premium' | 'expired';

export interface Subscription {
  id: string;
  user_id: string;
  status: SubscriptionStatus;
  revenucat_id: string | null;
  trial_start: string | null;
  premium_start: string | null;
  premium_end: string | null;
  created_at: string;
}

export interface ContentSync {
  id: string;
  table_name: string;
  last_updated: string;
  version: number;
}
```

- [ ] **Step 2: Commit**

```bash
git add types/
git commit -m "feat: add TypeScript types matching database schema"
```

---

## Task 4: Supabase Schema & RLS

**Files:**
- Create: `supabase/schema.sql`, `supabase/rls.sql`

- [ ] **Step 1: Create schema SQL**

Create `supabase/schema.sql`:

```sql
-- BabyBloom Database Schema
-- Run this in the Supabase SQL Editor to set up all tables.

-- ============================================================
-- User-owned tables
-- ============================================================

CREATE TABLE babies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  date_of_birth date NOT NULL,
  photo_url text,
  allergies text[] DEFAULT '{}',
  dietary_restrictions text[] DEFAULT '{}',
  feeding_approach text CHECK (feeding_approach IN ('blw', 'puree', 'combo')),
  focus_preferences text[] DEFAULT '{}',
  preferred_units text DEFAULT 'imperial' CHECK (preferred_units IN ('imperial', 'metric')),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE NOT NULL,
  activity_template_id uuid,
  date date NOT NULL,
  pick_date date,
  pick_position int,
  source text DEFAULT 'library' CHECK (source IN ('library', 'custom')),
  custom_data jsonb,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  saved boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE NOT NULL,
  week_start date NOT NULL,
  style text CHECK (style IN ('weekly', 'batch')),
  meals jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE grocery_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id uuid REFERENCES meal_plans(id) ON DELETE CASCADE NOT NULL,
  items jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE growth_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  weight_kg decimal,
  height_cm decimal,
  head_circ_cm decimal,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE NOT NULL,
  date date,
  category text CHECK (category IN ('physical', 'language', 'cognitive', 'social')),
  title text NOT NULL,
  notes text,
  photo_url text,
  is_suggested boolean DEFAULT false,
  suggested_template_id uuid,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  entry_type text DEFAULT 'journal' CHECK (entry_type IN ('journal', 'letter')),
  title text,
  content text NOT NULL,
  mood text,
  photo_urls text[] DEFAULT '{}',
  template_id uuid,
  prompt_id uuid,
  voice_transcribed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'free' CHECK (status IN ('free', 'trial', 'premium', 'expired')),
  revenucat_id text,
  trial_start timestamptz,
  premium_start timestamptz,
  premium_end timestamptz,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- Content library tables (read-only for clients)
-- ============================================================

CREATE TABLE activity_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  age_range_min_months int NOT NULL,
  age_range_max_months int NOT NULL,
  focus_area text NOT NULL,
  title text NOT NULL,
  duration_minutes int,
  materials text[] DEFAULT '{}',
  difficulty text CHECK (difficulty IN ('simple', 'moderate', 'involved')),
  instructions text NOT NULL,
  developmental_benefit text,
  tip text,
  tags text[] DEFAULT '{}',
  source text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE meal_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  age_range_min_months int NOT NULL,
  age_range_max_months int NOT NULL,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  title text NOT NULL,
  ingredients jsonb NOT NULL,
  instructions text NOT NULL,
  prep_time_minutes int,
  feeding_approach text[] DEFAULT '{}',
  allergens text[] DEFAULT '{}',
  freezer_friendly boolean DEFAULT false,
  batch_friendly boolean DEFAULT false,
  nutrition_notes text,
  tags text[] DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE milestone_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  age_range_min_months int NOT NULL,
  age_range_max_months int NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  description text,
  source text
);

CREATE TABLE journal_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_text text NOT NULL,
  theme text,
  is_active boolean DEFAULT true
);

CREATE TABLE journal_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  sections jsonb NOT NULL,
  is_active boolean DEFAULT true
);

CREATE TABLE content_sync (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL UNIQUE,
  last_updated timestamptz DEFAULT now(),
  version int DEFAULT 1
);

-- Add FK constraints that reference content tables
ALTER TABLE activity_log
  ADD CONSTRAINT fk_activity_template
  FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id);

ALTER TABLE milestones
  ADD CONSTRAINT fk_milestone_template
  FOREIGN KEY (suggested_template_id) REFERENCES milestone_templates(id);

ALTER TABLE journal_entries
  ADD CONSTRAINT fk_journal_template
  FOREIGN KEY (template_id) REFERENCES journal_templates(id);

ALTER TABLE journal_entries
  ADD CONSTRAINT fk_journal_prompt
  FOREIGN KEY (prompt_id) REFERENCES journal_prompts(id);

-- ============================================================
-- Indexes for common queries
-- ============================================================

CREATE INDEX idx_babies_user_id ON babies(user_id);
CREATE INDEX idx_activity_log_baby_date ON activity_log(baby_id, date);
CREATE INDEX idx_activity_log_baby_pick_date ON activity_log(baby_id, pick_date);
CREATE INDEX idx_meal_plans_baby_week ON meal_plans(baby_id, week_start);
CREATE INDEX idx_growth_records_baby_date ON growth_records(baby_id, date);
CREATE INDEX idx_milestones_baby_date ON milestones(baby_id, date);
CREATE INDEX idx_journal_entries_baby_date ON journal_entries(baby_id, date);
CREATE INDEX idx_activity_templates_age ON activity_templates(age_range_min_months, age_range_max_months);
CREATE INDEX idx_meal_templates_age ON meal_templates(age_range_min_months, age_range_max_months);

-- ============================================================
-- Seed content_sync tracking rows
-- ============================================================

INSERT INTO content_sync (table_name, version) VALUES
  ('activity_templates', 1),
  ('meal_templates', 1),
  ('milestone_templates', 1),
  ('journal_prompts', 1),
  ('journal_templates', 1);
```

- [ ] **Step 2: Create RLS policies**

Create `supabase/rls.sql`:

```sql
-- BabyBloom Row Level Security Policies
-- Run this AFTER schema.sql in the Supabase SQL Editor.

-- Enable RLS on all tables
ALTER TABLE babies ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE grocery_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE growth_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_sync ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- babies: users CRUD only their own
-- ============================================================

CREATE POLICY "Users can read own babies"
  ON babies FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own babies"
  ON babies FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own babies"
  ON babies FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own babies"
  ON babies FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================
-- Baby-scoped tables: access if baby belongs to user
-- Helper: check baby ownership
-- ============================================================

CREATE OR REPLACE FUNCTION public.owns_baby(baby_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM babies WHERE id = baby_uuid AND user_id = auth.uid()
  );
$$;

-- activity_log
CREATE POLICY "Users can read own activity_log"
  ON activity_log FOR SELECT
  USING (public.owns_baby(baby_id));

CREATE POLICY "Users can insert own activity_log"
  ON activity_log FOR INSERT
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can update own activity_log"
  ON activity_log FOR UPDATE
  USING (public.owns_baby(baby_id))
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can delete own activity_log"
  ON activity_log FOR DELETE
  USING (public.owns_baby(baby_id));

-- meal_plans
CREATE POLICY "Users can read own meal_plans"
  ON meal_plans FOR SELECT
  USING (public.owns_baby(baby_id));

CREATE POLICY "Users can insert own meal_plans"
  ON meal_plans FOR INSERT
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can update own meal_plans"
  ON meal_plans FOR UPDATE
  USING (public.owns_baby(baby_id))
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can delete own meal_plans"
  ON meal_plans FOR DELETE
  USING (public.owns_baby(baby_id));

-- grocery_lists (scoped via meal_plan)
CREATE POLICY "Users can read own grocery_lists"
  ON grocery_lists FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM meal_plans mp
    WHERE mp.id = meal_plan_id AND public.owns_baby(mp.baby_id)
  ));

CREATE POLICY "Users can insert own grocery_lists"
  ON grocery_lists FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM meal_plans mp
    WHERE mp.id = meal_plan_id AND public.owns_baby(mp.baby_id)
  ));

CREATE POLICY "Users can update own grocery_lists"
  ON grocery_lists FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM meal_plans mp
    WHERE mp.id = meal_plan_id AND public.owns_baby(mp.baby_id)
  ));

CREATE POLICY "Users can delete own grocery_lists"
  ON grocery_lists FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM meal_plans mp
    WHERE mp.id = meal_plan_id AND public.owns_baby(mp.baby_id)
  ));

-- growth_records
CREATE POLICY "Users can read own growth_records"
  ON growth_records FOR SELECT
  USING (public.owns_baby(baby_id));

CREATE POLICY "Users can insert own growth_records"
  ON growth_records FOR INSERT
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can update own growth_records"
  ON growth_records FOR UPDATE
  USING (public.owns_baby(baby_id))
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can delete own growth_records"
  ON growth_records FOR DELETE
  USING (public.owns_baby(baby_id));

-- milestones
CREATE POLICY "Users can read own milestones"
  ON milestones FOR SELECT
  USING (public.owns_baby(baby_id));

CREATE POLICY "Users can insert own milestones"
  ON milestones FOR INSERT
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can update own milestones"
  ON milestones FOR UPDATE
  USING (public.owns_baby(baby_id))
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can delete own milestones"
  ON milestones FOR DELETE
  USING (public.owns_baby(baby_id));

-- journal_entries
CREATE POLICY "Users can read own journal_entries"
  ON journal_entries FOR SELECT
  USING (public.owns_baby(baby_id));

CREATE POLICY "Users can insert own journal_entries"
  ON journal_entries FOR INSERT
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can update own journal_entries"
  ON journal_entries FOR UPDATE
  USING (public.owns_baby(baby_id))
  WITH CHECK (public.owns_baby(baby_id));

CREATE POLICY "Users can delete own journal_entries"
  ON journal_entries FOR DELETE
  USING (public.owns_baby(baby_id));

-- ============================================================
-- subscriptions: users read own only
-- ============================================================

CREATE POLICY "Users can read own subscription"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscription"
  ON subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- Content tables: SELECT only for authenticated users
-- ============================================================

CREATE POLICY "Authenticated users can read activity_templates"
  ON activity_templates FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read meal_templates"
  ON meal_templates FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read milestone_templates"
  ON milestone_templates FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read journal_prompts"
  ON journal_prompts FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read journal_templates"
  ON journal_templates FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read content_sync"
  ON content_sync FOR SELECT
  USING (auth.role() = 'authenticated');
```

- [ ] **Step 3: Commit**

```bash
git add supabase/
git commit -m "feat: add database schema and RLS policies"
```

---

## Task 5: Supabase Client & MMKV Setup

**Files:**
- Create: `lib/supabase.ts`, `lib/mmkv.ts`, `lib/utils.ts`

- [ ] **Step 1: Create Supabase client**

Create `lib/supabase.ts`:

```typescript
import 'react-native-url-polyfill/dist/polyfill';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

- [ ] **Step 2: Install URL polyfill**

```bash
npx expo install react-native-url-polyfill
```

- [ ] **Step 3: Create .env.local template**

Create `.env.local`:

```
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url-here
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Add to `.gitignore`:

```
.env.local
```

- [ ] **Step 4: Create MMKV instance**

Create `lib/mmkv.ts`:

```typescript
import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV({
  id: 'babybloom-storage',
});

// Typed helpers for content library cache
export const ContentCache = {
  getActivities: (): string | undefined => storage.getString('activities_cache'),
  setActivities: (data: string) => storage.set('activities_cache', data),

  getMeals: (): string | undefined => storage.getString('meals_cache'),
  setMeals: (data: string) => storage.set('meals_cache', data),

  getMilestoneTemplates: (): string | undefined => storage.getString('milestones_cache'),
  setMilestoneTemplates: (data: string) => storage.set('milestones_cache', data),

  getJournalPrompts: (): string | undefined => storage.getString('prompts_cache'),
  setJournalPrompts: (data: string) => storage.set('prompts_cache', data),

  getJournalTemplates: (): string | undefined => storage.getString('templates_cache'),
  setJournalTemplates: (data: string) => storage.set('templates_cache', data),

  getContentVersion: (table: string): number => {
    return storage.getNumber(`content_version_${table}`) ?? 0;
  },
  setContentVersion: (table: string, version: number) => {
    storage.set(`content_version_${table}`, version);
  },

  // Prep supply list dismissal
  isSupplyListDismissed: (bracketId: string): boolean => {
    return storage.getBoolean(`supply_list_dismissed_${bracketId}`) ?? false;
  },
  dismissSupplyList: (bracketId: string) => {
    storage.set(`supply_list_dismissed_${bracketId}`, true);
  },

  // Activity refresh count (resets daily)
  getRefreshCount: (): { count: number; date: string } => {
    const raw = storage.getString('refresh_count');
    if (!raw) return { count: 0, date: '' };
    return JSON.parse(raw);
  },
  setRefreshCount: (count: number, date: string) => {
    storage.set('refresh_count', JSON.stringify({ count, date }));
  },

  // Journal prompt dismissals
  getDismissedPrompts: (): string[] => {
    const raw = storage.getString('dismissed_prompts');
    if (!raw) return [];
    return JSON.parse(raw);
  },
  setDismissedPrompts: (ids: string[]) => {
    storage.set('dismissed_prompts', JSON.stringify(ids));
  },
};
```

- [ ] **Step 5: Create utility functions**

Create `lib/utils.ts`:

```typescript
import { differenceInMonths } from 'date-fns';

/**
 * Calculate baby's age in months from date of birth.
 */
export function getAgeInMonths(dateOfBirth: string): number {
  return differenceInMonths(new Date(), new Date(dateOfBirth));
}

/**
 * Format baby's age as a human-readable string.
 * e.g., "3 months", "1 year 2 months", "2 years"
 */
export function formatAge(dateOfBirth: string): string {
  const months = getAgeInMonths(dateOfBirth);
  if (months < 12) {
    return `${months} month${months !== 1 ? 's' : ''}`;
  }
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (remainingMonths === 0) {
    return `${years} year${years !== 1 ? 's' : ''}`;
  }
  return `${years} year${years !== 1 ? 's' : ''} ${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
}

// ============================================================
// Unit conversion
// ============================================================

const LB_PER_KG = 2.20462;
const OZ_PER_KG = 35.274;
const IN_PER_CM = 0.393701;

export function kgToLb(kg: number): number {
  return Math.round(kg * LB_PER_KG * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / LB_PER_KG) * 1000) / 1000;
}

export function cmToIn(cm: number): number {
  return Math.round(cm * IN_PER_CM * 10) / 10;
}

export function inToCm(inches: number): number {
  return Math.round((inches / IN_PER_CM) * 10) / 10;
}

/**
 * Convert a weight value to the display unit.
 */
export function displayWeight(kg: number, units: 'imperial' | 'metric'): string {
  if (units === 'metric') return `${kg} kg`;
  return `${kgToLb(kg)} lb`;
}

/**
 * Convert a height value to the display unit.
 */
export function displayHeight(cm: number, units: 'imperial' | 'metric'): string {
  if (units === 'metric') return `${cm} cm`;
  return `${cmToIn(cm)} in`;
}
```

- [ ] **Step 6: Commit**

```bash
git add lib/ .env.local .gitignore
git commit -m "feat: add Supabase client, MMKV storage, and utility functions"
```

---

## Task 6: Auth Store

**Files:**
- Create: `stores/authStore.ts`

- [ ] **Step 1: Create auth store**

Create `stores/authStore.ts`:

```typescript
import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  initialized: boolean;

  initialize: () => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  initialized: false,

  initialize: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    set({ session, user: session?.user ?? null, initialized: true });

    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null });
    });
  },

  signUp: async (email, password) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null });
  },

  resetPassword: async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return { error: error.message };
    return { error: null };
  },
}));
```

- [ ] **Step 2: Commit**

```bash
git add stores/authStore.ts
git commit -m "feat: add auth store with Supabase session management"
```

---

## Task 7: Baby Store

**Files:**
- Create: `stores/babyStore.ts`

- [ ] **Step 1: Create baby store**

Create `stores/babyStore.ts`:

```typescript
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { Baby, BabyInsert } from '@/types/database';
import { storage } from '@/lib/mmkv';

interface BabyState {
  babies: Baby[];
  activeBabyId: string | null;
  activeBaby: Baby | null;
  loading: boolean;

  fetchBabies: () => Promise<void>;
  setActiveBaby: (id: string) => void;
  createBaby: (baby: BabyInsert) => Promise<{ data: Baby | null; error: string | null }>;
  updateBaby: (id: string, updates: Partial<BabyInsert>) => Promise<{ error: string | null }>;
  deleteBaby: (id: string) => Promise<{ error: string | null }>;
}

export const useBabyStore = create<BabyState>((set, get) => ({
  babies: [],
  activeBabyId: null,
  activeBaby: null,
  loading: false,

  fetchBabies: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('babies')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data) {
      set({ loading: false });
      return;
    }

    const babies = data as Baby[];
    // Restore last active baby from MMKV, or default to first
    const savedActiveId = storage.getString('active_baby_id');
    const activeId = savedActiveId && babies.find((b) => b.id === savedActiveId)
      ? savedActiveId
      : babies[0]?.id ?? null;

    set({
      babies,
      activeBabyId: activeId,
      activeBaby: babies.find((b) => b.id === activeId) ?? null,
      loading: false,
    });
  },

  setActiveBaby: (id) => {
    const baby = get().babies.find((b) => b.id === id) ?? null;
    storage.set('active_baby_id', id);
    set({ activeBabyId: id, activeBaby: baby });
  },

  createBaby: async (baby) => {
    const { data, error } = await supabase
      .from('babies')
      .insert(baby)
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    const newBaby = data as Baby;
    const babies = [...get().babies, newBaby];
    storage.set('active_baby_id', newBaby.id);
    set({ babies, activeBabyId: newBaby.id, activeBaby: newBaby });
    return { data: newBaby, error: null };
  },

  updateBaby: async (id, updates) => {
    const { error } = await supabase
      .from('babies')
      .update(updates)
      .eq('id', id);

    if (error) return { error: error.message };

    const babies = get().babies.map((b) =>
      b.id === id ? { ...b, ...updates } : b
    );
    const activeBaby = babies.find((b) => b.id === get().activeBabyId) ?? null;
    set({ babies, activeBaby });
    return { error: null };
  },

  deleteBaby: async (id) => {
    const { error } = await supabase.from('babies').delete().eq('id', id);
    if (error) return { error: error.message };

    const babies = get().babies.filter((b) => b.id !== id);
    const newActiveId = babies[0]?.id ?? null;
    if (newActiveId) {
      storage.set('active_baby_id', newActiveId);
    } else {
      storage.delete('active_baby_id');
    }
    set({
      babies,
      activeBabyId: newActiveId,
      activeBaby: babies.find((b) => b.id === newActiveId) ?? null,
    });
    return { error: null };
  },
}));
```

- [ ] **Step 2: Commit**

```bash
git add stores/babyStore.ts
git commit -m "feat: add baby store with CRUD and active baby switching"
```

---

## Task 8: Content Sync Service

**Files:**
- Create: `services/contentSync.ts`

- [ ] **Step 1: Create content sync service**

Create `services/contentSync.ts`:

```typescript
import { supabase } from '@/lib/supabase';
import { ContentCache } from '@/lib/mmkv';
import {
  ActivityTemplate,
  MealTemplate,
  MilestoneTemplate,
  JournalPrompt,
  JournalTemplate,
  ContentSync,
} from '@/types/database';

type ContentTable =
  | 'activity_templates'
  | 'meal_templates'
  | 'milestone_templates'
  | 'journal_prompts'
  | 'journal_templates';

const TABLE_CACHE_MAP: Record<ContentTable, {
  get: () => string | undefined;
  set: (data: string) => void;
}> = {
  activity_templates: {
    get: ContentCache.getActivities,
    set: ContentCache.setActivities,
  },
  meal_templates: {
    get: ContentCache.getMeals,
    set: ContentCache.setMeals,
  },
  milestone_templates: {
    get: ContentCache.getMilestoneTemplates,
    set: ContentCache.setMilestoneTemplates,
  },
  journal_prompts: {
    get: ContentCache.getJournalPrompts,
    set: ContentCache.setJournalPrompts,
  },
  journal_templates: {
    get: ContentCache.getJournalTemplates,
    set: ContentCache.setJournalTemplates,
  },
};

/**
 * Fetch a content table from Supabase and cache it in MMKV.
 */
async function fetchAndCache(table: ContentTable): Promise<void> {
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('is_active', true);

  if (error || !data) {
    console.error(`Failed to sync ${table}:`, error?.message);
    return;
  }

  TABLE_CACHE_MAP[table].set(JSON.stringify(data));
}

/**
 * Check server content versions and sync tables that have changed.
 * On first launch (no local versions), syncs everything.
 */
export async function syncContentLibrary(): Promise<void> {
  const { data: syncRows, error } = await supabase
    .from('content_sync')
    .select('*');

  if (error || !syncRows) {
    console.error('Failed to fetch content_sync:', error?.message);
    return;
  }

  const serverVersions = syncRows as ContentSync[];

  const syncPromises: Promise<void>[] = [];

  for (const row of serverVersions) {
    const table = row.table_name as ContentTable;
    const localVersion = ContentCache.getContentVersion(table);

    if (row.version > localVersion || !TABLE_CACHE_MAP[table].get()) {
      syncPromises.push(
        fetchAndCache(table).then(() => {
          ContentCache.setContentVersion(table, row.version);
        })
      );
    }
  }

  await Promise.all(syncPromises);
}

/**
 * Get cached content from MMKV. Returns empty array if not cached.
 */
export function getCachedActivities(): ActivityTemplate[] {
  const raw = ContentCache.getActivities();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedMeals(): MealTemplate[] {
  const raw = ContentCache.getMeals();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedMilestoneTemplates(): MilestoneTemplate[] {
  const raw = ContentCache.getMilestoneTemplates();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedJournalPrompts(): JournalPrompt[] {
  const raw = ContentCache.getJournalPrompts();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedJournalTemplates(): JournalTemplate[] {
  const raw = ContentCache.getJournalTemplates();
  return raw ? JSON.parse(raw) : [];
}
```

- [ ] **Step 2: Commit**

```bash
git add services/contentSync.ts
git commit -m "feat: add content sync service with MMKV caching"
```

---

## Task 9: UI Primitives

**Files:**
- Create: `components/ui/Button.tsx`, `components/ui/Input.tsx`, `components/ui/Badge.tsx`, `components/ui/LoadingScreen.tsx`

- [ ] **Step 1: Create Button component**

Create `components/ui/Button.tsx`:

```typescript
import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const containerStyles: ViewStyle[] = [
    styles.base,
    styles[`container_${variant}`],
    styles[`size_${size}`],
    (disabled || loading) && styles.disabled,
    style as ViewStyle,
  ].filter(Boolean) as ViewStyle[];

  const textStyles: TextStyle[] = [
    Typography.button,
    styles[`text_${variant}`],
    styles[`textSize_${size}`],
  ];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={containerStyles}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? Colors.textOnPrimary : Colors.primary}
          size="small"
        />
      ) : (
        <Text style={textStyles}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container_primary: {
    backgroundColor: Colors.primary,
  },
  container_secondary: {
    backgroundColor: Colors.primaryLight,
  },
  container_outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  container_ghost: {
    backgroundColor: 'transparent',
  },
  size_small: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  size_medium: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  size_large: {
    paddingVertical: 18,
    paddingHorizontal: 32,
  },
  text_primary: {
    color: Colors.textOnPrimary,
  },
  text_secondary: {
    color: Colors.primary,
  },
  text_outline: {
    color: Colors.primary,
  },
  text_ghost: {
    color: Colors.primary,
  },
  textSize_small: {
    fontSize: 14,
  },
  textSize_medium: {
    fontSize: 16,
  },
  textSize_large: {
    fontSize: 18,
  },
  disabled: {
    opacity: 0.5,
  },
});
```

- [ ] **Step 2: Create Input component**

Create `components/ui/Input.tsx`:

```typescript
import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, style, ...props }: InputProps) {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          error && styles.inputError,
          style,
        ]}
        placeholderTextColor={Colors.textTertiary}
        {...props}
      />
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    ...Typography.body,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.text,
  },
  inputError: {
    borderColor: Colors.error,
  },
  error: {
    ...Typography.caption,
    color: Colors.error,
    marginTop: 4,
  },
});
```

- [ ] **Step 3: Create Badge component**

Create `components/ui/Badge.tsx`:

```typescript
import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface BadgeProps {
  label: string;
  color?: string;
  backgroundColor?: string;
  style?: ViewStyle;
}

export function Badge({
  label,
  color = Colors.textOnPrimary,
  backgroundColor = Colors.primary,
  style,
}: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor }, style]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: {
    ...Typography.caption,
    fontWeight: '600',
  },
});
```

- [ ] **Step 4: Create LoadingScreen component**

Create `components/ui/LoadingScreen.tsx`:

```typescript
import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';

export function LoadingScreen() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});
```

- [ ] **Step 5: Commit**

```bash
git add components/
git commit -m "feat: add UI primitives — Button, Input, Badge, LoadingScreen"
```

---

## Task 10: Root Layout & Auth Guard

**Files:**
- Create: `app/_layout.tsx`, `app/index.tsx`

- [ ] **Step 1: Create root layout with auth guard**

Create `app/_layout.tsx`:

```typescript
import { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { LoadingScreen } from '@/components/ui/LoadingScreen';

export default function RootLayout() {
  const { session, initialized, initialize } = useAuthStore();
  const { babies, loading: babiesLoading, fetchBabies } = useBabyStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (session) {
      fetchBabies();
    }
  }, [session]);

  useEffect(() => {
    if (!initialized || babiesLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboardingGroup = segments[0] === '(onboarding)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && babies.length === 0 && !inOnboardingGroup) {
      router.replace('/(onboarding)/baby-profile');
    } else if (session && babies.length > 0 && (inAuthGroup || inOnboardingGroup)) {
      router.replace('/(tabs)/activities');
    }
  }, [session, initialized, babies, babiesLoading, segments]);

  if (!initialized || (session && babiesLoading)) {
    return <LoadingScreen />;
  }

  return <Slot />;
}
```

- [ ] **Step 2: Create index redirect**

Create `app/index.tsx`:

```typescript
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';

export default function Index() {
  const { session } = useAuthStore();
  const { babies } = useBabyStore();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (babies.length === 0) return <Redirect href="/(onboarding)/baby-profile" />;
  return <Redirect href="/(tabs)/activities" />;
}
```

- [ ] **Step 3: Commit**

```bash
git add app/_layout.tsx app/index.tsx
git commit -m "feat: add root layout with auth guard and routing logic"
```

---

## Task 11: Auth Screens

**Files:**
- Create: `app/(auth)/_layout.tsx`, `app/(auth)/login.tsx`, `app/(auth)/signup.tsx`, `app/(auth)/forgot-password.tsx`

- [ ] **Step 1: Create auth group layout**

Create `app/(auth)/_layout.tsx`:

```typescript
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FAFBFF' },
      }}
    />
  );
}
```

- [ ] **Step 2: Create login screen**

Create `app/(auth)/login.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuthStore();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setError('');
    setLoading(true);
    const { error: signInError } = await signIn(email.trim(), password);
    setLoading(false);
    if (signInError) setError(signInError);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>BabyBloom</Text>
          <Text style={styles.subtitle}>Welcome back</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="password"
            placeholder="Your password"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={loading}
            style={styles.button}
          />

          <Link href="/(auth)/forgot-password" asChild>
            <TouchableOpacity style={styles.link}>
              <Text style={styles.linkText}>Forgot password?</Text>
            </TouchableOpacity>
          </Link>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Link href="/(auth)/signup" asChild>
            <TouchableOpacity>
              <Text style={styles.footerLink}>Sign Up</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    ...Typography.h1,
    color: Colors.primary,
    fontSize: 36,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  form: {
    marginBottom: 32,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
  link: {
    alignItems: 'center',
    marginTop: 16,
  },
  linkText: {
    ...Typography.bodySmall,
    color: Colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  footerLink: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
});
```

- [ ] **Step 3: Create signup screen**

Create `app/(auth)/signup.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Link } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { signUp } = useAuthStore();

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setLoading(true);
    const { error: signUpError } = await signUp(email.trim(), password);
    setLoading(false);
    if (signUpError) {
      setError(signUpError);
    } else {
      setSuccess(true);
    }
  };

  if (success) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.successTitle}>Check your email</Text>
        <Text style={styles.successText}>
          We sent a confirmation link to {email}. Tap the link to activate your account.
        </Text>
        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.backLink}>
            <Text style={styles.backLinkText}>Back to Sign In</Text>
          </TouchableOpacity>
        </Link>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>BabyBloom</Text>
          <Text style={styles.subtitle}>Create your account</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="newPassword"
            placeholder="At least 6 characters"
          />
          <Input
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            textContentType="newPassword"
            placeholder="Confirm your password"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            title="Create Account"
            onPress={handleSignup}
            loading={loading}
            style={styles.button}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" asChild>
            <TouchableOpacity>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    ...Typography.h1,
    color: Colors.primary,
    fontSize: 36,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  form: {
    marginBottom: 32,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  footerLink: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  successTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 12,
  },
  successText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  backLink: {
    marginTop: 8,
  },
  backLinkText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
  },
});
```

- [ ] **Step 4: Create forgot password screen**

Create `app/(auth)/forgot-password.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Link } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { resetPassword } = useAuthStore();

  const handleReset = async () => {
    if (!email) {
      setError('Please enter your email');
      return;
    }
    setError('');
    setLoading(true);
    const { error: resetError } = await resetPassword(email.trim());
    setLoading(false);
    if (resetError) {
      setError(resetError);
    } else {
      setSent(true);
    }
  };

  if (sent) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.sentTitle}>Check your email</Text>
        <Text style={styles.sentText}>
          If an account exists for {email}, you'll receive a password reset link.
        </Text>
        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.backLink}>
            <Text style={styles.backLinkText}>Back to Sign In</Text>
          </TouchableOpacity>
        </Link>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            Enter your email and we'll send you a reset link
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="you@example.com"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            title="Send Reset Link"
            onPress={handleReset}
            loading={loading}
          />
        </View>

        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.back}>
            <Text style={styles.backText}>Back to Sign In</Text>
          </TouchableOpacity>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    marginBottom: 32,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  back: {
    alignItems: 'center',
  },
  backText: {
    ...Typography.bodySmall,
    color: Colors.primary,
  },
  sentTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 12,
  },
  sentText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  backLink: {
    marginTop: 8,
  },
  backLinkText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
  },
});
```

- [ ] **Step 5: Commit**

```bash
git add app/\(auth\)/
git commit -m "feat: add auth screens — login, signup, forgot password"
```

---

## Task 12: Onboarding Screens

**Files:**
- Create: `app/(onboarding)/_layout.tsx`, `app/(onboarding)/baby-profile.tsx`, `app/(onboarding)/dietary-info.tsx`, `app/(onboarding)/preferences.tsx`

- [ ] **Step 1: Create onboarding layout**

Create `app/(onboarding)/_layout.tsx`:

```typescript
import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FAFBFF' },
        animation: 'slide_from_right',
      }}
    />
  );
}
```

- [ ] **Step 2: Create baby profile screen (step 1)**

Create `app/(onboarding)/baby-profile.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { storage } from '@/lib/mmkv';

export default function BabyProfileScreen() {
  const [name, setName] = useState('');
  const [dob, setDob] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleDateChange = (_event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (date) setDob(date);
  };

  const handleNext = () => {
    if (!name.trim()) {
      setError('Please enter your baby\'s name');
      return;
    }
    if (!dob) {
      setError('Please select your baby\'s date of birth');
      return;
    }
    if (dob > new Date()) {
      setError('Date of birth cannot be in the future');
      return;
    }
    setError('');
    // Store temporarily in MMKV for the onboarding flow
    storage.set('onboarding_name', name.trim());
    storage.set('onboarding_dob', dob.toISOString().split('T')[0]);
    router.push('/(onboarding)/dietary-info');
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.progress}>
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>

      <Text style={styles.title}>Tell us about your little one</Text>
      <Text style={styles.subtitle}>
        We'll personalize activities and meals based on your baby's age
      </Text>

      <Input
        label="Baby's Name"
        value={name}
        onChangeText={setName}
        placeholder="Enter your baby's name"
        autoCapitalize="words"
      />

      <Text style={styles.label}>Date of Birth</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={dob ?? new Date()}
          mode="date"
          display="spinner"
          maximumDate={new Date()}
          minimumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 4))}
          onChange={handleDateChange}
          style={styles.datePicker}
        />
      ) : (
        <>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={styles.dateButton}
          >
            <Text style={dob ? styles.dateText : styles.datePlaceholder}>
              {dob ? formatDate(dob) : 'Select date of birth'}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={dob ?? new Date()}
              mode="date"
              display="default"
              maximumDate={new Date()}
              minimumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 4))}
              onChange={handleDateChange}
            />
          )}
        </>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Next" onPress={handleNext} style={styles.button} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  progress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 32,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  datePicker: {
    height: 150,
    marginBottom: 16,
  },
  dateButton: {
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
  datePlaceholder: {
    ...Typography.body,
    color: Colors.textTertiary,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 16,
  },
});
```

- [ ] **Step 3: Install date picker dependency**

```bash
npx expo install @react-native-community/datetimepicker
```

- [ ] **Step 4: Create dietary info screen (step 2)**

Create `app/(onboarding)/dietary-info.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { storage } from '@/lib/mmkv';
import { getAgeInMonths } from '@/lib/utils';

const COMMON_ALLERGENS = [
  'Milk', 'Eggs', 'Peanuts', 'Tree nuts', 'Wheat',
  'Soy', 'Fish', 'Shellfish', 'Sesame',
];

const FEEDING_APPROACHES = [
  { id: 'blw', label: 'Baby-Led Weaning', description: 'Self-feeding with finger foods' },
  { id: 'puree', label: 'Purees', description: 'Spoon-fed purees and mashes' },
  { id: 'combo', label: 'Combination', description: 'Mix of both approaches' },
] as const;

export default function DietaryInfoScreen() {
  const [allergies, setAllergies] = useState<string[]>([]);
  const [feedingApproach, setFeedingApproach] = useState<string | null>(null);
  const router = useRouter();

  const dobStr = storage.getString('onboarding_dob') ?? '';
  const ageMonths = dobStr ? getAgeInMonths(dobStr) : 0;
  const showFeedingApproach = ageMonths >= 6;

  const toggleAllergen = (allergen: string) => {
    setAllergies((prev) =>
      prev.includes(allergen)
        ? prev.filter((a) => a !== allergen)
        : [...prev, allergen]
    );
  };

  const handleNext = () => {
    storage.set('onboarding_allergies', JSON.stringify(allergies));
    if (feedingApproach) {
      storage.set('onboarding_feeding_approach', feedingApproach);
    }
    router.push('/(onboarding)/preferences');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.progress}>
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
      </View>

      <Text style={styles.title}>Any allergies or restrictions?</Text>
      <Text style={styles.subtitle}>
        We'll make sure to exclude these from meal recommendations. You can update this later.
      </Text>

      <View style={styles.chipContainer}>
        {COMMON_ALLERGENS.map((allergen) => (
          <TouchableOpacity
            key={allergen}
            onPress={() => toggleAllergen(allergen)}
            style={[
              styles.chip,
              allergies.includes(allergen) && styles.chipSelected,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                allergies.includes(allergen) && styles.chipTextSelected,
              ]}
            >
              {allergen}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {showFeedingApproach && (
        <>
          <Text style={styles.sectionTitle}>Feeding approach</Text>
          {FEEDING_APPROACHES.map((approach) => (
            <TouchableOpacity
              key={approach.id}
              onPress={() => setFeedingApproach(approach.id)}
              style={[
                styles.radioCard,
                feedingApproach === approach.id && styles.radioCardSelected,
              ]}
            >
              <View style={styles.radioRow}>
                <View
                  style={[
                    styles.radio,
                    feedingApproach === approach.id && styles.radioSelected,
                  ]}
                >
                  {feedingApproach === approach.id && (
                    <View style={styles.radioDot} />
                  )}
                </View>
                <View style={styles.radioContent}>
                  <Text style={styles.radioLabel}>{approach.label}</Text>
                  <Text style={styles.radioDescription}>
                    {approach.description}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </>
      )}

      <Button title="Next" onPress={handleNext} style={styles.button} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  progress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 32,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  chipText: {
    ...Typography.bodySmall,
    color: Colors.text,
  },
  chipTextSelected: {
    color: Colors.primary,
    fontWeight: '600',
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 12,
  },
  radioCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  radioCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '08',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  radioContent: {
    flex: 1,
  },
  radioLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  radioDescription: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  button: {
    marginTop: 24,
  },
});
```

- [ ] **Step 5: Create preferences screen (step 3)**

Create `app/(onboarding)/preferences.tsx`:

```typescript
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { syncContentLibrary } from '@/services/contentSync';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { storage } from '@/lib/mmkv';
import { FocusArea } from '@/types/database';

const FOCUS_AREAS: { id: FocusArea; label: string; emoji: string }[] = [
  { id: 'gross_motor', label: 'Gross Motor', emoji: '🏃' },
  { id: 'fine_motor', label: 'Fine Motor', emoji: '✋' },
  { id: 'language', label: 'Language', emoji: '🗣️' },
  { id: 'cognitive', label: 'Cognitive', emoji: '🧠' },
  { id: 'social_emotional', label: 'Social & Emotional', emoji: '🤝' },
  { id: 'sensory', label: 'Sensory', emoji: '👀' },
  { id: 'creative', label: 'Creative', emoji: '🎨' },
];

export default function PreferencesScreen() {
  const [selected, setSelected] = useState<FocusArea[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuthStore();
  const { createBaby } = useBabyStore();
  const router = useRouter();

  const toggleArea = (area: FocusArea) => {
    setSelected((prev) => {
      if (prev.includes(area)) return prev.filter((a) => a !== area);
      if (prev.length >= 3) return prev; // Max 3
      return [...prev, area];
    });
  };

  const handleFinish = async () => {
    if (selected.length === 0) {
      setError('Please select at least one focus area');
      return;
    }

    setError('');
    setLoading(true);

    // Gather onboarding data from MMKV
    const name = storage.getString('onboarding_name') ?? '';
    const dob = storage.getString('onboarding_dob') ?? '';
    const allergies: string[] = JSON.parse(
      storage.getString('onboarding_allergies') ?? '[]'
    );
    const feedingApproach = storage.getString('onboarding_feeding_approach') as
      | 'blw'
      | 'puree'
      | 'combo'
      | undefined;

    const { error: createError } = await createBaby({
      user_id: user!.id,
      name,
      date_of_birth: dob,
      photo_url: null,
      allergies,
      dietary_restrictions: [],
      feeding_approach: feedingApproach ?? null,
      focus_preferences: selected,
      preferred_units: 'imperial',
    });

    if (createError) {
      setLoading(false);
      setError(createError);
      return;
    }

    // Sync content library
    await syncContentLibrary();

    // Clean up onboarding temp data
    storage.delete('onboarding_name');
    storage.delete('onboarding_dob');
    storage.delete('onboarding_allergies');
    storage.delete('onboarding_feeding_approach');

    setLoading(false);
    // Auth guard in root layout will redirect to tabs
    router.replace('/(tabs)/activities');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.progress}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
      </View>

      <Text style={styles.title}>What matters most to you?</Text>
      <Text style={styles.subtitle}>
        Pick up to 3 developmental areas you'd like to focus on. We'll prioritize these in daily activity picks.
      </Text>

      <View style={styles.grid}>
        {FOCUS_AREAS.map((area) => (
          <TouchableOpacity
            key={area.id}
            onPress={() => toggleArea(area.id)}
            style={[
              styles.areaCard,
              selected.includes(area.id) && styles.areaCardSelected,
            ]}
          >
            <Text style={styles.areaEmoji}>{area.emoji}</Text>
            <Text
              style={[
                styles.areaLabel,
                selected.includes(area.id) && styles.areaLabelSelected,
              ]}
            >
              {area.label}
            </Text>
            {selected.includes(area.id) && (
              <View style={styles.checkmark}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.hint}>
        {selected.length}/3 selected
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title="Let's Go!"
        onPress={handleFinish}
        loading={loading}
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  progress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  areaCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    position: 'relative',
  },
  areaCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  areaEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  areaLabel: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  areaLabelSelected: {
    color: Colors.primary,
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: Colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  hint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
});
```

- [ ] **Step 6: Commit**

```bash
git add app/\(onboarding\)/
git commit -m "feat: add onboarding flow — baby profile, dietary info, preferences"
```

---

## Task 13: Tab Navigator & Placeholder Screens

**Files:**
- Create: `app/(tabs)/_layout.tsx`, `app/(tabs)/activities/index.tsx`, `app/(tabs)/meals/index.tsx`, `app/(tabs)/milestones/index.tsx`, `app/(tabs)/journal/index.tsx`, `app/(tabs)/profile/index.tsx`

- [ ] **Step 1: Create tab layout**

Create `app/(tabs)/_layout.tsx`:

```typescript
import { Tabs } from 'expo-router';
import { Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    activities: '🎯',
    meals: '🍽️',
    milestones: '📊',
    journal: '📝',
    profile: '👤',
  };
  return <Text style={styles.icon}>{icons[name] ?? '?'}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.borderLight,
          paddingTop: 4,
          height: 85,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="activities"
        options={{
          title: 'Activities',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="activities" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="meals"
        options={{
          title: 'Meals',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="meals" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="milestones"
        options={{
          title: 'Milestones',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="milestones" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="journal" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="profile" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    fontSize: 22,
  },
});
```

- [ ] **Step 2: Create placeholder screens**

Create `app/(tabs)/activities/index.tsx`:

```typescript
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { formatAge } from '@/lib/utils';

export default function ActivitiesScreen() {
  const { activeBaby } = useBabyStore();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Activities</Text>
      {activeBaby && (
        <Text style={styles.subtitle}>
          {activeBaby.name} • {formatAge(activeBaby.date_of_birth)}
        </Text>
      )}
      <Text style={styles.placeholder}>Daily activities coming in Plan 2</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
```

Create `app/(tabs)/meals/index.tsx`:

```typescript
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function MealsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Meal Planning</Text>
      <Text style={styles.placeholder}>Meal plans coming in Plan 3</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
```

Create `app/(tabs)/milestones/index.tsx`:

```typescript
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function MilestonesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Milestones & Growth</Text>
      <Text style={styles.placeholder}>Growth tracking coming in Plan 4</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
```

Create `app/(tabs)/journal/index.tsx`:

```typescript
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function JournalScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Journal</Text>
      <Text style={styles.placeholder}>Journal & letters coming in Plan 5</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
```

Create `app/(tabs)/profile/index.tsx`:

```typescript
import { View, Text, StyleSheet } from 'react-native';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { formatAge } from '@/lib/utils';

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();
  const { activeBaby } = useBabyStore();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      {activeBaby && (
        <View style={styles.babyCard}>
          <Text style={styles.babyName}>{activeBaby.name}</Text>
          <Text style={styles.babyAge}>
            {formatAge(activeBaby.date_of_birth)}
          </Text>
        </View>
      )}
      <Text style={styles.email}>{user?.email}</Text>
      <Button
        title="Sign Out"
        onPress={signOut}
        variant="outline"
        style={styles.signOut}
      />
      <Text style={styles.placeholder}>Full profile coming in Plan 6</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
    paddingTop: 80,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 24,
  },
  babyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  babyName: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 4,
  },
  babyAge: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  email: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  signOut: {
    width: '100%',
    marginBottom: 24,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
```

- [ ] **Step 3: Commit**

```bash
git add app/\(tabs\)/
git commit -m "feat: add tab navigator with 5 tabs and placeholder screens"
```

---

## Task 14: Seed Content Data

**Files:**
- Create: `supabase/seed/activities.json`, `supabase/seed/meals.json`, `supabase/seed/milestone-templates.json`, `supabase/seed/journal-prompts.json`, `supabase/seed/journal-templates.json`, `supabase/seed/README.md`

- [ ] **Step 1: Create seed activities (~20)**

Create `supabase/seed/activities.json`:

```json
[
  {
    "age_range_min_months": 0,
    "age_range_max_months": 3,
    "focus_area": "gross_motor",
    "title": "Tummy Time with a Twist",
    "duration_minutes": 5,
    "materials": ["soft blanket", "small rattle"],
    "difficulty": "simple",
    "instructions": "Place your baby on their tummy on a soft blanket. Hold a colorful rattle about 6 inches in front of their face and slowly move it from side to side. This encourages them to lift their head and track the object. Start with 1-2 minutes and work up to 5 minutes. If baby gets fussy, roll them onto their back for a break and try again.",
    "developmental_benefit": "Strengthens neck, shoulder, and arm muscles. Builds the foundation for rolling, crawling, and sitting.",
    "tip": "Try doing tummy time after a diaper change when baby is alert and happy — not right after feeding.",
    "tags": ["no-prep", "quiet"],
    "source": "AAP Tummy Time guidelines"
  },
  {
    "age_range_min_months": 0,
    "age_range_max_months": 3,
    "focus_area": "sensory",
    "title": "Gentle Texture Touch",
    "duration_minutes": 5,
    "materials": ["soft cloth", "wooden spoon", "crinkly paper"],
    "difficulty": "simple",
    "instructions": "Gather 3-4 items with different textures: a soft washcloth, a smooth wooden spoon, a piece of crinkly tissue paper, and a fuzzy sock. Gently brush each item across baby's palms, feet, and cheeks. Name each texture as you go: 'This feels soft,' 'This is smooth.' Watch for which textures baby responds to — they may open their hands, kick, or turn toward the sensation.",
    "developmental_benefit": "Stimulates tactile awareness and sensory processing. Helps baby learn to distinguish between different sensations.",
    "tip": "If baby pulls away from a texture, don't force it. Some babies are more sensitive — try again another day.",
    "tags": ["no-prep", "quiet"],
    "source": null
  },
  {
    "age_range_min_months": 0,
    "age_range_max_months": 3,
    "focus_area": "language",
    "title": "Narrate Your Day",
    "duration_minutes": 10,
    "materials": ["none"],
    "difficulty": "simple",
    "instructions": "As you go about your routine — changing a diaper, preparing a bottle, folding laundry — narrate everything out loud to your baby. 'Now I'm taking off your wet diaper. Let me get a nice clean one. Oh, that feels better, doesn't it?' Use a warm, slightly higher-pitched voice. Pause after sentences as if waiting for a response. Make eye contact whenever possible.",
    "developmental_benefit": "Exposes baby to the rhythm and patterns of language. Research shows babies who hear more conversational speech develop larger vocabularies.",
    "tip": "Don't worry about feeling silly talking to a newborn — they are absorbing everything. The pauses teach them the back-and-forth of conversation.",
    "tags": ["no-prep", "quiet"],
    "source": "Hart & Risley language research"
  },
  {
    "age_range_min_months": 3,
    "age_range_max_months": 6,
    "focus_area": "fine_motor",
    "title": "Reaching for Rings",
    "duration_minutes": 10,
    "materials": ["stacking rings or lightweight bracelets"],
    "difficulty": "simple",
    "instructions": "Hold a stacking ring or lightweight bracelet just within baby's reach while they lie on their back. Encourage them to reach for it. When they grab it, celebrate: 'You got it!' Let them explore it — mouthing is expected. Then hold another one out for the other hand. If they drop one, place it back in reach. Try dangling it from different angles to encourage reaching in various directions.",
    "developmental_benefit": "Develops hand-eye coordination and the ability to reach and grasp intentionally. Practices voluntary release when they drop objects.",
    "tip": "Make sure rings are large enough that they can't be swallowed. Supervise mouthing at all times.",
    "tags": ["quiet"],
    "source": null
  },
  {
    "age_range_min_months": 3,
    "age_range_max_months": 6,
    "focus_area": "cognitive",
    "title": "Peek-a-Boo Variations",
    "duration_minutes": 5,
    "materials": ["light scarf or cloth"],
    "difficulty": "simple",
    "instructions": "Start with classic peek-a-boo: cover your face with your hands, then reveal with an excited 'Peek-a-boo!' Once baby is laughing, try variations: cover baby's face gently with a light scarf and let them pull it off. Hide behind a pillow and pop out from different sides. Cover a toy with the scarf and lift it to reveal the toy. Watch for baby starting to anticipate where you'll appear.",
    "developmental_benefit": "Teaches object permanence — understanding that things still exist when hidden. This is a major cognitive milestone between 4-8 months.",
    "tip": "Use a very light, breathable fabric if covering baby's face, and always keep it brief. Never leave fabric unattended near baby.",
    "tags": ["no-prep", "quiet"],
    "source": "Piaget's stages of cognitive development"
  },
  {
    "age_range_min_months": 3,
    "age_range_max_months": 6,
    "focus_area": "social_emotional",
    "title": "Mirror Play",
    "duration_minutes": 10,
    "materials": ["baby-safe mirror"],
    "difficulty": "simple",
    "instructions": "Hold a baby-safe mirror in front of your baby or sit together in front of a wall mirror. Point to baby's reflection: 'Who's that? That's you!' Make exaggerated facial expressions — big smile, surprised face, silly tongue out — and watch baby's reaction. If baby reaches for the mirror, let them touch it. Name the emotions you're making: 'That's a happy face! Can you smile?'",
    "developmental_benefit": "Supports self-recognition (develops around 18 months but starts with mirror fascination now). Teaches emotional recognition through facial expressions.",
    "tip": "Babies this age love faces more than anything. Get close — about 12 inches away is their ideal focus distance.",
    "tags": ["quiet"],
    "source": null
  },
  {
    "age_range_min_months": 6,
    "age_range_max_months": 9,
    "focus_area": "gross_motor",
    "title": "Cushion Mountain",
    "duration_minutes": 15,
    "materials": ["couch cushions", "pillows"],
    "difficulty": "moderate",
    "instructions": "Create a small obstacle course using couch cushions and pillows on the floor. Make gentle slopes and soft barriers for baby to crawl over, around, and through. Place a favorite toy at the 'summit' as motivation. Stay close and encourage: 'You can climb up! Almost there!' Start very low — a single pillow to crawl over — and add height as baby gains confidence. Always spot them from behind.",
    "developmental_benefit": "Builds core strength, balance, and spatial awareness. Crawling over uneven surfaces develops motor planning — the ability to figure out how to move their body to achieve a goal.",
    "tip": "Clear the area of hard furniture edges. Use soft surfaces only. This can get exciting — baby may tumble, and that's okay on a soft surface.",
    "tags": ["no-prep", "messy"],
    "source": null
  },
  {
    "age_range_min_months": 6,
    "age_range_max_months": 9,
    "focus_area": "sensory",
    "title": "Edible Finger Paint",
    "duration_minutes": 15,
    "materials": ["plain yogurt", "food coloring or puree", "highchair tray or large plate"],
    "difficulty": "moderate",
    "instructions": "Mix a few drops of food coloring into plain yogurt (or use naturally colorful purees like beet or spinach). Spread a thin layer on the highchair tray. Let baby explore with their fingers — smearing, poking, and tasting is all part of the experience. Show them how to draw lines and circles with your finger. Name the colors and describe what they're doing: 'You're making swirls!'",
    "developmental_benefit": "Develops tactile exploration and fine motor control. Introduces cause and effect (I move my hand, color spreads). Safe for the inevitable taste-testing.",
    "tip": "Strip baby down to a diaper for easy cleanup. Lay a splash mat under the highchair. This WILL be messy — embrace it!",
    "tags": ["messy"],
    "source": null
  },
  {
    "age_range_min_months": 6,
    "age_range_max_months": 9,
    "focus_area": "language",
    "title": "Animal Sound Safari",
    "duration_minutes": 10,
    "materials": ["board book with animals or stuffed animals"],
    "difficulty": "simple",
    "instructions": "Open a board book with animal pictures or gather stuffed animals. Point to each animal and make its sound with exaggerated enthusiasm: 'Look, a cow! Moooo! Can you say moo?' Wait a few seconds for any response — babbling, kicking, or smiling all count. Repeat the same animals and sounds. Baby may start trying to imitate the sounds. Pair the sound with a gesture (flap arms for bird, stomp feet for elephant).",
    "developmental_benefit": "Builds vocabulary through animal sounds — often among a baby's first 'words.' Encourages imitation, which is the foundation of language learning.",
    "tip": "Repetition is key. Do the same 4-5 animals every time. Baby needs to hear a sound many times before attempting it.",
    "tags": ["no-prep", "quiet"],
    "source": null
  },
  {
    "age_range_min_months": 9,
    "age_range_max_months": 12,
    "focus_area": "cognitive",
    "title": "Which Cup Is It Under?",
    "duration_minutes": 10,
    "materials": ["3 opaque cups", "small toy"],
    "difficulty": "moderate",
    "instructions": "Place a small toy under one of three overturned cups while baby watches. Slowly slide the cups around and ask: 'Where did it go? Can you find it?' Let baby lift cups to search. Start easy — don't move the cups at first. Just hide and let them find it. Once they get that, try one slow switch. Celebrate every attempt, whether they find it or not. The searching is the learning.",
    "developmental_benefit": "Strengthens object permanence and working memory. Baby must remember where the toy is even when they can't see it — a crucial cognitive skill.",
    "tip": "If baby gets frustrated, make it easier by using only 2 cups or letting the toy peek out slightly.",
    "tags": ["no-prep", "quiet"],
    "source": null
  },
  {
    "age_range_min_months": 9,
    "age_range_max_months": 12,
    "focus_area": "fine_motor",
    "title": "Pincer Grasp Snack Time",
    "duration_minutes": 10,
    "materials": ["small soft foods (peas, blueberry halves, cereal puffs)"],
    "difficulty": "simple",
    "instructions": "Place a few small, soft foods on baby's highchair tray — halved blueberries, cooked peas, or cereal puffs work well. Let baby practice picking them up with their thumb and forefinger (pincer grasp). Don't rush to help. If they're using a full fist, gently model the pincer grip with your own fingers. Space food out so they have to pick up individual pieces rather than grabbing handfuls.",
    "developmental_benefit": "The pincer grasp is a critical fine motor milestone. This precise thumb-forefinger grip is needed for writing, buttoning, and countless daily tasks later.",
    "tip": "Always supervise eating. Cut round foods like blueberries and grapes in half to prevent choking. Food should be soft enough to squish between your fingers.",
    "tags": ["no-prep", "quiet"],
    "source": "AAP feeding guidelines"
  },
  {
    "age_range_min_months": 9,
    "age_range_max_months": 12,
    "focus_area": "creative",
    "title": "Banging Band",
    "duration_minutes": 10,
    "materials": ["wooden spoon", "pots", "plastic containers", "metal bowl"],
    "difficulty": "simple",
    "instructions": "Set out an assortment of pots, plastic containers, and metal bowls upside down. Give baby a wooden spoon and show them how to tap each one. 'Listen to this sound! Now try this one — it's different!' Let them explore freely. Try banging a rhythm and see if baby imitates. Sing a simple song and tap along. Name the sounds: 'That's loud! This one is quiet.'",
    "developmental_benefit": "Introduces cause and effect, rhythm, and auditory discrimination. Baby learns that different actions create different results — a foundational concept for creativity.",
    "tip": "This is LOUD. Save it for a time when noise won't bother others. Your enthusiasm matters more than the music quality.",
    "tags": ["no-prep"],
    "source": null
  },
  {
    "age_range_min_months": 12,
    "age_range_max_months": 18,
    "focus_area": "gross_motor",
    "title": "Ball Rolling Rally",
    "duration_minutes": 15,
    "materials": ["soft ball"],
    "difficulty": "simple",
    "instructions": "Sit on the floor facing your toddler, legs spread in a V-shape with your feet touching theirs (creates a 'pen' so the ball stays between you). Roll a soft ball toward them. Encourage them to push or roll it back. Count each successful roll: 'One! Good roll! Two!' As they get the hang of it, sit farther apart. Eventually try standing and kicking the ball gently back and forth.",
    "developmental_benefit": "Develops hand-eye coordination, turn-taking (a social skill), and gross motor control. Kicking introduces balance while standing on one foot briefly.",
    "tip": "Use a soft, lightweight ball that's easy to grip. A tennis ball is too small — try a soft foam ball about 6 inches in diameter.",
    "tags": ["outdoor", "no-prep"],
    "source": null
  },
  {
    "age_range_min_months": 12,
    "age_range_max_months": 18,
    "focus_area": "language",
    "title": "Body Part Bop",
    "duration_minutes": 10,
    "materials": ["none"],
    "difficulty": "simple",
    "instructions": "Play a body-part naming game. Touch your nose and say 'Nose!' Then touch baby's nose: 'Where's YOUR nose?' Celebrate when they point to or touch the right spot. Start with easy ones: nose, eyes, mouth, ears, tummy, feet, hands. Add one new body part each time you play. Turn it into a song: 'Head, shoulders, knees, and toes' with exaggerated movements.",
    "developmental_benefit": "Builds receptive vocabulary (understanding words before saying them). Most toddlers can point to 3-5 body parts by 18 months. This is also a key pediatrician milestone check.",
    "tip": "Don't test — teach. Say the word while touching the body part many times before asking baby to find it. Make it fun, not a quiz.",
    "tags": ["no-prep", "quiet"],
    "source": "CDC milestone checklist"
  },
  {
    "age_range_min_months": 12,
    "age_range_max_months": 18,
    "focus_area": "cognitive",
    "title": "Shape Sorter Challenge",
    "duration_minutes": 15,
    "materials": ["shape sorter toy"],
    "difficulty": "moderate",
    "instructions": "Start by showing your toddler just 2 shapes (circle and square work best — circle is easiest). Demonstrate slowly: 'The circle goes in the round hole. See? It fits!' Hand the circle to your toddler and point to the right hole. When they get it, add the square. Name shapes and describe them: 'The square has flat sides.' If they get frustrated, guide their hand gently. Never force it — take a break and come back.",
    "developmental_benefit": "Develops spatial reasoning, problem-solving, and shape recognition. The trial-and-error process teaches persistence and logical thinking.",
    "tip": "If you don't have a shape sorter, cut shapes out of a cardboard box lid and use matching cardboard cutouts. DIY works just as well.",
    "tags": ["quiet"],
    "source": null
  },
  {
    "age_range_min_months": 18,
    "age_range_max_months": 24,
    "focus_area": "creative",
    "title": "Crayon Scribble Stories",
    "duration_minutes": 15,
    "materials": ["large crayons", "large paper"],
    "difficulty": "simple",
    "instructions": "Tape a large piece of paper to the table or floor (taping prevents frustration from paper sliding). Give toddler 2-3 chunky crayons. Let them scribble freely. Narrate their art: 'Wow, big red lines! Are you making rain?' Don't correct their grip — at this age, a fist grip is normal. Show them you can draw too — make simple lines, circles, and dots alongside them. Ask: 'What color should I use?'",
    "developmental_benefit": "Develops pre-writing skills, hand strength, and creative expression. Scribbling is the first stage of drawing development — it teaches that tools make marks.",
    "tip": "Use washable crayons and tape paper down well. The artistic process matters infinitely more than the product. Avoid asking 'What is it?' — instead describe what you see.",
    "tags": ["messy"],
    "source": null
  },
  {
    "age_range_min_months": 18,
    "age_range_max_months": 24,
    "focus_area": "social_emotional",
    "title": "Feelings Face Match",
    "duration_minutes": 10,
    "materials": ["none"],
    "difficulty": "simple",
    "instructions": "Make a face showing an emotion and name it: 'I'm making a happy face! See my big smile?' Then ask toddler to copy you. Try: happy, sad, surprised, angry, sleepy. Point out emotions in daily life: 'That baby is crying — she looks sad.' Use a mirror so toddler can see their own expressions. Read a book and pause to name characters' emotions: 'How does the bear look? He looks scared!'",
    "developmental_benefit": "Builds emotional literacy — the ability to recognize and name feelings. Children who can identify emotions develop better self-regulation and empathy.",
    "tip": "Validate all emotions, even 'negative' ones. 'You look frustrated. It's okay to feel frustrated.' Naming the feeling helps them process it.",
    "tags": ["no-prep", "quiet"],
    "source": null
  },
  {
    "age_range_min_months": 18,
    "age_range_max_months": 24,
    "focus_area": "gross_motor",
    "title": "Tape Line Walk",
    "duration_minutes": 10,
    "materials": ["painter's tape"],
    "difficulty": "moderate",
    "instructions": "Use painter's tape to make a straight line on the floor, about 6 feet long. Show your toddler how to walk along the line with one foot in front of the other: 'Let's walk on the line like a tightrope walker!' Hold their hand at first. Once they can manage straight lines, try zigzags, curves, or a big circle. Make it fun: 'Don't fall in the lava!' You can also make two parallel lines as a 'road' to walk between.",
    "developmental_benefit": "Develops balance, body awareness, and foot placement control. Walking on a line requires concentration and motor planning that regular walking doesn't.",
    "tip": "Painter's tape removes cleanly from most floors. If your toddler walks off the line, that's fine — the attempt is what builds the skill. Keep it playful.",
    "tags": ["no-prep"],
    "source": null
  },
  {
    "age_range_min_months": 24,
    "age_range_max_months": 36,
    "focus_area": "cognitive",
    "title": "Color Scavenger Hunt",
    "duration_minutes": 15,
    "materials": ["none"],
    "difficulty": "simple",
    "instructions": "Pick a color and go on a hunt around the house or yard. 'Today we're looking for everything RED! Can you find something red?' When they find something, get excited: 'Yes! The apple is red! What else is red?' Keep a count together. Once they understand, let them pick the color. For extra fun, give them a small bag to collect red things. Try sorting the collection at the end: 'These are all red things we found!'",
    "developmental_benefit": "Reinforces color recognition, observational skills, and categorization. The hunt format makes learning active rather than passive — toddlers learn better when moving.",
    "tip": "Start with primary colors (red, blue, yellow) and solid-colored objects. Patterns and mixed colors can be confusing at first.",
    "tags": ["no-prep", "outdoor"],
    "source": null
  },
  {
    "age_range_min_months": 24,
    "age_range_max_months": 36,
    "focus_area": "fine_motor",
    "title": "Playdough Snakes and Balls",
    "duration_minutes": 15,
    "materials": ["playdough"],
    "difficulty": "simple",
    "instructions": "Give your toddler a ball of playdough. Show them two basic moves: rolling between palms to make a ball, and rolling on the table to make a snake. 'Let's make a big snake! Roll it back and forth like this.' Once they've got snakes, show them how to coil it into a snail. Make balls of different sizes: 'Can you make a tiny one? Now a BIG one!' Use a plastic knife to practice cutting the snake into pieces.",
    "developmental_benefit": "Strengthens hand muscles needed for writing. Rolling, squeezing, and pinching playdough is one of the best fine motor activities for this age. Also develops bilateral coordination (using both hands together).",
    "tip": "If you don't have playdough, make it: 1 cup flour, 1/2 cup salt, 2 tbsp oil, 1/2 cup warm water, food coloring. Keeps for weeks in a sealed container.",
    "tags": ["messy"],
    "source": null
  },
  {
    "age_range_min_months": 24,
    "age_range_max_months": 36,
    "focus_area": "language",
    "title": "Story Time Retelling",
    "duration_minutes": 15,
    "materials": ["favorite picture book"],
    "difficulty": "moderate",
    "instructions": "Read a familiar book together. Then close the book and ask your toddler to retell the story. Help with prompts: 'What happened first? The caterpillar was hungry! Then what did he eat?' Accept any version — accuracy doesn't matter at this age. Use the pictures if they need help: flip through and let them narrate what they see. Try retelling the story with stuffed animals or toys acting it out.",
    "developmental_benefit": "Develops narrative skills, sequencing, and memory. Retelling requires understanding beginning, middle, and end — a skill that transfers to writing and communication later.",
    "tip": "Pick a book your toddler has heard MANY times — 'The Very Hungry Caterpillar,' 'Brown Bear,' or 'Goodnight Moon' are great choices. Familiarity builds confidence.",
    "tags": ["quiet"],
    "source": null
  }
]
```

This is getting very long. Let me continue with the remaining seed files more concisely.

- [ ] **Step 2: Create seed meals (~20)**

Create `supabase/seed/meals.json` with ~20 age-appropriate meals covering breakfast, lunch, dinner, and snack across the 6m+ age brackets. Each meal should follow the `MealTemplate` schema with complete ingredients (name, amount, unit, category) and clear step-by-step instructions.

**Key requirements for the meal data:**
- Ingredients use the structure: `[{"name": "banana", "amount": 1, "unit": "medium", "category": "produce"}]`
- Include allergen tags: `["dairy"]`, `["eggs"]`, etc.
- Include feeding approach: `["puree"]`, `["blw"]`, or `["puree", "blw", "combo"]`
- Cover all meal types and a range of age brackets from 6-36 months

See the full seed file in `supabase/seed/meals.json` (generated during implementation — follow the `MealTemplate` type in `types/database.ts` exactly).

- [ ] **Step 3: Create seed milestone templates (~30)**

Create `supabase/seed/milestone-templates.json` with ~30 CDC-sourced developmental milestones across all age brackets and categories (physical, language, cognitive, social). Example:

```json
[
  {
    "age_range_min_months": 0,
    "age_range_max_months": 3,
    "category": "physical",
    "title": "Lifts head during tummy time",
    "description": "When placed on tummy, baby can lift head 45 degrees and hold briefly",
    "source": "CDC"
  },
  {
    "age_range_min_months": 0,
    "age_range_max_months": 3,
    "category": "social",
    "title": "Smiles at people",
    "description": "Begins to develop a social smile, smiling in response to your smile",
    "source": "CDC"
  }
]
```

Generate ~30 entries covering all brackets and categories. Follow the `MilestoneTemplate` type.

- [ ] **Step 4: Create seed journal prompts (~20)**

Create `supabase/seed/journal-prompts.json`:

```json
[
  {"prompt_text": "What's the funniest thing your baby did this week?", "theme": "humor"},
  {"prompt_text": "What song do you find yourself singing most to your baby?", "theme": "memories"},
  {"prompt_text": "What feature of yours do you see in your baby?", "theme": "memories"},
  {"prompt_text": "What's been the hardest part of your week?", "theme": "feelings"},
  {"prompt_text": "What moment made you feel most proud as a parent today?", "theme": "feelings"},
  {"prompt_text": "What do you hope your baby remembers about this time?", "theme": "hopes"},
  {"prompt_text": "What surprised you about parenthood this week?", "theme": "feelings"},
  {"prompt_text": "Describe your morning routine in detail — the chaos and the calm.", "theme": "daily_life"},
  {"prompt_text": "What's one thing you want to remember about today?", "theme": "memories"},
  {"prompt_text": "What new food did your baby try recently? How did it go?", "theme": "daily_life"},
  {"prompt_text": "What did you dream about for your life before your baby came along?", "theme": "hopes"},
  {"prompt_text": "What's your baby's favorite toy right now and why do you think they love it?", "theme": "daily_life"},
  {"prompt_text": "Who has been your biggest support as a parent? What did they do?", "theme": "feelings"},
  {"prompt_text": "What's a skill your baby is working on right now?", "theme": "daily_life"},
  {"prompt_text": "Write about a quiet moment you shared with your baby today.", "theme": "memories"},
  {"prompt_text": "What kind of person do you hope your baby grows up to be?", "theme": "hopes"},
  {"prompt_text": "What made you laugh out loud today?", "theme": "humor"},
  {"prompt_text": "What's the most unexpected thing about being a parent?", "theme": "feelings"},
  {"prompt_text": "Describe the look on your baby's face when they see you after being apart.", "theme": "memories"},
  {"prompt_text": "If your baby could talk right now, what do you think they'd say to you?", "theme": "humor"}
]
```

- [ ] **Step 5: Create seed journal templates (~8)**

Create `supabase/seed/journal-templates.json`:

```json
[
  {
    "title": "Monthly Update",
    "sections": [
      {"heading": "How big I am now", "placeholder_text": "Weight, height, clothing size..."},
      {"heading": "New skills this month", "placeholder_text": "What new things can you do?"},
      {"heading": "Favorite foods", "placeholder_text": "What do you love to eat?"},
      {"heading": "Favorite toys and activities", "placeholder_text": "What keeps you entertained?"},
      {"heading": "Sleep schedule", "placeholder_text": "Naps, bedtime, wake-ups..."},
      {"heading": "Funniest moment", "placeholder_text": "What made us laugh this month?"}
    ]
  },
  {
    "title": "First Time!",
    "sections": [
      {"heading": "The milestone", "placeholder_text": "What happened for the first time?"},
      {"heading": "How it happened", "placeholder_text": "Tell the story — where were you, what led up to it?"},
      {"heading": "How I felt", "placeholder_text": "What emotions did you experience?"},
      {"heading": "Who was there", "placeholder_text": "Who got to witness this moment?"}
    ]
  },
  {
    "title": "A Day in Our Life",
    "sections": [
      {"heading": "Morning", "placeholder_text": "Wake up, breakfast, morning activities..."},
      {"heading": "Afternoon", "placeholder_text": "Naps, outings, playtime..."},
      {"heading": "Evening", "placeholder_text": "Dinner, bath time, bedtime routine..."},
      {"heading": "The best part of today", "placeholder_text": "What was your favorite moment?"}
    ]
  },
  {
    "title": "Letter for Your Birthday",
    "sections": [
      {"heading": "Dear baby", "placeholder_text": "Start your birthday letter..."},
      {"heading": "This year you learned", "placeholder_text": "All the amazing things you can do now..."},
      {"heading": "Your personality", "placeholder_text": "What makes you uniquely you?"},
      {"heading": "My wish for your next year", "placeholder_text": "What I hope for you..."}
    ]
  },
  {
    "title": "Things You Love Right Now",
    "sections": [
      {"heading": "Foods", "placeholder_text": "Your current favorites..."},
      {"heading": "Toys and games", "placeholder_text": "What you reach for first..."},
      {"heading": "Songs and books", "placeholder_text": "What we play and read on repeat..."},
      {"heading": "People", "placeholder_text": "Who makes you smile biggest..."},
      {"heading": "Activities", "placeholder_text": "What you could do all day..."}
    ]
  },
  {
    "title": "Mama/Papa's Honest Check-In",
    "sections": [
      {"heading": "How I'm really feeling", "placeholder_text": "Be honest — no one else reads this..."},
      {"heading": "What's been hard", "placeholder_text": "The struggles right now..."},
      {"heading": "What's been beautiful", "placeholder_text": "The moments that make it worth it..."},
      {"heading": "What I need", "placeholder_text": "From myself, from others, from life..."}
    ]
  },
  {
    "title": "Funny Things You Do",
    "sections": [
      {"heading": "The moment", "placeholder_text": "What hilarious thing happened?"},
      {"heading": "Your reaction", "placeholder_text": "What did you do or say?"},
      {"heading": "Our reaction", "placeholder_text": "How hard did we laugh?"}
    ]
  },
  {
    "title": "When You Were Sick",
    "sections": [
      {"heading": "What happened", "placeholder_text": "Symptoms, doctor visits..."},
      {"heading": "How we got through it", "placeholder_text": "What helped, who helped..."},
      {"heading": "What I want to remember", "placeholder_text": "The cuddles, the worry, the relief when you got better..."}
    ]
  }
]
```

- [ ] **Step 6: Create seed README with content generation prompt**

Create `supabase/seed/README.md`:

```markdown
# BabyBloom Content Seed Data

This directory contains the initial seed data for the BabyBloom content library.

## Current seed counts (development)
- Activities: ~20
- Meals: ~20
- Milestone templates: ~30
- Journal prompts: ~20
- Journal templates: ~8

## Target counts (launch)
- Activities: ~350
- Meals: ~390
- Milestone templates: ~80-100
- Journal prompts: ~50-80
- Journal templates: ~10-15

## How to seed

1. Run `supabase/schema.sql` in the Supabase SQL Editor
2. Run `supabase/rls.sql` in the Supabase SQL Editor
3. Import each JSON file into its corresponding table via the Supabase dashboard (Table Editor → Import)

## Content Generation Prompt

Use this prompt with Claude to batch-generate additional content:

---

You are a pediatric development specialist and parent educator creating content
for BabyBloom, a parenting app for babies 0-3 years old.

Generate [NUMBER] activities for the [AGE RANGE] age bracket in the
[FOCUS AREA] developmental area.

**Output format:** JSON array matching this exact schema:
{
  "age_range_min_months": [MIN],
  "age_range_max_months": [MAX],
  "focus_area": "[FOCUS_AREA]",
  "title": "short descriptive title",
  "duration_minutes": number,
  "materials": ["item1", "item2"] or ["none"],
  "difficulty": "simple" | "moderate" | "involved",
  "instructions": "detailed step-by-step instructions",
  "developmental_benefit": "why this activity matters developmentally",
  "tip": "practical parent tip",
  "tags": subset of ["outdoor", "messy", "quiet", "no-prep"],
  "source": "attribution or null"
}

**Quality requirements:**
- Instructions must be specific enough to follow without googling
- Include exact quantities, distances, and durations where relevant
- Materials should be common household items when possible
- Include safety notes where relevant (choking hazards, supervision needs)
- Tone: warm, encouraging, practical. As if a friendly pediatric OT is explaining
- Each activity should feel genuinely useful, not filler
- Avoid generic advice ("play with your baby") — be specific about WHAT to do
- Developmental benefits should explain WHY this matters, not just what skill it builds

**Developmental context for [AGE RANGE]:**
[Include 3-4 sentences about what babies can typically do at this age,
what they're working toward, and what kinds of stimulation they need.]

---
```

- [ ] **Step 7: Commit**

```bash
git add supabase/seed/
git commit -m "feat: add seed content — activities, meals, milestones, prompts, templates"
```

---

## Task 15: Verify the Full Foundation Works

- [ ] **Step 1: Start the Expo dev server**

```bash
cd /Users/indigo/programming/babybloom
npx expo start
```

Expected: Metro bundler starts, QR code displayed.

- [ ] **Step 2: Verify in Expo Go or simulator**

Open in Expo Go or iOS Simulator. Expected flow:
1. App shows loading screen briefly
2. Redirects to login screen (no session)
3. Can navigate to signup, create account
4. After email confirmation and login, redirects to onboarding
5. Complete 3 onboarding screens
6. Lands on Activities tab with placeholder content
7. Can switch between all 5 tabs
8. Profile tab shows baby name, age, and sign out button

- [ ] **Step 3: Verify Supabase integration**

After signing up and completing onboarding:
- Check Supabase dashboard → `babies` table → baby record exists with correct data
- Check `auth.users` → user exists
- Verify RLS: try accessing another user's data (should be denied)

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: foundation complete — auth, onboarding, navigation, content infrastructure"
```

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | Initialize Expo project | Project scaffolding |
| 2 | Colors, typography, constants | `constants/*` |
| 3 | TypeScript types | `types/database.ts` |
| 4 | Database schema & RLS | `supabase/schema.sql`, `supabase/rls.sql` |
| 5 | Supabase client & MMKV | `lib/*` |
| 6 | Auth store | `stores/authStore.ts` |
| 7 | Baby store | `stores/babyStore.ts` |
| 8 | Content sync service | `services/contentSync.ts` |
| 9 | UI primitives | `components/ui/*` |
| 10 | Root layout & auth guard | `app/_layout.tsx`, `app/index.tsx` |
| 11 | Auth screens | `app/(auth)/*` |
| 12 | Onboarding screens | `app/(onboarding)/*` |
| 13 | Tab navigator & placeholders | `app/(tabs)/*` |
| 14 | Seed content data | `supabase/seed/*` |
| 15 | Verify everything works | Manual testing |
