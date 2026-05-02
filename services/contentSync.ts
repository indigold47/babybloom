import { supabase } from '@/lib/supabase';
import { ContentCache } from '@/lib/mmkv';
import {
  ActivityTemplate,
  MealTemplate,
  MilestoneTemplate,
  JournalPrompt,
  JournalTemplate,
  ContentSync,
} from '@/types/database';

type ContentTable =
  | 'activity_templates'
  | 'meal_templates'
  | 'milestone_templates'
  | 'journal_prompts'
  | 'journal_templates';

const TABLE_CACHE_MAP: Record<ContentTable, {
  get: () => string | undefined;
  set: (data: string) => void;
}> = {
  activity_templates: {
    get: ContentCache.getActivities,
    set: ContentCache.setActivities,
  },
  meal_templates: {
    get: ContentCache.getMeals,
    set: ContentCache.setMeals,
  },
  milestone_templates: {
    get: ContentCache.getMilestoneTemplates,
    set: ContentCache.setMilestoneTemplates,
  },
  journal_prompts: {
    get: ContentCache.getJournalPrompts,
    set: ContentCache.setJournalPrompts,
  },
  journal_templates: {
    get: ContentCache.getJournalTemplates,
    set: ContentCache.setJournalTemplates,
  },
};

const TABLES_WITHOUT_IS_ACTIVE = new Set<ContentTable>(['milestone_templates']);

async function fetchAndCache(table: ContentTable): Promise<void> {
  let query = supabase.from(table).select('*');
  if (!TABLES_WITHOUT_IS_ACTIVE.has(table)) {
    query = query.eq('is_active', true);
  }
  const { data, error } = await query;

  if (error || !data) {
    console.error(`Failed to sync ${table}:`, error?.message);
    return;
  }

  TABLE_CACHE_MAP[table].set(JSON.stringify(data));
}

export async function syncContentLibrary(): Promise<void> {
  const { data: syncRows, error } = await supabase
    .from('content_sync')
    .select('*');

  if (error || !syncRows) {
    console.error('Failed to fetch content_sync:', error?.message);
    return;
  }

  const serverVersions = syncRows as ContentSync[];

  const syncPromises: Promise<void>[] = [];

  for (const row of serverVersions) {
    const table = row.table_name as ContentTable;
    const localVersion = ContentCache.getContentVersion(table);

    if (row.version > localVersion || !TABLE_CACHE_MAP[table].get()) {
      syncPromises.push(
        fetchAndCache(table).then(() => {
          ContentCache.setContentVersion(table, row.version);
        })
      );
    }
  }

  await Promise.all(syncPromises);
}

export function getCachedActivities(): ActivityTemplate[] {
  const raw = ContentCache.getActivities();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedMeals(): MealTemplate[] {
  const raw = ContentCache.getMeals();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedMilestoneTemplates(): MilestoneTemplate[] {
  const raw = ContentCache.getMilestoneTemplates();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedJournalPrompts(): JournalPrompt[] {
  const raw = ContentCache.getJournalPrompts();
  return raw ? JSON.parse(raw) : [];
}

export function getCachedJournalTemplates(): JournalTemplate[] {
  const raw = ContentCache.getJournalTemplates();
  return raw ? JSON.parse(raw) : [];
}
