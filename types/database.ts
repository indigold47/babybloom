// ============================================================
// Database row types — match Supabase schema exactly
// ============================================================

export interface Baby {
  id: string;
  user_id: string;
  name: string;
  date_of_birth: string;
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
  category: string;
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
