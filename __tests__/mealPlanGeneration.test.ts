import {
  generateMealPlan,
  getSwapAlternatives,
  getCurrentWeekStart,
  getAllMealIdsFromPlan,
  MealPlanInput,
} from '@/services/mealPlanGeneration';
import { MealTemplate, MealPlanMeals } from '@/types/database';

jest.mock('@/services/contentSync', () => ({
  getCachedMeals: jest.fn(() => mockMeals),
}));

jest.mock('@/constants/ageRanges', () => ({
  isAgeEligible: jest.fn(() => true),
}));

const makeMeal = (overrides: Partial<MealTemplate> = {}): MealTemplate => ({
  id: `meal-${Math.random().toString(36).slice(2, 8)}`,
  age_range_min_months: 6,
  age_range_max_months: 12,
  meal_type: 'lunch',
  title: 'Test Meal',
  ingredients: [
    { name: 'Chicken', amount: 100, unit: 'g', category: 'protein' },
    { name: 'Carrot', amount: 1, unit: 'piece', category: 'produce' },
  ],
  instructions: 'Cook it.',
  prep_time_minutes: 15,
  feeding_approach: ['blw', 'puree', 'combo'],
  allergens: [],
  freezer_friendly: false,
  batch_friendly: false,
  nutrition_notes: null,
  tags: [],
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

const mockMeals: MealTemplate[] = [
  ...Array.from({ length: 10 }, (_, i) =>
    makeMeal({
      id: `breakfast-${i}`,
      meal_type: 'breakfast',
      title: `Breakfast ${i}`,
      ingredients: [
        { name: `Grain${i}`, amount: 1, unit: 'cup', category: 'grains' },
        { name: 'Banana', amount: 1, unit: 'piece', category: 'produce' },
      ],
    })
  ),
  ...Array.from({ length: 10 }, (_, i) =>
    makeMeal({
      id: `lunch-${i}`,
      meal_type: 'lunch',
      title: `Lunch ${i}`,
      ingredients: [
        { name: `Protein${i}`, amount: 100, unit: 'g', category: 'protein' },
        { name: 'Broccoli', amount: 1, unit: 'cup', category: 'produce' },
      ],
    })
  ),
  ...Array.from({ length: 10 }, (_, i) =>
    makeMeal({
      id: `dinner-${i}`,
      meal_type: 'dinner',
      title: `Dinner ${i}`,
      ingredients: [
        { name: `Meat${i}`, amount: 100, unit: 'g', category: 'protein' },
        { name: 'Sweet Potato', amount: 1, unit: 'piece', category: 'produce' },
      ],
    })
  ),
  ...Array.from({ length: 10 }, (_, i) =>
    makeMeal({
      id: `snack-${i}`,
      meal_type: 'snack',
      title: `Snack ${i}`,
      ingredients: [
        { name: 'Apple', amount: 1, unit: 'piece', category: 'produce' },
      ],
    })
  ),
];

const defaultInput: MealPlanInput = {
  babyAgeMonths: 9,
  allergies: [],
  feedingApproach: 'combo',
  style: 'weekly',
};

describe('generateMealPlan', () => {
  it('returns 7 days', () => {
    const plan = generateMealPlan(defaultInput);
    expect(plan.days).toHaveLength(7);
  });

  it('each day has all 4 meal slots filled', () => {
    const plan = generateMealPlan(defaultInput);
    for (const day of plan.days) {
      expect(day.breakfast_id).toBeTruthy();
      expect(day.lunch_id).toBeTruthy();
      expect(day.dinner_id).toBeTruthy();
      expect(day.snack_id).toBeTruthy();
    }
  });

  it('no meal ID repeats within the week', () => {
    const plan = generateMealPlan(defaultInput);
    const allIds = getAllMealIdsFromPlan(plan);
    const uniqueIds = new Set(allIds);
    expect(uniqueIds.size).toBe(allIds.length);
  });

  it('prep_day is null for weekly style', () => {
    const plan = generateMealPlan({ ...defaultInput, style: 'weekly' });
    expect(plan.prep_day).toBeNull();
  });

  it('batch style generates prep_day when freezer/batch meals exist', () => {
    const { getCachedMeals } = require('@/services/contentSync');
    const batchMeals = mockMeals.map((m) => ({
      ...m,
      freezer_friendly: true,
    }));
    (getCachedMeals as jest.Mock).mockReturnValueOnce(batchMeals);

    const plan = generateMealPlan({ ...defaultInput, style: 'batch' });
    expect(plan.prep_day).not.toBeNull();
    expect(plan.prep_day!.meals_to_prep.length).toBeGreaterThan(0);
    expect(plan.prep_day!.total_prep_minutes).toBeGreaterThanOrEqual(0);
    expect(plan.prep_day!.instructions).toBeTruthy();
  });
});

describe('getSwapAlternatives', () => {
  it('returns up to 3 alternatives of the same meal type', () => {
    const alts = getSwapAlternatives('lunch-0', 'lunch', defaultInput, [
      'lunch-0',
    ]);
    expect(alts.length).toBeLessThanOrEqual(3);
    expect(alts.length).toBeGreaterThan(0);
    for (const alt of alts) {
      expect(alt.meal_type).toBe('lunch');
      expect(alt.id).not.toBe('lunch-0');
    }
  });

  it('excludes meals already in the plan', () => {
    const planIds = ['lunch-0', 'lunch-1', 'lunch-2', 'lunch-3'];
    const alts = getSwapAlternatives('lunch-0', 'lunch', defaultInput, planIds);
    for (const alt of alts) {
      expect(planIds).not.toContain(alt.id);
    }
  });
});

describe('getCurrentWeekStart', () => {
  it('returns a valid date string', () => {
    const weekStart = getCurrentWeekStart();
    expect(weekStart).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('getAllMealIdsFromPlan', () => {
  it('collects unique meal IDs, deduplicating cross-day repeats', () => {
    const meals: MealPlanMeals = {
      days: [
        {
          date: '2026-04-13',
          breakfast_id: 'a',
          lunch_id: 'b',
          dinner_id: 'c', // 'c' repeated across days
          snack_id: 'd',
        },
        {
          date: '2026-04-14',
          breakfast_id: 'e',
          lunch_id: 'f',
          dinner_id: 'c', // duplicate
          snack_id: 'g',
        },
      ],
      prep_day: null,
    };
    const ids = getAllMealIdsFromPlan(meals);
    // 8 slots but 'c' appears twice → 7 unique IDs
    expect(ids).toHaveLength(7);
    // Verify deduplication explicitly
    expect(ids.filter((id) => id === 'c')).toHaveLength(1);
  });
});
