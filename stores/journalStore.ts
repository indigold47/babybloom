import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { JournalEntry, JournalEntryInsert, JournalEntryType } from '@/types/database';

export type EntryFilter = 'all' | 'journal' | 'letter';

interface JournalState {
  entries: JournalEntry[];
  loading: boolean;
  filter: EntryFilter;
  searchQuery: string;

  // Actions
  loadEntries: (babyId: string) => Promise<void>;
  addEntry: (input: JournalEntryInsert) => Promise<JournalEntry | null>;
  updateEntry: (id: string, patch: Partial<JournalEntryInsert>) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  setFilter: (filter: EntryFilter) => void;
  setSearchQuery: (query: string) => void;
  getFilteredEntries: () => JournalEntry[];
  getEntryById: (id: string) => JournalEntry | undefined;
  getRecentMoods: (days: number) => Array<{ date: string; mood: string | null }>;
}

function normalizeQuery(q: string): string {
  return q.trim().toLowerCase();
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  loading: false,
  filter: 'all',
  searchQuery: '',

  loadEntries: async (babyId) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('baby_id', babyId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load journal entries:', error);
      set({ loading: false });
      return;
    }
    set({ entries: (data ?? []) as JournalEntry[], loading: false });
  },

  addEntry: async (input) => {
    const { data, error } = await supabase
      .from('journal_entries')
      .insert(input)
      .select()
      .single();

    if (error || !data) {
      console.error('Failed to create journal entry:', error);
      return null;
    }
    const entry = data as JournalEntry;
    set({ entries: [entry, ...get().entries] });
    return entry;
  },

  updateEntry: async (id, patch) => {
    const { data, error } = await supabase
      .from('journal_entries')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      console.error('Failed to update journal entry:', error);
      return;
    }
    const updated = data as JournalEntry;
    set({
      entries: get()
        .entries.map((e) => (e.id === id ? updated : e))
        // Re-sort in case date changed
        .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)),
    });
  },

  deleteEntry: async (id) => {
    const { error } = await supabase.from('journal_entries').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete journal entry:', error);
      return;
    }
    set({ entries: get().entries.filter((e) => e.id !== id) });
  },

  setFilter: (filter) => set({ filter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  getFilteredEntries: () => {
    const { entries, filter, searchQuery } = get();
    const query = normalizeQuery(searchQuery);
    return entries.filter((e) => {
      if (filter !== 'all' && e.entry_type !== (filter as JournalEntryType)) {
        return false;
      }
      if (query.length === 0) return true;
      const title = (e.title ?? '').toLowerCase();
      const content = e.content.toLowerCase();
      return title.includes(query) || content.includes(query);
    });
  },

  getEntryById: (id) => get().entries.find((e) => e.id === id),

  getRecentMoods: (days) => {
    const today = new Date();
    const result: Array<{ date: string; mood: string | null }> = [];
    // Build a map from date → most recent mood that day
    const byDate = new Map<string, string | null>();
    for (const e of get().entries) {
      if (!byDate.has(e.date)) {
        byDate.set(e.date, e.mood);
      }
    }
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({ date: key, mood: byDate.get(key) ?? null });
    }
    return result;
  },
}));
