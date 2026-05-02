import { addDays, format, startOfWeek } from 'date-fns';
import { getCachedMeals } from '@/services/contentSync';
import { isAgeEligible } from '@/constants/ageRanges';
import {
  MealTemplate,
  MealType,
  MealPlanMeals,
  MealPlanDay,
  PrepDay,
  MealPlanStyle,
  Ingredient,
} from '@/types/database';

// ============================================================
// Types
// ============================================================

export interface MealPlanInput {
  babyAgeMonths: number;
  allergies: string[];
  feedingApproach: 'blw' | 'puree' | 'combo' | null;
  style: MealPlanStyle;
}

interface ScoredMeal {
  template: MealTemplate;
  score: number;
}

// ============================================================
// Constants
// ============================================================

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const DAYS_IN_PLAN = 7;

// ============================================================
// Helpers
// ============================================================

function containsAllergen(meal: MealTemplate, allergies: string[]): boolean {
  if (allergies.length === 0) return false;
  const lowerAllergies = allergies.map((a) => a.toLowerCase());
  return meal.allergens.some((allergen) =>
    lowerAllergies.includes(allergen.toLowerCase())
  );
}

function isFeedingApproachCompatible(
  meal: MealTemplate,
  approach: string | null
): boolean {
  if (!approach) return true;
  if (meal.feeding_approach.length === 0) return true;
  return meal.feeding_approach.includes(approach);
}

function getPrimaryProtein(meal: MealTemplate): string | null {
  const proteinIngredient = meal.ingredients.find(
    (ing: Ingredient) => ing.category.toLowerCase() === 'protein'
  );
  return proteinIngredient ? proteinIngredient.name.toLowerCase() : null;
}

function countIngredientCategory(
  meals: MealTemplate[],
  category: string
): number {
  let count = 0;
  for (const meal of meals) {
    for (const ing of meal.ingredients) {
      if (ing.category.toLowerCase() === category.toLowerCase()) {
        count++;
      }
    }
  }
  return count;
}

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function weightedRandomPick(scored: ScoredMeal[]): MealTemplate {
  const totalScore = scored.reduce((sum, s) => sum + s.score, 0);
  if (totalScore === 0) return scored[0].template;

  let random = Math.random() * totalScore;
  for (const item of scored) {
    random -= item.score;
    if (random <= 0) return item.template;
  }
  return scored[scored.length - 1].template;
}

// ============================================================
// Filtering
// ============================================================

function filterEligibleMeals(
  templates: MealTemplate[],
  input: MealPlanInput
): MealTemplate[] {
  return templates.filter((meal) => {
    if (!meal.is_active) return false;
    if (!isAgeEligible(input.babyAgeMonths, meal.age_range_min_months, meal.age_range_max_months)) return false;
    if (containsAllergen(meal, input.allergies)) return false;
    if (!isFeedingApproachCompatible(meal, input.feedingApproach)) return false;
    return true;
  });
}

function groupByMealType(
  meals: MealTemplate[]
): Record<MealType, MealTemplate[]> {
  const grouped: Record<MealType, MealTemplate[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };
  for (const meal of meals) {
    if (grouped[meal.meal_type]) {
      grouped[meal.meal_type].push(meal);
    }
  }
  return grouped;
}

// ============================================================
// Day Building
// ============================================================

function pickMeal(
  candidates: MealTemplate[],
  usedProteinsToday: Set<string>,
  usedMealIds: Set<string>,
  preferBatch: boolean
): MealTemplate | null {
  let available = candidates.filter((m) => !usedMealIds.has(m.id));

  available = available.filter((m) => {
    const protein = getPrimaryProtein(m);
    return !protein || !usedProteinsToday.has(protein);
  });

  if (available.length === 0) {
    // Soft constraint: if no protein-diverse meal is available, relax the constraint.
    // With a full library (390+ meals) this fallback is rarely hit.
    available = candidates.filter((m) => !usedMealIds.has(m.id));
  }

  if (available.length === 0) {
    available = candidates;
  }

  if (available.length === 0) return null;

  const scored: ScoredMeal[] = available.map((template) => {
    let score = 1.0;
    if (preferBatch) {
      if (template.freezer_friendly) score += 2.0;
      if (template.batch_friendly) score += 1.5;
    }
    return { template, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topCandidates = scored.slice(0, Math.min(5, scored.length));
  return weightedRandomPick(topCandidates);
}

function buildDay(
  grouped: Record<MealType, MealTemplate[]>,
  usedMealIds: Set<string>,
  preferBatch: boolean
): { picks: Record<MealType, MealTemplate | null>; valid: boolean } {
  const usedProteinsToday = new Set<string>();
  const picks: Record<MealType, MealTemplate | null> = {
    breakfast: null,
    lunch: null,
    dinner: null,
    snack: null,
  };

  for (const mealType of MEAL_TYPES) {
    const picked = pickMeal(
      grouped[mealType],
      usedProteinsToday,
      usedMealIds,
      preferBatch
    );
    if (picked) {
      picks[mealType] = picked;
      usedMealIds.add(picked.id);
      const protein = getPrimaryProtein(picked);
      if (protein) usedProteinsToday.add(protein);
    }
  }

  const dayMeals = Object.values(picks).filter(Boolean) as MealTemplate[];
  const valid = dayMeals.length >= 3;

  return { picks, valid };
}

// ============================================================
// Batch Mode Helpers
// ============================================================

function clusterByIngredientOverlap(
  days: { date: string; meals: Record<MealType, MealTemplate | null> }[]
): typeof days {
  if (days.length <= 2) return days;

  function overlapScore(
    a: Record<MealType, MealTemplate | null>,
    b: Record<MealType, MealTemplate | null>
  ): number {
    const ingredientsA = new Set<string>();
    const ingredientsB = new Set<string>();

    for (const meal of Object.values(a)) {
      if (meal) {
        for (const ing of meal.ingredients) {
          ingredientsA.add(ing.name.toLowerCase());
        }
      }
    }
    for (const meal of Object.values(b)) {
      if (meal) {
        for (const ing of meal.ingredients) {
          ingredientsB.add(ing.name.toLowerCase());
        }
      }
    }

    let overlap = 0;
    for (const ing of ingredientsA) {
      if (ingredientsB.has(ing)) overlap++;
    }
    return overlap;
  }

  const ordered: typeof days = [days[0]];
  const remaining = days.slice(1);

  while (remaining.length > 0) {
    const last = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestScore = -1;

    for (let i = 0; i < remaining.length; i++) {
      const score = overlapScore(last.meals, remaining[i].meals);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    ordered.push(remaining[bestIdx]);
    remaining.splice(bestIdx, 1);
  }

  const dates = days.map((d) => d.date);
  return ordered.map((day, i) => ({ ...day, date: dates[i] }));
}

function generatePrepDay(
  days: { date: string; meals: Record<MealType, MealTemplate | null> }[]
): PrepDay | null {
  const prepMeals: MealTemplate[] = [];
  const seenIds = new Set<string>();

  for (const day of days) {
    for (const meal of Object.values(day.meals)) {
      if (meal && (meal.freezer_friendly || meal.batch_friendly) && !seenIds.has(meal.id)) {
        prepMeals.push(meal);
        seenIds.add(meal.id);
      }
    }
  }

  if (prepMeals.length === 0) return null;

  const totalPrepMinutes = prepMeals.reduce(
    (sum, m) => sum + (m.prep_time_minutes ?? 0),
    0
  );

  const mealList = prepMeals.map((m) => m.title).join(', ');
  const instructions = [
    `Prep Day: Make these ${prepMeals.length} meals ahead of time.`,
    `Meals to prepare: ${mealList}.`,
    `Total estimated prep time: ${totalPrepMinutes} minutes.`,
    '',
    'Tips:',
    '- Start with meals that need the oven, then move to stovetop.',
    '- Let everything cool completely before portioning into containers.',
    '- Label containers with the meal name and date.',
    '- Freezer meals will keep for up to 3 months.',
  ].join('\n');

  return {
    meals_to_prep: prepMeals.map((m) => m.id),
    total_prep_minutes: totalPrepMinutes,
    instructions,
  };
}

// ============================================================
// Main Generation Function
// ============================================================

export function generateMealPlan(input: MealPlanInput): MealPlanMeals {
  const allMeals = getCachedMeals();
  const eligible = filterEligibleMeals(allMeals, input);
  const grouped = groupByMealType(eligible);

  for (const mealType of MEAL_TYPES) {
    grouped[mealType] = shuffleArray(grouped[mealType]);
  }

  const isBatch = input.style === 'batch';
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const usedMealIds = new Set<string>();

  const rawDays: {
    date: string;
    meals: Record<MealType, MealTemplate | null>;
  }[] = [];

  for (let i = 0; i < DAYS_IN_PLAN; i++) {
    const date = format(addDays(weekStart, i), 'yyyy-MM-dd');
    const { picks, valid } = buildDay(grouped, usedMealIds, isBatch);
    if (!valid) {
      console.warn(`[mealPlanGeneration] Could not fill all meal slots for day ${i + 1}. Library may be too small.`);
    }
    rawDays.push({ date, meals: picks });
  }

  const orderedDays = isBatch ? clusterByIngredientOverlap(rawDays) : rawDays;

  // Note: unfillable slots fall back to '' (empty string). Consumers should treat '' as "no meal".
  // With a full library this should not occur in practice.
  const days: MealPlanDay[] = orderedDays.map((day) => ({
    date: day.date,
    breakfast_id: day.meals.breakfast?.id ?? '',
    lunch_id: day.meals.lunch?.id ?? '',
    dinner_id: day.meals.dinner?.id ?? '',
    snack_id: day.meals.snack?.id ?? '',
  }));

  const prepDay = isBatch ? generatePrepDay(orderedDays) : null;

  return { days, prep_day: prepDay };
}

export function getCurrentWeekStart(): string {
  return format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
}

export function getSwapAlternatives(
  currentMealId: string,
  mealType: MealType,
  input: MealPlanInput,
  currentPlanMealIds: string[]
): MealTemplate[] {
  const allMeals = getCachedMeals();
  const eligible = filterEligibleMeals(allMeals, input);

  const alternatives = eligible.filter(
    (m) =>
      m.meal_type === mealType &&
      m.id !== currentMealId &&
      !currentPlanMealIds.includes(m.id)
  );

  const shuffled = shuffleArray(alternatives);
  return shuffled.slice(0, 3);
}

export function getAllMealIdsFromPlan(meals: MealPlanMeals): string[] {
  const ids: string[] = [];
  for (const day of meals.days) {
    if (day.breakfast_id) ids.push(day.breakfast_id);
    if (day.lunch_id) ids.push(day.lunch_id);
    if (day.dinner_id) ids.push(day.dinner_id);
    if (day.snack_id) ids.push(day.snack_id);
  }
  return [...new Set(ids)];
}
