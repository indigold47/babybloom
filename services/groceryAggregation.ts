import { getCachedMeals } from '@/services/contentSync';
import {
  MealPlanMeals,
  MealTemplate,
  Ingredient,
  GroceryItem,
} from '@/types/database';

// ============================================================
// Constants
// ============================================================

const GROCERY_SECTIONS = [
  'Produce',
  'Dairy',
  'Protein',
  'Grains & Bread',
  'Pantry',
  'Frozen',
  'Other',
] as const;

export type GrocerySection = (typeof GROCERY_SECTIONS)[number];

const CATEGORY_TO_SECTION: Record<string, GrocerySection> = {
  produce: 'Produce',
  fruit: 'Produce',
  vegetable: 'Produce',
  dairy: 'Dairy',
  protein: 'Protein',
  meat: 'Protein',
  fish: 'Protein',
  grains: 'Grains & Bread',
  bread: 'Grains & Bread',
  pantry: 'Pantry',
  spice: 'Pantry',
  condiment: 'Pantry',
  frozen: 'Frozen',
  other: 'Other',
};

// ============================================================
// Normalization
// ============================================================

const PLURAL_RULES: [RegExp, string][] = [
  [/ies$/i, 'y'],
  [/ves$/i, 'f'],
  [/oes$/i, 'o'],
  [/ses$/i, 's'],
  [/s$/i, ''],
];

function normalizeName(name: string): string {
  let normalized = name.toLowerCase().trim();

  // Normalize hyphens to spaces so word-boundary matching works on hyphenated modifiers
  normalized = normalized.replace(/-/g, ' ');

  const modifiers = [
    'fresh', 'organic', 'chopped', 'diced', 'sliced', 'minced', 'grated',
    'shredded', 'cooked', 'raw', 'ripe', 'frozen', 'canned', 'dried',
    'whole', 'ground', 'boneless', 'skinless', 'unsalted', 'salted',
    'low sodium', 'large', 'medium', 'small',
  ];

  for (const mod of modifiers) {
    normalized = normalized.replace(new RegExp(`\\b${mod}\\b`, 'gi'), '');
  }

  normalized = normalized.replace(/\s+/g, ' ').trim();

  for (const [pattern, replacement] of PLURAL_RULES) {
    if (pattern.test(normalized)) {
      normalized = normalized.replace(pattern, replacement);
      break;
    }
  }

  return normalized;
}

function getSection(category: string): GrocerySection {
  return CATEGORY_TO_SECTION[category.toLowerCase()] ?? 'Other';
}

// ============================================================
// Aggregation
// ============================================================

interface AggregatedItem {
  normalizedName: string;
  displayName: string;
  amount: number;
  unit: string;
  section: GrocerySection;
}

export function aggregateGroceryList(planMeals: MealPlanMeals): GroceryItem[] {
  const allMealTemplates = getCachedMeals();
  const templateMap = new Map<string, MealTemplate>();
  for (const t of allMealTemplates) {
    templateMap.set(t.id, t);
  }

  const allIngredients: { ingredient: Ingredient; section: GrocerySection }[] = [];

  for (const day of planMeals.days) {
    // filter(Boolean) handles '' empty string IDs from the plan generator
    // (unfillable slots fall back to '' rather than null)
    const mealIds = [
      day.breakfast_id,
      day.lunch_id,
      day.dinner_id,
      day.snack_id,
    ].filter(Boolean);

    for (const mealId of mealIds) {
      const template = templateMap.get(mealId);
      if (!template) continue;

      for (const ingredient of template.ingredients) {
        allIngredients.push({
          ingredient,
          section: getSection(ingredient.category),
        });
      }
    }
  }

  const aggregated = new Map<string, AggregatedItem>();

  for (const { ingredient, section } of allIngredients) {
    const normalized = normalizeName(ingredient.name);
    const key = `${normalized}|${ingredient.unit.toLowerCase()}`;

    if (aggregated.has(key)) {
      const existing = aggregated.get(key)!;
      existing.amount += ingredient.amount;
      // Display name keeps the first-seen value on collision (e.g., "Chicken breast" wins over
      // "Chopped chicken breast"). This is intentional — the shopper sees a consistent name.
    } else {
      aggregated.set(key, {
        normalizedName: normalized,
        displayName: ingredient.name,
        amount: ingredient.amount,
        unit: ingredient.unit,
        section,
      });
    }
  }

  const sectionOrder = new Map(GROCERY_SECTIONS.map((s, i) => [s, i]));

  const items: GroceryItem[] = Array.from(aggregated.values())
    .map((item) => ({
      name: item.displayName,
      amount: Math.round(item.amount * 100) / 100,
      unit: item.unit,
      section: item.section,
      checked: false,
    }))
    .sort((a, b) => {
      const sectionDiff =
        (sectionOrder.get(a.section as GrocerySection) ?? 99) -
        (sectionOrder.get(b.section as GrocerySection) ?? 99);
      if (sectionDiff !== 0) return sectionDiff;
      return a.name.localeCompare(b.name);
    });

  return items;
}

export function getGrocerySections(items: GroceryItem[]): GrocerySection[] {
  const sections = new Set(items.map((i) => i.section));
  return GROCERY_SECTIONS.filter((s) => sections.has(s));
}

export function createManualGroceryItem(
  name: string,
  section: GrocerySection = 'Other'
): GroceryItem {
  return {
    name,
    amount: 1,
    unit: '',
    section,
    checked: false,
  };
}
