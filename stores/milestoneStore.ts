import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import {
  GrowthRecord,
  GrowthRecordInsert,
  Milestone,
  MilestoneInsert,
} from '@/types/database';

interface MilestoneState {
  // Growth records (canonical metric values from DB, sorted by date ASC for charts)
  growthRecords: GrowthRecord[];
  growthLoading: boolean;

  fetchGrowthRecords: (babyId: string) => Promise<void>;
  addGrowthRecord: (
    record: GrowthRecordInsert
  ) => Promise<{ data: GrowthRecord | null; error: string | null }>;
  updateGrowthRecord: (
    id: string,
    updates: Partial<GrowthRecordInsert>
  ) => Promise<{ error: string | null }>;
  deleteGrowthRecord: (id: string) => Promise<{ error: string | null }>;

  // Milestones
  milestones: Milestone[];
  milestonesLoading: boolean;

  fetchMilestones: (babyId: string) => Promise<void>;
  addMilestone: (
    milestone: MilestoneInsert
  ) => Promise<{ data: Milestone | null; error: string | null }>;
  updateMilestone: (
    id: string,
    updates: Partial<MilestoneInsert>
  ) => Promise<{ error: string | null }>;
  deleteMilestone: (id: string) => Promise<{ error: string | null }>;

  // Template helpers — a template is "achieved" iff a milestone exists for it.
  markTemplateAchieved: (
    babyId: string,
    templateId: string,
    category: Milestone['category'],
    title: string,
    date: string,
    notes: string | null
  ) => Promise<{ error: string | null }>;
  unmarkTemplateAchieved: (
    babyId: string,
    templateId: string
  ) => Promise<{ error: string | null }>;
  isTemplateAchieved: (templateId: string) => Milestone | undefined;
}

export const useMilestoneStore = create<MilestoneState>((set, get) => ({
  growthRecords: [],
  growthLoading: false,

  fetchGrowthRecords: async (babyId) => {
    set({ growthLoading: true });
    const { data, error } = await supabase
      .from('growth_records')
      .select('*')
      .eq('baby_id', babyId)
      .order('date', { ascending: true });

    if (error || !data) {
      console.error('Failed to fetch growth records:', error?.message);
      set({ growthLoading: false });
      return;
    }
    set({ growthRecords: data as GrowthRecord[], growthLoading: false });
  },

  addGrowthRecord: async (record) => {
    const { data, error } = await supabase
      .from('growth_records')
      .insert(record)
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    const newRecord = data as GrowthRecord;
    const records = [...get().growthRecords, newRecord].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    set({ growthRecords: records });
    return { data: newRecord, error: null };
  },

  updateGrowthRecord: async (id, updates) => {
    const { error } = await supabase
      .from('growth_records')
      .update(updates)
      .eq('id', id);

    if (error) return { error: error.message };

    const records = get().growthRecords.map((r) =>
      r.id === id ? { ...r, ...updates } : r
    );
    records.sort((a, b) => a.date.localeCompare(b.date));
    set({ growthRecords: records });
    return { error: null };
  },

  deleteGrowthRecord: async (id) => {
    const { error } = await supabase.from('growth_records').delete().eq('id', id);
    if (error) return { error: error.message };
    set({ growthRecords: get().growthRecords.filter((r) => r.id !== id) });
    return { error: null };
  },

  milestones: [],
  milestonesLoading: false,

  fetchMilestones: async (babyId) => {
    set({ milestonesLoading: true });
    const { data, error } = await supabase
      .from('milestones')
      .select('*')
      .eq('baby_id', babyId)
      .order('date', { ascending: false, nullsFirst: false });

    if (error || !data) {
      console.error('Failed to fetch milestones:', error?.message);
      set({ milestonesLoading: false });
      return;
    }
    set({ milestones: data as Milestone[], milestonesLoading: false });
  },

  addMilestone: async (milestone) => {
    const { data, error } = await supabase
      .from('milestones')
      .insert(milestone)
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    const newMilestone = data as Milestone;
    set({ milestones: [newMilestone, ...get().milestones] });
    return { data: newMilestone, error: null };
  },

  updateMilestone: async (id, updates) => {
    const { error } = await supabase
      .from('milestones')
      .update(updates)
      .eq('id', id);

    if (error) return { error: error.message };

    set({
      milestones: get().milestones.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      ),
    });
    return { error: null };
  },

  deleteMilestone: async (id) => {
    const { error } = await supabase.from('milestones').delete().eq('id', id);
    if (error) return { error: error.message };
    set({ milestones: get().milestones.filter((m) => m.id !== id) });
    return { error: null };
  },

  markTemplateAchieved: async (babyId, templateId, category, title, date, notes) => {
    const { data, error } = await supabase
      .from('milestones')
      .insert({
        baby_id: babyId,
        date,
        category,
        title,
        notes,
        photo_url: null,
        is_suggested: true,
        suggested_template_id: templateId,
      })
      .select()
      .single();

    if (error) return { error: error.message };

    set({ milestones: [data as Milestone, ...get().milestones] });
    return { error: null };
  },

  unmarkTemplateAchieved: async (babyId, templateId) => {
    const match = get().milestones.find(
      (m) => m.suggested_template_id === templateId && m.baby_id === babyId
    );
    if (!match) return { error: null };

    const { error } = await supabase
      .from('milestones')
      .delete()
      .eq('id', match.id);

    if (error) return { error: error.message };

    set({ milestones: get().milestones.filter((m) => m.id !== match.id) });
    return { error: null };
  },

  isTemplateAchieved: (templateId) => {
    return get().milestones.find((m) => m.suggested_template_id === templateId);
  },
}));
