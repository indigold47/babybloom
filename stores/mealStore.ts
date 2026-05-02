import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { useBabyStore } from '@/stores/babyStore';
import {
  MealPlan,
  MealPlanInsert,
  MealPlanMeals,
  MealPlanDay,
  MealPlanStyle,
  MealType,
  GroceryItem,
  GroceryList,
  GroceryListInsert,
  MealTemplate,
} from '@/types/database';
import {
  generateMealPlan,
  getCurrentWeekStart,
  getSwapAlternatives,
  getAllMealIdsFromPlan,
  MealPlanInput,
} from '@/services/mealPlanGeneration';
import { addDays, format, parseISO } from 'date-fns';
import { aggregateGroceryList, GrocerySection } from '@/services/groceryAggregation';
import { getCachedMeals } from '@/services/contentSync';
import { getAgeInMonths } from '@/lib/utils';

// ============================================================
// Store Interface
// ============================================================

interface MealState {
  // Active plan
  activePlan: MealPlan | null;
  groceryList: GroceryList | null;
  loading: boolean;
  generating: boolean;

  // History
  pastPlans: MealPlan[];
  historyLoading: boolean;

  // Swap
  swapAlternatives: MealTemplate[];
  swapLoading: boolean;

  // Meal template lookup (from MMKV cache)
  getMealTemplate: (id: string) => MealTemplate | undefined;

  // Actions
  fetchActivePlan: () => Promise<void>;
  generatePlan: (style: MealPlanStyle) => Promise<{ error: string | null }>;
  fetchGroceryList: (mealPlanId: string) => Promise<void>;
  toggleGroceryItem: (index: number) => Promise<void>;
  addGroceryItem: (name: string, section?: GrocerySection) => Promise<void>;

  // Swap
  loadSwapAlternatives: (
    currentMealId: string,
    mealType: MealType
  ) => void;
  swapMeal: (
    dayIndex: number,
    mealType: MealType,
    newMealId: string
  ) => Promise<{ error: string | null }>;

  // History
  fetchHistory: () => Promise<void>;
  reusePlan: (plan: MealPlan) => Promise<{ error: string | null }>;
}

// ============================================================
// Helpers
// ============================================================

function getBabyInput(): MealPlanInput | null {
  const baby = useBabyStore.getState().activeBaby;
  if (!baby) return null;

  return {
    babyAgeMonths: getAgeInMonths(baby.date_of_birth),
    allergies: baby.allergies,
    feedingApproach: baby.feeding_approach,
    style: 'weekly', // Will be overridden by caller
  };
}

// ============================================================
// Store
// ============================================================

export const useMealStore = create<MealState>((set, get) => ({
  activePlan: null,
  groceryList: null,
  loading: false,
  generating: false,
  pastPlans: [],
  historyLoading: false,
  swapAlternatives: [],
  swapLoading: false,

  getMealTemplate: (id: string) => {
    const meals = getCachedMeals();
    return meals.find((m) => m.id === id);
  },

  fetchActivePlan: async () => {
    const baby = useBabyStore.getState().activeBaby;
    if (!baby) return;

    set({ loading: true });

    const weekStart = getCurrentWeekStart();

    const { data, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('baby_id', baby.id)
      .eq('week_start', weekStart)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch active plan:', error.message);
      set({ loading: false });
      return;
    }

    const plan = data as MealPlan | null;
    set({ activePlan: plan, loading: false });

    if (plan) {
      await get().fetchGroceryList(plan.id);
    }
  },

  generatePlan: async (style) => {
    const baby = useBabyStore.getState().activeBaby;
    if (!baby) return { error: 'No active baby' };

    const input = getBabyInput()!;

    set({ generating: true });

    try {
      const meals = generateMealPlan({ ...input, style });
      const weekStart = getCurrentWeekStart();

      const insert: MealPlanInsert = {
        baby_id: baby.id,
        week_start: weekStart,
        style,
        meals,
      };

      const { data: planData, error: planError } = await supabase
        .from('meal_plans')
        .insert(insert)
        .select()
        .single();

      if (planError) {
        set({ generating: false });
        return { error: planError.message };
      }

      const plan = planData as MealPlan;

      // Generate and persist grocery list
      const groceryItems = aggregateGroceryList(plan.meals);
      const groceryInsert: GroceryListInsert = {
        meal_plan_id: plan.id,
        items: groceryItems,
      };

      const { data: groceryData, error: groceryError } = await supabase
        .from('grocery_lists')
        .insert(groceryInsert)
        .select()
        .single();

      if (groceryError) {
        console.error('Failed to save grocery list:', groceryError.message);
      }

      set({
        activePlan: plan,
        groceryList: groceryData ? (groceryData as GroceryList) : null,
        generating: false,
      });

      return { error: null };
    } catch (err) {
      set({ generating: false });
      return { error: 'Failed to generate meal plan' };
    }
  },

  fetchGroceryList: async (mealPlanId: string) => {
    const { data, error } = await supabase
      .from('grocery_lists')
      .select('*')
      .eq('meal_plan_id', mealPlanId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch grocery list:', error.message);
      return;
    }

    set({ groceryList: data as GroceryList | null });
  },

  toggleGroceryItem: async (index: number) => {
    const { groceryList } = get();
    if (!groceryList) return;

    const updatedItems = [...groceryList.items];
    updatedItems[index] = {
      ...updatedItems[index],
      checked: !updatedItems[index].checked,
    };

    // Optimistic update
    set({
      groceryList: { ...groceryList, items: updatedItems },
    });

    // Persist
    const { error } = await supabase
      .from('grocery_lists')
      .update({ items: updatedItems })
      .eq('id', groceryList.id);

    if (error) {
      console.error('Failed to update grocery list:', error.message);
      // Revert on error
      set({ groceryList });
    }
  },

  addGroceryItem: async (name: string, section: GrocerySection = 'Other') => {
    const { groceryList } = get();
    if (!groceryList) return;

    const newItem: GroceryItem = {
      name,
      amount: 1,
      unit: '',
      section,
      checked: false,
    };

    const updatedItems = [...groceryList.items, newItem];

    set({
      groceryList: { ...groceryList, items: updatedItems },
    });

    const { error } = await supabase
      .from('grocery_lists')
      .update({ items: updatedItems })
      .eq('id', groceryList.id);

    if (error) {
      console.error('Failed to add grocery item:', error.message);
      set({ groceryList });
    }
  },

  loadSwapAlternatives: (currentMealId: string, mealType: MealType) => {
    const input = getBabyInput();
    if (!input) return;

    const { activePlan } = get();
    const currentPlanMealIds = activePlan
      ? getAllMealIdsFromPlan(activePlan.meals)
      : [];

    set({ swapLoading: true });
    const alternatives = getSwapAlternatives(
      currentMealId,
      mealType,
      input,
      currentPlanMealIds
    );
    set({ swapAlternatives: alternatives, swapLoading: false });
  },

  swapMeal: async (dayIndex, mealType, newMealId) => {
    const { activePlan, groceryList } = get();
    if (!activePlan) return { error: 'No active plan' };

    // Update the meals JSON
    const updatedMeals: MealPlanMeals = {
      ...activePlan.meals,
      days: activePlan.meals.days.map((day, i) => {
        if (i !== dayIndex) return day;
        const slotKey = `${mealType}_id` as keyof MealPlanDay;
        return { ...day, [slotKey]: newMealId };
      }),
    };

    // Optimistic update
    const updatedPlan = { ...activePlan, meals: updatedMeals };
    set({ activePlan: updatedPlan });

    // Persist updated plan
    const { error: planError } = await supabase
      .from('meal_plans')
      .update({ meals: updatedMeals })
      .eq('id', activePlan.id);

    if (planError) {
      set({ activePlan }); // Revert
      return { error: planError.message };
    }

    // Recalculate grocery list
    const newGroceryItems = aggregateGroceryList(updatedMeals);

    // Preserve checked state for items that still exist
    if (groceryList) {
      const checkedMap = new Map<string, boolean>();
      for (const item of groceryList.items) {
        checkedMap.set(`${item.name.toLowerCase()}|${item.unit}`, item.checked);
      }
      for (const item of newGroceryItems) {
        const key = `${item.name.toLowerCase()}|${item.unit}`;
        if (checkedMap.has(key)) {
          item.checked = checkedMap.get(key)!;
        }
      }

      const { error: groceryError } = await supabase
        .from('grocery_lists')
        .update({ items: newGroceryItems })
        .eq('id', groceryList.id);

      if (groceryError) {
        console.error('Failed to update grocery list after swap:', groceryError.message);
        // Re-fetch to get the current state from Supabase
        await get().fetchGroceryList(activePlan.id);
      } else {
        set({
          groceryList: { ...groceryList, items: newGroceryItems },
        });
      }
    }

    return { error: null };
  },

  fetchHistory: async () => {
    const baby = useBabyStore.getState().activeBaby;
    if (!baby) return;

    set({ historyLoading: true });

    const weekStart = getCurrentWeekStart();

    const { data, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('baby_id', baby.id)
      .lt('week_start', weekStart)
      .order('week_start', { ascending: false });

    if (error) {
      console.error('Failed to fetch meal plan history:', error.message);
      set({ historyLoading: false });
      return;
    }

    set({ pastPlans: (data as MealPlan[]) ?? [], historyLoading: false });
  },

  reusePlan: async (plan: MealPlan) => {
    const baby = useBabyStore.getState().activeBaby;
    if (!baby) return { error: 'No active baby' };

    const weekStart = getCurrentWeekStart();

    // Rewrite dates on the days to match current week
    const reusedDays: MealPlanDay[] = plan.meals.days.map((day, i) => ({
      ...day,
      date: format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd'),
    }));

    const reusedMeals: MealPlanMeals = {
      days: reusedDays,
      prep_day: plan.meals.prep_day,
    };

    const insert: MealPlanInsert = {
      baby_id: baby.id,
      week_start: weekStart,
      style: plan.style,
      meals: reusedMeals,
    };

    const { data: newPlan, error: planError } = await supabase
      .from('meal_plans')
      .insert(insert)
      .select()
      .single();

    if (planError) return { error: planError.message };

    const typedPlan = newPlan as MealPlan;

    // Generate new grocery list
    const groceryItems = aggregateGroceryList(typedPlan.meals);
    const { data: groceryData } = await supabase
      .from('grocery_lists')
      .insert({ meal_plan_id: typedPlan.id, items: groceryItems })
      .select()
      .single();

    set({
      activePlan: typedPlan,
      groceryList: groceryData ? (groceryData as GroceryList) : null,
    });

    return { error: null };
  },
}));
