import {
  aggregateGroceryList,
  getGrocerySections,
  createManualGroceryItem,
} from '@/services/groceryAggregation';
import { MealPlanMeals, MealTemplate } from '@/types/database';

const mockMeals: MealTemplate[] = [
  {
    id: 'meal-1',
    age_range_min_months: 6,
    age_range_max_months: 12,
    meal_type: 'lunch',
    title: 'Chicken & Broccoli',
    ingredients: [
      { name: 'Chicken breast', amount: 100, unit: 'g', category: 'protein' },
      { name: 'Fresh Broccoli', amount: 1, unit: 'cup', category: 'produce' },
      { name: 'Olive oil', amount: 1, unit: 'tbsp', category: 'pantry' },
    ],
    instructions: 'Cook.',
    prep_time_minutes: 20,
    feeding_approach: ['combo'],
    allergens: [],
    freezer_friendly: false,
    batch_friendly: false,
    nutrition_notes: null,
    tags: [],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'meal-2',
    age_range_min_months: 6,
    age_range_max_months: 12,
    meal_type: 'dinner',
    title: 'Chicken & Sweet Potato',
    ingredients: [
      { name: 'Chopped chicken breast', amount: 150, unit: 'g', category: 'protein' },
      { name: 'Sweet potato', amount: 1, unit: 'piece', category: 'produce' },
      { name: 'Olive oil', amount: 1, unit: 'tbsp', category: 'pantry' },
    ],
    instructions: 'Bake.',
    prep_time_minutes: 30,
    feeding_approach: ['blw'],
    allergens: [],
    freezer_friendly: true,
    batch_friendly: false,
    nutrition_notes: null,
    tags: [],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'meal-3',
    age_range_min_months: 6,
    age_range_max_months: 12,
    meal_type: 'breakfast',
    title: 'Oatmeal',
    ingredients: [
      { name: 'Oats', amount: 0.5, unit: 'cup', category: 'grains' },
      { name: 'Banana', amount: 1, unit: 'piece', category: 'produce' },
    ],
    instructions: 'Cook oats, mash banana.',
    prep_time_minutes: 5,
    feeding_approach: ['puree', 'combo'],
    allergens: [],
    freezer_friendly: false,
    batch_friendly: true,
    nutrition_notes: null,
    tags: [],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'meal-4',
    age_range_min_months: 6,
    age_range_max_months: 12,
    meal_type: 'snack',
    title: 'Apple Slices',
    ingredients: [
      { name: 'Apple', amount: 1, unit: 'piece', category: 'produce' },
    ],
    instructions: 'Slice.',
    prep_time_minutes: 2,
    feeding_approach: ['blw'],
    allergens: [],
    freezer_friendly: false,
    batch_friendly: false,
    nutrition_notes: null,
    tags: [],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

jest.mock('@/services/contentSync', () => ({
  getCachedMeals: jest.fn(() => mockMeals),
}));

const testPlan: MealPlanMeals = {
  days: [
    {
      date: '2026-04-13',
      breakfast_id: 'meal-3',
      lunch_id: 'meal-1',
      dinner_id: 'meal-2',
      snack_id: 'meal-4',
    },
    {
      date: '2026-04-14',
      breakfast_id: 'meal-3',
      lunch_id: 'meal-1',
      dinner_id: 'meal-2',
      snack_id: 'meal-4',
    },
  ],
  prep_day: null,
};

describe('aggregateGroceryList', () => {
  it('aggregates and deduplicates ingredients', () => {
    const items = aggregateGroceryList(testPlan);
    const chicken = items.find(
      (i) => i.name.toLowerCase().includes('chicken')
    );
    expect(chicken).toBeDefined();
    // 2 days * (100g + 150g) = 500g total
    expect(chicken!.amount).toBe(500);
  });

  it('deduplicates olive oil across meals', () => {
    const items = aggregateGroceryList(testPlan);
    const oil = items.find((i) => i.name.toLowerCase().includes('olive'));
    expect(oil).toBeDefined();
    // 2 days * 2 meals with olive oil * 1 tbsp = 4 tbsp
    expect(oil!.amount).toBe(4);
  });

  it('groups items by section', () => {
    const items = aggregateGroceryList(testPlan);
    const sections = getGrocerySections(items);
    expect(sections).toContain('Produce');
    expect(sections).toContain('Protein');
    expect(sections).toContain('Pantry');
  });

  it('all items start unchecked', () => {
    const items = aggregateGroceryList(testPlan);
    for (const item of items) {
      expect(item.checked).toBe(false);
    }
  });
});

describe('createManualGroceryItem', () => {
  it('creates an item with defaults', () => {
    const item = createManualGroceryItem('Baby wipes');
    expect(item.name).toBe('Baby wipes');
    expect(item.section).toBe('Other');
    expect(item.checked).toBe(false);
    expect(item.amount).toBe(1);
  });

  it('accepts a custom section', () => {
    const item = createManualGroceryItem('Milk', 'Dairy');
    expect(item.section).toBe('Dairy');
  });
});
