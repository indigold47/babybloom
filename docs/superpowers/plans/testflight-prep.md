# BabyBloom — TestFlight Prep Spec

> **Status:** MVP feature-complete (`mvp-feature-complete` tag). These are the remaining production-readiness items before cutting a TestFlight build.

---

## Overview

Five work areas remain before TestFlight:

| # | Area | Effort | Blocking TF? |
|---|------|--------|--------------|
| 1 | App assets (icon, splash) | Low | Yes |
| 2 | EAS Build configuration | Low–Medium | Yes |
| 3 | Production Supabase + full seed content | Medium | Yes |
| 4 | Crash reporting (Sentry) | Low | Recommended |
| 5 | App Store Connect listing | Low | Yes (internal TF needs it) |

---

## 1. App Assets

### Current state
- `assets/icon.png` — placeholder (Expo default)
- `assets/splash-icon.png` — placeholder
- `assets/adaptive-icon.png` — placeholder (Android)

### Required deliverables

| Asset | Size | Format | Notes |
|-------|------|--------|-------|
| App icon | 1024×1024 px | PNG, no alpha | Apple requirement; EAS auto-scales |
| Splash image | 1242×2688 px | PNG | `resizeMode: contain`, bg `#FFF9F0` (brand warm white) |
| Android adaptive icon (foreground) | 1024×1024 px | PNG with alpha | Centred content within 66% safe zone |

### `app.json` changes needed

```json
"splash": {
  "image": "./assets/splash-icon.png",
  "resizeMode": "contain",
  "backgroundColor": "#FFF9F0"
},
"ios": {
  "bundleIdentifier": "app.babybloom.ios",
  "buildNumber": "1",
  ...
},
"android": {
  "package": "app.babybloom.android",
  "versionCode": 1,
  "adaptiveIcon": {
    "foregroundImage": "./assets/adaptive-icon.png",
    "backgroundColor": "#FFF9F0"
  }
}
```

### Design direction
- Playful but clean — soft gradient bloom/flower motif, brand primary `#6C63FF` (or adjust to final brand colour)
- No text in icon (Apple guideline)
- Splash: centred logo mark on warm white `#FFF9F0`, no tagline

---

## 2. EAS Build Configuration

### What's needed

1. **`eas.json`** at repo root — defines `development`, `preview`, and `production` build profiles.
2. **Apple Developer account** — Team ID, provisioning profile, push cert (push not needed for MVP).
3. **`app.json` bundle IDs** — `app.babybloom.ios` / `app.babybloom.android` (update if different).
4. **Environment variables** — Supabase prod URL + anon key injected at build time via EAS secrets (not committed to repo).

### `eas.json` spec

```json
{
  "cli": { "version": ">= 12.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true }
    },
    "preview": {
      "distribution": "internal",
      "ios": { "simulator": false },
      "env": {
        "EXPO_PUBLIC_SUPABASE_URL": "{{EAS_SECRET: SUPABASE_PROD_URL}}",
        "EXPO_PUBLIC_SUPABASE_ANON_KEY": "{{EAS_SECRET: SUPABASE_PROD_ANON_KEY}}"
      }
    },
    "production": {
      "distribution": "store",
      "env": {
        "EXPO_PUBLIC_SUPABASE_URL": "{{EAS_SECRET: SUPABASE_PROD_URL}}",
        "EXPO_PUBLIC_SUPABASE_ANON_KEY": "{{EAS_SECRET: SUPABASE_PROD_ANON_KEY}}"
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "YOUR_APPLE_ID",
        "ascAppId": "YOUR_ASC_APP_ID",
        "appleTeamId": "YOUR_TEAM_ID"
      }
    }
  }
}
```

### Steps
1. `npm install -g eas-cli`
2. `eas login`
3. `eas build:configure` — auto-generates `eas.json` and sets bundle IDs
4. `eas secret:create --scope project --name SUPABASE_PROD_URL --value <url>`
5. `eas secret:create --scope project --name SUPABASE_PROD_ANON_KEY --value <key>`
6. `eas build --platform ios --profile preview` — first internal build

---

## 3. Production Supabase Project

### What's needed

A **separate** Supabase project for production (distinct from dev). Dev data should never reach users.

### Setup steps

1. Create new project at supabase.com — name it `babybloom-prod`.
2. Run `supabase/schema.sql` against prod DB.
3. Run `supabase/rls.sql` against prod DB.
4. Seed full content library (see below).
5. Copy prod URL + anon key → set as EAS secrets (step above).
6. Enable Auth → Email provider → confirm email optional for MVP.

### Seed content targets

Current dev seeds in `supabase/seed/` are small (~20 items each). Prod needs fuller libraries:

| Table | Dev count | Prod target | Notes |
|-------|-----------|-------------|-------|
| `activities` | ~20 | 350 | Age-banded 0–36 mo, 5 focus areas |
| `meals` | ~20 | 390 | Stage-appropriate, allergen-tagged |
| `milestone_templates` | ~20 | 80 | WHO/CDC combined checklist |
| `journal_prompts` | ~20 | 60 | Variety across ages |
| `journal_templates` | ~5 | 15 | Cover main moments |

Seed approach: expand the existing JSON files in `supabase/seed/`, then run the seed SQL script. The seed script should `TRUNCATE … CASCADE` before inserting to be idempotent.

### Seed SQL pattern

```sql
-- supabase/seed.sql (already exists — extend it)
TRUNCATE TABLE activities RESTART IDENTITY CASCADE;
\COPY activities (title, description, age_min_months, age_max_months, focus_area, duration_minutes, materials, instructions, benefit, tip)
FROM 'supabase/seed/activities.json' WITH (FORMAT csv); -- or use psql \i with a loader script
```

---

## 4. Crash Reporting (Sentry)

### Why
Silent crashes on TestFlight testers' devices won't show in Expo's console. Sentry captures JS errors, native crashes, and slow renders automatically.

### What's needed

1. Install SDK: `npx expo install @sentry/react-native`
2. Create Sentry project → get DSN.
3. Wrap app root with `Sentry.init` in `app/_layout.tsx`.
4. Add `EXPO_PUBLIC_SENTRY_DSN` to `.env` and EAS secrets.
5. Upload source maps in `eas.json` post-build hook.

### Minimal integration

```typescript
// app/_layout.tsx — add before component
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  environment: __DEV__ ? 'development' : 'production',
  tracesSampleRate: 0.2,
});
```

### `eas.json` source map upload (add to production profile)
```json
"buildArtifactPaths": ["ios/build/Build/Products/Release-iphoneos/*.ipa"],
"env": { "SENTRY_AUTH_TOKEN": "{{EAS_SECRET: SENTRY_AUTH_TOKEN}}" }
```

---

## 5. App Store Connect Listing

### Required for internal TestFlight distribution

Even for internal testers (your own Apple ID), App Store Connect needs:
- App record created with bundle ID `app.babybloom.ios`
- Privacy policy URL (placeholder: `https://babybloom.app/privacy`)
- At least one screenshot per device class (can be simulator screenshots)
- Age rating completed (likely 4+)

### Required fields

| Field | Value |
|-------|-------|
| App name | BabyBloom |
| Subtitle | Your baby's first three years |
| Category | Lifestyle (primary), Health & Fitness (secondary) |
| Age rating | 4+ |
| Privacy policy URL | https://babybloom.app/privacy |
| Support URL | https://babybloom.app/support |
| Description | See below |

### App description draft

```
BabyBloom brings together everything you need for your baby's first three years — in one beautifully simple app.

• Daily Activities — Age-appropriate play ideas, updated every day. Tap to explore, save favourites, and check off what you've done.
• Meal Planning — A full week of stage-appropriate meals, with a tap-to-check grocery list automatically built from your plan.
• Milestones & Growth — Track height, weight, and developmental milestones with a visual timeline of every achievement.
• Journal & Letters — Capture memories as diary entries, voice notes, or heartfelt letters your child can read one day.

BabyBloom is free to use with a curated content library. Premium unlocks AI-powered custom activities, personalised meal plans, and unlimited refreshes — coming soon.
```

### Screenshots needed (iOS)
- 6.7" iPhone (iPhone 15 Pro Max): 1290×2796 px — **5 required**
- Suggested screens: Activities tab, Meal plan, Growth chart, Journal entry, Profile

---

## Implementation Prompt

Copy this prompt into a new Claude Code session to implement all of the above:

---

```
I'm preparing BabyBloom (React Native / Expo managed workflow) for its first TestFlight build.
The app is feature-complete (tagged `mvp-feature-complete`). I need your help with production readiness.

**Repo context:**
- `app.json` — Expo config, currently missing bundle IDs and final asset paths
- `supabase/schema.sql` + `supabase/rls.sql` — DB schema, needs to be applied to a new prod project
- `supabase/seed/` — JSON seed files for activities, meals, milestones, prompts, templates
- `supabase/seed.sql` — seed loader script
- Environment: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`

**Please do the following in order:**

1. **EAS Build setup**
   - Create `eas.json` with `development`, `preview`, and `production` profiles as described in `plans/testflight-prep.md`
   - Update `app.json`: add `bundleIdentifier: "app.babybloom.ios"`, `buildNumber: "1"`, `package: "app.babybloom.android"`, `versionCode: 1`, update splash `backgroundColor` to `"#FFF9F0"`
   - Add `.easignore` (ignore `.env`, `supabase/seed/`, `node_modules`)
   - Do NOT run `eas build` yet — just set up the config files

2. **Sentry crash reporting**
   - Install `@sentry/react-native` via `npx expo install`
   - Add `Sentry.init` to `app/_layout.tsx` gated on `process.env.EXPO_PUBLIC_SENTRY_DSN` (skip init if undefined, so dev works without it)
   - Add `EXPO_PUBLIC_SENTRY_DSN=` (blank) to `.env.example`
   - Do not add the actual DSN — I'll set it as an EAS secret manually

3. **Seed content expansion**
   - Read the existing JSON files in `supabase/seed/` to understand the schema
   - Expand each file to hit the targets in `plans/testflight-prep.md` (350 activities, 390 meals, 80 milestone templates, 60 prompts, 15 templates)
   - Keep the same JSON structure — just add more entries
   - Activities: cover all age bands (0-3, 3-6, 6-9, 9-12, 12-18, 18-24, 24-36 months) and all 5 focus areas (cognitive, physical, social, language, creative)
   - Meals: cover stages (puree 4-6mo, soft 6-9mo, finger foods 9-12mo, toddler 12-36mo), flag common allergens
   - Update `supabase/seed.sql` to be idempotent (TRUNCATE before insert)

4. **TypeScript + tests**
   - Run `npx tsc --noEmit` — fix any errors
   - Run `npx jest` — confirm all tests pass

5. **Commit**
   - Commit all changes with message: `chore: production build config, Sentry setup, expanded seed content`

The spec and design notes are in `plans/testflight-prep.md`. Read that file first before starting.
Do not run EAS builds, do not push to any remote, do not create App Store Connect records — just the code and config changes.
```
```
