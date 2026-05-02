// MMKV requires native modules — fall back to in-memory storage for Expo Go.
// In production builds (expo prebuild), MMKV will be used automatically.

interface StorageAdapter {
  getString(key: string): string | undefined;
  getNumber(key: string): number | undefined;
  getBoolean(key: string): boolean | undefined;
  set(key: string, value: string | number | boolean): void;
  delete(key: string): void;
}

function createStorage(): StorageAdapter {
  try {
    const { MMKV } = require('react-native-mmkv');
    return new MMKV({ id: 'babybloom-storage' });
  } catch {
    // Fallback: in-memory storage for Expo Go
    const map = new Map<string, string | number | boolean>();
    return {
      getString: (key) => {
        const v = map.get(key);
        return typeof v === 'string' ? v : undefined;
      },
      getNumber: (key) => {
        const v = map.get(key);
        return typeof v === 'number' ? v : undefined;
      },
      getBoolean: (key) => {
        const v = map.get(key);
        return typeof v === 'boolean' ? v : undefined;
      },
      set: (key, value) => map.set(key, value),
      delete: (key) => map.delete(key),
    };
  }
}

export const storage = createStorage();

// Typed helpers for content library cache
export const ContentCache = {
  getActivities: (): string | undefined => storage.getString('activities_cache'),
  setActivities: (data: string) => storage.set('activities_cache', data),

  getMeals: (): string | undefined => storage.getString('meals_cache'),
  setMeals: (data: string) => storage.set('meals_cache', data),

  getMilestoneTemplates: (): string | undefined => storage.getString('milestones_cache'),
  setMilestoneTemplates: (data: string) => storage.set('milestones_cache', data),

  getJournalPrompts: (): string | undefined => storage.getString('prompts_cache'),
  setJournalPrompts: (data: string) => storage.set('prompts_cache', data),

  getJournalTemplates: (): string | undefined => storage.getString('templates_cache'),
  setJournalTemplates: (data: string) => storage.set('templates_cache', data),

  getContentVersion: (table: string): number => {
    return storage.getNumber(`content_version_${table}`) ?? 0;
  },
  setContentVersion: (table: string, version: number) => {
    storage.set(`content_version_${table}`, version);
  },

  isSupplyListDismissed: (bracketId: string): boolean => {
    return storage.getBoolean(`supply_list_dismissed_${bracketId}`) ?? false;
  },
  dismissSupplyList: (bracketId: string) => {
    storage.set(`supply_list_dismissed_${bracketId}`, true);
  },

  getRefreshCount: (): { count: number; date: string } => {
    const raw = storage.getString('refresh_count');
    if (!raw) return { count: 0, date: '' };
    return JSON.parse(raw);
  },
  setRefreshCount: (count: number, date: string) => {
    storage.set('refresh_count', JSON.stringify({ count, date }));
  },

  getDismissedPrompts: (): string[] => {
    const raw = storage.getString('dismissed_prompts');
    if (!raw) return [];
    return JSON.parse(raw);
  },
  setDismissedPrompts: (ids: string[]) => {
    storage.set('dismissed_prompts', JSON.stringify(ids));
  },
};
