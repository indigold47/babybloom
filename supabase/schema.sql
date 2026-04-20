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
