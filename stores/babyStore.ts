import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { Baby, BabyInsert } from '@/types/database';
import { storage } from '@/lib/mmkv';

interface BabyState {
  babies: Baby[];
  activeBabyId: string | null;
  activeBaby: Baby | null;
  loading: boolean;

  fetchBabies: () => Promise<void>;
  setActiveBaby: (id: string) => void;
  createBaby: (baby: BabyInsert) => Promise<{ data: Baby | null; error: string | null }>;
  updateBaby: (id: string, updates: Partial<BabyInsert>) => Promise<{ error: string | null }>;
  deleteBaby: (id: string) => Promise<{ error: string | null }>;
}

export const useBabyStore = create<BabyState>((set, get) => ({
  babies: [],
  activeBabyId: null,
  activeBaby: null,
  loading: false,

  fetchBabies: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('babies')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data) {
      set({ loading: false });
      return;
    }

    const babies = data as Baby[];
    const savedActiveId = storage.getString('active_baby_id');
    const activeId = savedActiveId && babies.find((b) => b.id === savedActiveId)
      ? savedActiveId
      : babies[0]?.id ?? null;

    set({
      babies,
      activeBabyId: activeId,
      activeBaby: babies.find((b) => b.id === activeId) ?? null,
      loading: false,
    });
  },

  setActiveBaby: (id) => {
    const baby = get().babies.find((b) => b.id === id) ?? null;
    storage.set('active_baby_id', id);
    set({ activeBabyId: id, activeBaby: baby });
  },

  createBaby: async (baby) => {
    const { data, error } = await supabase
      .from('babies')
      .insert(baby)
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    const newBaby = data as Baby;
    const babies = [...get().babies, newBaby];
    storage.set('active_baby_id', newBaby.id);
    set({ babies, activeBabyId: newBaby.id, activeBaby: newBaby });
    return { data: newBaby, error: null };
  },

  updateBaby: async (id, updates) => {
    const { error } = await supabase
      .from('babies')
      .update(updates)
      .eq('id', id);

    if (error) return { error: error.message };

    const babies = get().babies.map((b) =>
      b.id === id ? { ...b, ...updates } : b
    );
    const activeBaby = babies.find((b) => b.id === get().activeBabyId) ?? null;
    set({ babies, activeBaby });
    return { error: null };
  },

  deleteBaby: async (id) => {
    const { error } = await supabase.from('babies').delete().eq('id', id);
    if (error) return { error: error.message };

    const babies = get().babies.filter((b) => b.id !== id);
    const newActiveId = babies[0]?.id ?? null;
    if (newActiveId) {
      storage.set('active_baby_id', newActiveId);
    } else {
      storage.delete('active_baby_id');
    }
    set({
      babies,
      activeBabyId: newActiveId,
      activeBaby: babies.find((b) => b.id === newActiveId) ?? null,
    });
    return { error: null };
  },
}));
