# BabyBloom MVP Design Spec

**Date:** 2026-04-09
**Status:** Approved
**Scope:** Phase 1 MVP — Auth, onboarding, content library, 4 feature tabs, premium gates (visual only)

---

## 1. Architecture Overview

**Approach:** Expo Managed + Supabase Direct (Approach A)

- React Native app built with Expo (managed workflow, EAS Build)
- Supabase handles auth, Postgres database, and storage
- App talks directly to Supabase via `@supabase/supabase-js` — no custom backend for Phase 1
- RLS policies enforce all authorization at the DB level
- Business logic (activity selection, meal plan generation, grocery aggregation) runs client-side
- Content library cached locally in MMKV for fast reads
- Zustand for UI state management
- Expo Router for file-based navigation

**Phase 1 explicitly excludes:** push notifications, photo attachments, PDF export, RevenueCat integration, dark mode, offline write queuing, WHO percentile curves, admin panel. Premium features show lock icons only.

---

## 2. Project Structure

```
babybloom/
├── app/                          # Expo Router file-based routing
│   ├── (auth)/                   # Auth screens (login, signup, forgot-password)
│   ├── (onboarding)/             # Onboarding flow screens
│   ├── (tabs)/                   # Main tab navigator
│   │   ├── activities/           # Activities tab + nested screens
│   │   ├── meals/                # Meal planning tab + nested screens
│   │   ├── milestones/           # Growth & milestones tab + nested screens
│   │   ├── journal/              # Journal & letters tab + nested screens
│   │   └── profile/              # Settings & baby profile tab
│   └── _layout.tsx               # Root layout with auth guard
├── components/
│   ├── ui/                       # Primitives (Button, Card, Input, Badge, Modal, etc.)
│   └── features/                 # Feature composites (ActivityCard, MealCard, GrowthChart, etc.)
├── lib/
│   ├── supabase.ts               # Supabase client init
│   ├── mmkv.ts                   # MMKV storage instance
│   └── utils.ts                  # Date helpers, unit conversion, age calculation
├── stores/                       # Zustand stores
│   ├── authStore.ts              # Auth state + session
│   ├── babyStore.ts              # Active baby profile + switcher
│   ├── activityStore.ts          # Daily picks, completion log, favorites
│   ├── mealStore.ts              # Meal plans, grocery lists
│   ├── milestoneStore.ts         # Growth records, milestones
│   └── journalStore.ts           # Journal entries, letters, prompts
├── services/                     # Business logic (algorithms, sync)
│   ├── activitySelection.ts      # Daily activity algorithm
│   ├── mealPlanGeneration.ts     # Weekly meal plan algorithm
│   ├── groceryAggregation.ts     # Grocery list builder
│   └── contentSync.ts            # Library sync + versioning
├── constants/
│   ├── colors.ts                 # Playful color palette
│   ├── typography.ts             # Font scale
│   └── ageRanges.ts              # Age bracket definitions + overlap logic
├── types/                        # TypeScript types matching DB schema
└── assets/                       # Icons, illustrations, fonts
```

**Key decisions:**
- Expo Router (file-based) over bare React Navigation — less boilerplate, same underlying library
- Services layer isolates algorithms from stores and components — testable and swappable
- Zustand stores are thin — manage UI state, delegate to services and Supabase
- MMKV for content library cache (synchronous, fast). Supabase for all user data.

---

## 3. Auth & Onboarding

### Auth Flow

- Supabase Auth with three providers: email/password, Apple Sign-In, Google OAuth
- Auth state in `authStore` listening to Supabase `onAuthStateChange`
- Session tokens stored via `expo-secure-store`
- Forgot password via Supabase magic link email

**Root layout routing logic:**
- Unauthenticated → auth screens
- Authenticated, no baby profile → onboarding
- Authenticated with baby → main tabs

### Onboarding (3 screens)

1. **Baby Profile:** Name, date of birth (date picker). Photo placeholder (no upload in Phase 1).
2. **Dietary Info:** Allergies multi-select (milk, eggs, peanuts, tree nuts, wheat, soy, fish, shellfish, sesame + custom entry). Feeding approach radio (BLW / puree / combo) — only displayed if baby is 6+ months based on DOB from step 1.
3. **Preferences:** Focus area priorities — pick top 3 from: gross motor, fine motor, language, cognitive, social-emotional, sensory, creative.

**After onboarding:**
- Baby record created in `babies` table
- Content library sync triggers (fetch templates from Supabase → cache to MMKV)
- User lands on Activities tab with first 3 daily picks

### Multi-Baby Support

- Data model supports from day one — all tables reference `baby_id`
- "Add Another Child" in Profile tab runs onboarding screens 1-3 again
- Active baby stored in `babyStore`, all queries filter by it
- Baby switcher: horizontal pill selector in Profile tab

---

## 4. Content Library & Sync

### Storage Architecture

```
Supabase (source of truth)          MMKV (local cache)
┌─────────────────────────┐         ┌──────────────────┐
│ activity_templates      │──sync─▶ │ activities_cache  │
│ meal_templates          │──sync─▶ │ meals_cache       │
│ milestone_templates     │──sync─▶ │ milestones_cache  │
│ journal_prompts         │──sync─▶ │ prompts_cache     │
│ journal_templates       │──sync─▶ │ templates_cache   │
│ content_sync            │──sync─▶ │ content_version   │
└─────────────────────────┘         └──────────────────┘
```

### Sync Strategy

- **First launch:** Full fetch of all template tables, serialize to MMKV. ~800 records total, ~1-2MB.
- **Subsequent opens:** Compare local `content_version` with `content_sync` table. If server version is higher, re-fetch the updated table(s). Full re-fetch per table (no delta sync for MVP — dataset is small enough).
- **`content_sync` table:** One row per content table, each with `version` integer and `last_updated` timestamp. Bump version when content is added/edited in Supabase.

### Age Bracket System

```typescript
const AGE_BRACKETS = [
  { id: '0-3m',   min: 0,  max: 3  },
  { id: '3-6m',   min: 3,  max: 6  },
  { id: '6-9m',   min: 6,  max: 9  },
  { id: '9-12m',  min: 9,  max: 12 },
  { id: '12-18m', min: 12, max: 18 },
  { id: '18-24m', min: 18, max: 24 },
  { id: '2-3y',   min: 24, max: 36 },
];
```

- Baby age in months: `differenceInMonths(now, dob)`
- 1-month overlap window: `age >= bracket.min - 1 && age <= bracket.max`
- Activities and meals use `age_range_min_months` / `age_range_max_months` — content can span multiple brackets

### Prep Supply List ("Get Ready" Card)

Derived from the content library, not a separate dataset:

1. Get baby's current + next age bracket
2. Collect unique materials from eligible `activity_templates`
3. Exclude trivials ("none", "household items")
4. Group by category: Sensory, Art, Motor, Outdoor, Household
5. Show as a dismissible checklist card on Activities tab

**Appears:** First time on Activities tab after onboarding, and when baby crosses into a new age bracket. Dismissal stored in MMKV.

---

## 5. Activities Tab

### Screen Layout

- **Header:** "Activities" title + saved/favorites icon (top right)
- **Date strip:** Horizontal scrollable week view, today highlighted
- **Today's Picks:** 3 activity cards stacked vertically
- **Refresh button:** "Refresh picks" with remaining count badge (e.g., "2 left today")
- **Explore section:** Below the fold — horizontal focus area chips, tapping opens filtered library list. Tag filters: outdoor, no-prep, messy, quiet.

### Activity Card

**Collapsed:** Focus area color badge (left edge accent), title, duration + difficulty + materials count, completion checkbox (right), bookmark icon.

**Expanded (on tap):** All the above plus full instructions, developmental benefit, parent tip, materials list.

### Daily Selection Algorithm

```
activitySelection.ts

Input: baby age in months, activity_log (last 14 days), weekly completion log

1. FILTER content library → age-eligible (with 1-month overlap)
2. EXCLUDE activities completed in last 14 days (by activity_template_id)
3. SCORE remaining:
   a. Focus area gap (weight: 0.5) — under-represented areas this week score higher
   b. Difficulty variety (weight: 0.3) — boost under-represented difficulty levels
   c. Material simplicity (weight: 0.2) — fewer/no materials score slightly higher
4. TOP-K with randomness:
   — Sort by score, take top 10
   — Randomly select 3 from top 10, weighted by score
5. PERSIST to activity_log (pick_date=today, pick_position=1/2/3, completed=false)
```

### Caching & Refresh

- Today's picks written to `activity_log` on generation. Reopening the app queries existing picks before re-running the algorithm.
- Free: 3 refreshes/day, tracked in `babyStore` (resets at midnight local time). Each refresh re-runs the algorithm, excluding replaced activities.
- Premium: unlimited (lock icon + "Upgrade" prompt for MVP).

### Favorites

- Bookmark toggles `saved = true` on `activity_log` record
- Saved screen: all bookmarked activities across all time
- "Add to Today" on saved activities creates new `activity_log` entry

### Premium Gate

- "Create Custom Activity" button at bottom of Explore section
- Free users: lock icon → bottom sheet preview + "Coming Soon"

---

## 6. Meal Planning Tab

### Screen Layout

- **Header:** "Meal Planning" title + history icon (top right)
- **Active plan:** 7-day horizontal scroll with day cards (if plan exists)
- **No plan state:** Illustration + "Generate This Week's Plan" CTA
- **Style selector** (before generating): "Daily Cooking" vs "Batch Cook" toggle

### Day Card

Day name + date. 4 meal slots (breakfast, lunch, dinner, snack) each showing: meal title, prep time badge, feeding approach icon. Tap slot → full recipe. Swap icon on each slot.

### Full Recipe Screen

Title, prep time, feeding approach badges, allergen warnings, ingredients list with quantities, step-by-step instructions, tags.

### Meal Plan Generation Algorithm

```
mealPlanGeneration.ts

Input: baby age, allergies, restrictions, feeding approach, style (weekly/batch)

1. FILTER library → age-eligible, feeding-approach-compatible
2. EXCLUDE meals containing flagged allergens
3. BUILD 7-day plan:
   For each day, pick breakfast/lunch/dinner/snack ensuring:
   — No protein repeated same day
   — At least 2 fruit and 2 vegetable servings per day (via ingredient category tags)
   — No exact meal repeated within the week
4. BATCH MODE additions:
   — Prioritize freezer_friendly and batch_friendly
   — Cluster overlapping-ingredient meals on adjacent days
   — Generate "Prep Day" summary: meals to make ahead, total prep time, storage notes
5. PERSIST to meal_plans table
```

### Grocery List

```
groceryAggregation.ts

Input: meal_plan (7 days of template IDs)

1. COLLECT all ingredients from all meals
2. NORMALIZE: lowercase, singularize, strip modifiers
3. DEDUPLICATE by normalized name + unit, SUM quantities
4. GROUP by store section: Produce, Dairy, Protein, Grains & Bread, Pantry, Frozen, Other
5. PERSIST to grocery_lists table
```

**Grocery list screen:** Grouped by section with collapsible headers. Checkboxes per item. Checked items dim and move to bottom of section. "Add Item" button for manual additions.

### Swap Flow

Tap swap icon → bottom sheet with 3 alternatives from library (same meal type, age, restrictions). Pick one → plan updates, grocery list recalculates. Premium: "Custom swap" option (locked for free).

### History

List of past week plans. Tap to view. "Reuse This Plan" duplicates to current week.

---

## 7. Milestones & Growth Tracking Tab

Segmented control at top: **Growth | Milestones**

### Growth Sub-Section

**Latest stats card:** Most recent weight, height, head circumference with date.

**Add Entry form:** Date (default today), weight (number + unit toggle lb↔kg), height (number + unit toggle in↔cm), head circumference (same toggle), notes. All measurements optional.

**Unit handling:**
- User preference stored on baby profile (`preferred_units`: imperial or metric)
- Display in preferred unit
- Store canonically in metric (kg, cm)
- Convert on input/output via `lib/utils.ts`

**Growth charts:**
- Weight-over-time and height-over-time line charts
- Library: `victory-native`
- X-axis: age in months. Y-axis: measurement in user's preferred unit.
- Minimum 2 data points to render. Below that: "Add one more measurement to see your growth chart"
- WHO percentile curves: Phase 2 (premium)

**Growth log:** Reverse-chronological list below charts. Swipe to delete (confirm dialog), tap to edit (pre-filled form).

### Milestones Sub-Section

Two views via toggle: **Checklist | Timeline**

**Checklist view:**
- Grouped by category: Physical, Language, Cognitive, Social
- Ordered by typical age within each category
- Pre-loaded from `milestone_templates` (CDC/WHO sourced)
- Each item: title, typical age range, status (not yet / achieved)
- Marking achieved: prompts for date (default today) + optional notes
- "Add Custom Milestone" button at bottom of each category

**Timeline view:**
- Vertical chronological timeline, newest at top
- Each entry: date, category color dot, title, notes snippet
- Colors: Physical=blue, Language=green, Cognitive=purple, Social=orange
- Tap for detail view. Filter chips for categories.

**Milestone templates:** ~80-100 items sourced from CDC developmental milestones + WHO motor milestones, organized by age bracket and category.

---

## 8. Journal & Letters Tab

### Screen Layout

- **Header:** "Journal" title + search icon (top right)
- **Daily prompt card:** "💬 [Baby name] wants to know..." with question. Tap to start entry with prompt as title. Dismiss button. New prompt daily.
- **Mood strip:** Last 14 days of mood emojis, gaps as empty circles. If 7+ moods logged, shows summary below: "You've been feeling mostly 🥰 this week"
- **Filter chips:** All | Journal | Letters
- **Entry feed:** Reverse-chronological cards

### Entry Types

**Journal card:** Date + mood emoji, title (or first line), content preview (2-3 lines truncated). Tap to expand.

**Letter card (distinct treatment):** Warm parchment-like background tint. "Dear [baby name]," as header. Handwriting-style display font (standard input for writing). Envelope/seal icon.

### New Entry Flow

FAB (bottom right) → three options:
- "Journal Entry"
- "Letter to [baby name]"
- "Use a Template"

**Journal form:** Date, title (optional), content (multiline), mood selector, mic icon for voice input.

**Letter form:** Date, content (with "Dear [baby name]," pre-filled), mood selector, mic icon. No title field.

**Template form:** Pick from template list → opens form with section headers as placeholders to fill in.

### Voice Transcription

- Mic icon next to text input on journal and letter forms
- Uses device built-in speech recognition via `expo-speech-recognition` (free, no API cost)
- Populates text field — parent reviews and edits before saving
- `voice_transcribed` flag stored on entry

### Mood Selector

8 emoji options: 😊 😴 😰 🥰 😤 😢 💪 🤔
Labels: Happy, Tired, Anxious, Loving, Frustrated, Sad, Strong, Reflective
Single select, optional.

### Journal Prompts

- ~50-80 prompts seeded, categorized by theme: memories, feelings, hopes, daily_life, humor
- Daily prompt: random pick the user hasn't dismissed in last 30 days
- Dismissal tracking in MMKV (not worth a Supabase table)
- Examples: "What's the funniest thing I did this week?", "What song do you sing to me most?", "What did you dream about for your life before I came along?"

### Journal Templates

~10-15 templates for MVP:
- "Monthly Update" — weight, new skills, favorite foods, toys, sleep, funniest moment
- "First Time" — what happened, how you felt, who was there
- "A Day in Our Life" — morning, afternoon, evening
- "Letter for Your Birthday" — guided birthday letter
- "Things You Love Right Now" — foods, toys, songs, people, activities
- "Mama/Papa's Honest Check-In" — how I'm feeling, what's hard, what's beautiful, what I need

Stored in `journal_templates` table, cached with content library.

### Search & Filter

- Search bar: full-text search across title + content
- Filter chips: All / Journal / Letters
- Client-side filtering on cached entries for MVP (dataset per baby will be small)

### Edit & Delete

Long-press or edit icon. Edit opens pre-filled form. Delete requires confirmation.

---

## 9. Profile Tab & Premium Gates

### Profile Tab Layout

**Baby section (top):**
- Active baby card: name, age (auto-calculated), photo placeholder
- "Edit Profile" → baby profile form
- "Add Another Child" → onboarding screens 1-3
- Baby switcher: horizontal pill selector (if multiple babies)

**Settings section:**
- Units: Imperial / Metric toggle
- Refresh limit display: "3/day" (free) or "Unlimited" (premium)
- Account: email, "Change Password", "Sign Out"
- About: version, "Rate the App", "Send Feedback" (mailto), privacy policy, terms

**Premium banner:** Persistent card — "Unlock BabyBloom Premium" with feature list and CTA. For MVP: paywall screen is static comparison table, CTA says "Coming Soon" or collects email.

### Premium Gates (MVP Behavior)

| Location | Free user sees | Tap behavior |
|---|---|---|
| Activities → "Create Custom Activity" | Lock icon + "Premium" badge | Bottom sheet: feature preview + "Coming Soon" |
| Meals → "Custom Plan" | Lock icon + "Premium" badge | Same bottom sheet |
| Meals → "Custom Swap" | Disabled with lock | Same bottom sheet |
| Activities → Refresh after 3 used | "Upgrade for unlimited" | Same bottom sheet |
| Growth → WHO percentile toggle | Lock on toggle | Same bottom sheet |

**Premium bottom sheet (reusable component):** Feature illustration/icon, one-line description, "Coming with BabyBloom Premium", "Notify Me" button (stores interest flag).

---

## 10. Database Schema

### Modified from Original Spec

```sql
-- Auth handled by Supabase Auth

CREATE TABLE babies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE,
  activity_template_id uuid REFERENCES activity_templates(id),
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

CREATE TABLE meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  style text CHECK (style IN ('weekly', 'batch')),
  meals jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE grocery_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id uuid REFERENCES meal_plans(id) ON DELETE CASCADE,
  items jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE growth_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE,
  date date NOT NULL,
  weight_kg decimal,
  height_cm decimal,
  head_circ_cm decimal,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE,
  date date,
  category text CHECK (category IN ('physical', 'language', 'cognitive', 'social')),
  title text NOT NULL,
  notes text,
  photo_url text,                   -- Phase 2: unused in Phase 1
  is_suggested boolean DEFAULT false,
  suggested_template_id uuid REFERENCES milestone_templates(id),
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

CREATE TABLE journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  baby_id uuid REFERENCES babies(id) ON DELETE CASCADE,
  date date NOT NULL,
  entry_type text DEFAULT 'journal' CHECK (entry_type IN ('journal', 'letter')),
  title text,
  content text NOT NULL,
  mood text,
  photo_urls text[] DEFAULT '{}',   -- Phase 2: unused in Phase 1
  template_id uuid REFERENCES journal_templates(id),
  prompt_id uuid REFERENCES journal_prompts(id),
  voice_transcribed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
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

CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  status text CHECK (status IN ('free', 'trial', 'premium', 'expired')),
  revenucat_id text,
  trial_start timestamptz,
  premium_start timestamptz,
  premium_end timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE content_sync (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  last_updated timestamptz DEFAULT now(),
  version int DEFAULT 1
);
```

### RLS Policies

- **`babies`:** `user_id = auth.uid()` — users CRUD only their own babies
- **Baby-scoped tables** (`activity_log`, `meal_plans`, `grocery_lists`, `growth_records`, `milestones`, `journal_entries`): access only if `baby_id` belongs to a baby owned by `auth.uid()` (join check against `babies`)
- **Content tables** (`activity_templates`, `meal_templates`, `milestone_templates`, `journal_prompts`, `journal_templates`, `content_sync`): SELECT only for all authenticated users
- **`subscriptions`:** `user_id = auth.uid()` — read own row only

### meal_plans.meals Structure

```json
{
  "days": [
    {
      "date": "2026-04-14",
      "breakfast_id": "uuid",
      "lunch_id": "uuid",
      "dinner_id": "uuid",
      "snack_id": "uuid"
    }
  ],
  "prep_day": {
    "meals_to_prep": ["uuid", "uuid"],
    "total_prep_minutes": 90,
    "instructions": "text"
  }
}
```

---

## 11. Visual Design Direction

**Style:** Playful and colorful — captivating, beautiful, easy to use.

**Characteristics:**
- Bright, saturated color palette with distinct colors per focus area / category
- Rounded corners, soft shadows, generous spacing
- Fun icons and illustrated elements (not photographic)
- Bold typography with friendly, rounded typeface
- Color-coded categories throughout (focus areas, milestone categories, mood emojis)
- Light mode only for Phase 1. Dark mode in Phase 2.

**Focus area colors (activities):**
- Gross Motor: coral/red
- Fine Motor: orange
- Language: teal
- Cognitive: purple
- Social-Emotional: pink
- Sensory: yellow
- Creative: green

**Milestone category colors:**
- Physical: blue
- Language: green
- Cognitive: purple
- Social: orange

---

## 12. Content Seeding Strategy

### MVP Development Seed (built during development)

- Activities: ~20 (3 per age bracket, covering all 7 focus areas)
- Meals: ~20 (spread across age brackets and meal types)
- Milestone templates: ~30 (5-8 per age bracket, CDC-sourced)
- Journal prompts: ~20 (4 per theme: memories, feelings, hopes, daily_life, humor)
- Journal templates: ~8 core templates

### Full Library (generated before TestFlight)

- Activities: ~350 (target per bracket: 0-3m=30, 3-6m=40, 6-9m=50, 9-12m=50, 12-18m=60, 18-24m=60, 2-3y=60)
- Meals: ~390 (per bracket: 15 breakfasts, 20 lunches, 20 dinners, 10 snacks × 6 brackets from 6m+)
- Milestone templates: ~80-100
- Journal prompts: ~50-80
- Journal templates: ~10-15

### Content Generation Approach

Batch-generate with Claude using a structured prompt that:
- Establishes tone: warm, encouraging, practical, safety-conscious
- Provides the exact JSON schema for each content type
- Includes age bracket developmental context
- Enforces quality rules: specific enough to follow without googling, common household materials preferred, safety notes where relevant
- Outputs JSON arrays matching the database schema exactly

A detailed prompt template will be provided alongside the seed content.

---

## 13. Navigation Structure

**5 bottom tabs:**
1. Activities (daily picks, explore library)
2. Meals (weekly plan, grocery list, recipes)
3. Milestones (growth tracking, milestone checklist, timeline)
4. Journal (entries, letters, prompts, templates)
5. Profile (baby management, settings, premium)

**Auth guard in root layout:** Unauthenticated → (auth) group. Authenticated without baby → (onboarding) group. Authenticated with baby → (tabs) group.

**Stack navigators within each tab** for detail screens (recipe view, full journal entry, growth entry form, etc.).

---

## 14. Key Dependencies

```json
{
  "expo": "~52",
  "expo-router": "~4",
  "expo-secure-store": "latest",
  "@supabase/supabase-js": "^2",
  "react-native-mmkv": "latest",
  "zustand": "^4",
  "victory-native": "latest",
  "date-fns": "latest",
  "expo-speech-recognition": "latest",
  "react-native-reanimated": "latest",
  "react-native-gesture-handler": "latest"
}
```

---

## 15. Out of Scope for Phase 1

- Push notifications (Phase 2)
- Photo attachments on milestones/journal (Phase 2)
- RevenueCat integration / actual payments (Phase 2)
- Dark mode (Phase 2)
- Offline write queuing (Phase 2)
- PDF journal export (Phase 3)
- WHO growth percentile curves (Phase 2, premium)
- Admin panel for content management (Phase 3)
- Weekly summary / shareable cards (Phase 2)
- Food preference learning (Phase 3)
- Activity difficulty auto-progression (Phase 3)
