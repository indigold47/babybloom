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
