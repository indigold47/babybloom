import { create } from 'zustand';
import { format } from 'date-fns';
import { supabase } from '@/lib/supabase';
import { ContentCache } from '@/lib/mmkv';
import { getCachedActivities } from '@/services/contentSync';
import { getTodaysPicks, generateDailyPicks } from '@/services/activitySelection';
import {
  ActivityLog,
  ActivityTemplate,
  FocusArea,
} from '@/types/database';

const MAX_FREE_REFRESHES = 3;

interface ActivityState {
  // Today's picks
  todaysPicks: ActivityLog[];
  todaysPicksLoading: boolean;

  // Templates lookup (for resolving template details from log entries)
  templateMap: Map<string, ActivityTemplate>;

  // Favorites
  savedActivities: ActivityLog[];
  savedLoading: boolean;

  // Explore
  exploreFocusArea: FocusArea | null;
  exploreTags: string[];
  exploreResults: ActivityTemplate[];

  // Refresh
  refreshCount: number;
  refreshDate: string;

  // Actions
  loadTodaysPicks: (babyId: string, ageInMonths: number, focusPreferences: string[]) => Promise<void>;
  refreshPicks: (babyId: string, ageInMonths: number, focusPreferences: string[]) => Promise<boolean>;
  toggleCompletion: (logId: string) => Promise<void>;
  toggleSaved: (logId: string) => Promise<void>;
  loadSavedActivities: (babyId: string) => Promise<void>;
  addToToday: (babyId: string, templateId: string) => Promise<void>;
  setExploreFocusArea: (area: FocusArea | null) => void;
  setExploreTags: (tags: string[]) => void;
  applyExploreFilters: (ageInMonths: number) => void;
  getRefreshesRemaining: () => number;
  buildTemplateMap: () => void;
}

function getRefreshState(): { count: number; date: string } {
  const { count, date } = ContentCache.getRefreshCount();
  const today = format(new Date(), 'yyyy-MM-dd');
  // Reset at midnight
  if (date !== today) {
    ContentCache.setRefreshCount(0, today);
    return { count: 0, date: today };
  }
  return { count, date };
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  todaysPicks: [],
  todaysPicksLoading: false,
  templateMap: new Map(),
  savedActivities: [],
  savedLoading: false,
  exploreFocusArea: null,
  exploreTags: [],
  exploreResults: [],
  refreshCount: getRefreshState().count,
  refreshDate: getRefreshState().date,

  buildTemplateMap: () => {
    const activities = getCachedActivities();
    const map = new Map<string, ActivityTemplate>();
    for (const a of activities) {
      map.set(a.id, a);
    }
    set({ templateMap: map });
  },

  loadTodaysPicks: async (babyId, ageInMonths, focusPreferences) => {
    set({ todaysPicksLoading: true });
    try {
      const { picks } = await getTodaysPicks(babyId, ageInMonths, focusPreferences);
      set({ todaysPicks: picks, todaysPicksLoading: false });
    } catch (error) {
      console.error('Failed to load today\'s picks:', error);
      set({ todaysPicksLoading: false });
    }
  },

  refreshPicks: async (babyId, ageInMonths, focusPreferences) => {
    const { refreshCount, refreshDate } = get();
    const today = format(new Date(), 'yyyy-MM-dd');

    // Reset count if new day
    let currentCount = refreshCount;
    if (refreshDate !== today) {
      currentCount = 0;
    }

    if (currentCount >= MAX_FREE_REFRESHES) {
      return false; // Hit limit
    }

    set({ todaysPicksLoading: true });

    // Delete today's existing non-completed, non-saved picks
    const existingPicks = get().todaysPicks;
    const toDelete = existingPicks.filter((p) => !p.completed && !p.saved);
    const excludeIds = existingPicks
      .map((p) => p.activity_template_id)
      .filter((id): id is string => id !== null);

    if (toDelete.length > 0) {
      await supabase
        .from('activity_log')
        .delete()
        .in(
          'id',
          toDelete.map((p) => p.id)
        );
    }

    // Keep completed/saved picks from today
    const keptPicks = existingPicks.filter((p) => p.completed || p.saved);
    const neededCount = 3 - keptPicks.length;

    if (neededCount > 0) {
      const newPicks = await generateDailyPicks(
        babyId,
        ageInMonths,
        focusPreferences,
        excludeIds
      );
      set({
        todaysPicks: [...keptPicks, ...newPicks.slice(0, neededCount)],
        todaysPicksLoading: false,
        refreshCount: currentCount + 1,
        refreshDate: today,
      });
    } else {
      set({ todaysPicksLoading: false });
    }

    ContentCache.setRefreshCount(currentCount + 1, today);
    return true;
  },

  toggleCompletion: async (logId) => {
    const picks = get().todaysPicks;
    const pick = picks.find((p) => p.id === logId);
    if (!pick) return;

    const newCompleted = !pick.completed;
    const completedAt = newCompleted ? new Date().toISOString() : null;

    const { error } = await supabase
      .from('activity_log')
      .update({ completed: newCompleted, completed_at: completedAt })
      .eq('id', logId);

    if (!error) {
      set({
        todaysPicks: picks.map((p) =>
          p.id === logId
            ? { ...p, completed: newCompleted, completed_at: completedAt }
            : p
        ),
      });
    }
  },

  toggleSaved: async (logId) => {
    const picks = get().todaysPicks;
    const saved = get().savedActivities;

    // Check in both today's picks and saved list
    const allEntries = [...picks, ...saved];
    const entry = allEntries.find((p) => p.id === logId);
    if (!entry) return;

    const newSaved = !entry.saved;

    const { error } = await supabase
      .from('activity_log')
      .update({ saved: newSaved })
      .eq('id', logId);

    if (!error) {
      // Update today's picks if the entry is there
      set({
        todaysPicks: picks.map((p) =>
          p.id === logId ? { ...p, saved: newSaved } : p
        ),
        savedActivities: newSaved
          ? [...saved.filter((s) => s.id !== logId), { ...entry, saved: true }]
          : saved.filter((s) => s.id !== logId),
      });
    }
  },

  loadSavedActivities: async (babyId) => {
    set({ savedLoading: true });
    const { data, error } = await supabase
      .from('activity_log')
      .select('*')
      .eq('baby_id', babyId)
      .eq('saved', true)
      .order('created_at', { ascending: false });

    if (!error && data) {
      set({ savedActivities: data as ActivityLog[], savedLoading: false });
    } else {
      set({ savedLoading: false });
    }
  },

  addToToday: async (babyId, templateId) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const currentPicks = get().todaysPicks;

    const { data, error } = await supabase
      .from('activity_log')
      .insert({
        baby_id: babyId,
        activity_template_id: templateId,
        date: today,
        pick_date: today,
        pick_position: currentPicks.length + 1,
        source: 'library',
        custom_data: null,
        completed: false,
        completed_at: null,
        saved: false,
      })
      .select()
      .single();

    if (!error && data) {
      set({ todaysPicks: [...currentPicks, data as ActivityLog] });
    }
  },

  setExploreFocusArea: (area) => {
    set({ exploreFocusArea: area });
  },

  setExploreTags: (tags) => {
    set({ exploreTags: tags });
  },

  applyExploreFilters: (ageInMonths) => {
    const { exploreFocusArea, exploreTags } = get();
    const allActivities = getCachedActivities();
    const { isAgeEligible } = require('@/constants/ageRanges');

    let filtered = allActivities.filter(
      (a) => a.is_active && isAgeEligible(ageInMonths, a.age_range_min_months, a.age_range_max_months)
    );

    if (exploreFocusArea) {
      filtered = filtered.filter((a) => a.focus_area === exploreFocusArea);
    }

    if (exploreTags.length > 0) {
      filtered = filtered.filter((a) =>
        exploreTags.some((tag) => a.tags.includes(tag))
      );
    }

    set({ exploreResults: filtered });
  },

  getRefreshesRemaining: () => {
    const { refreshCount, refreshDate } = get();
    const today = format(new Date(), 'yyyy-MM-dd');
    if (refreshDate !== today) return MAX_FREE_REFRESHES;
    return Math.max(0, MAX_FREE_REFRESHES - refreshCount);
  },
}));
