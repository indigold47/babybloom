import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { useBabyStore } from '@/stores/babyStore';
import { useJournalStore, EntryFilter } from '@/stores/journalStore';
import { getCachedJournalPrompts } from '@/services/contentSync';
import { pickDailyPrompt } from '@/services/dailyPrompt';
import { ContentCache } from '@/lib/mmkv';
import { JournalPrompt } from '@/types/database';
import { Chip } from '@/components/ui/Chip';
import { JournalEntryCard } from '@/components/features/JournalEntryCard';
import { LetterCard } from '@/components/features/LetterCard';
import { DailyPromptCard } from '@/components/features/DailyPromptCard';
import { MoodStrip } from '@/components/features/MoodStrip';
import { NewEntryFab } from '@/components/features/NewEntryFab';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

const FILTERS: Array<{ key: EntryFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'journal', label: 'Journal' },
  { key: 'letter', label: 'Letters' },
];

export default function JournalScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    loading,
    filter,
    searchQuery,
    loadEntries,
    deleteEntry,
    setFilter,
    setSearchQuery,
    getFilteredEntries,
  } = useJournalStore();
  const entries = useJournalStore((s) => s.entries); // subscribe for re-renders
  void entries;

  const [searchOpen, setSearchOpen] = useState(false);
  const [dailyPrompt, setDailyPrompt] = useState<JournalPrompt | null>(null);

  useEffect(() => {
    if (activeBaby) {
      loadEntries(activeBaby.id);
    }
  }, [activeBaby, loadEntries]);

  useEffect(() => {
    const prompts = getCachedJournalPrompts();
    const dismissed = ContentCache.getDismissedPrompts();
    const seed = format(new Date(), 'yyyy-MM-dd');
    setDailyPrompt(pickDailyPrompt(prompts, dismissed, seed));
  }, []);

  const handlePromptDismiss = () => {
    if (!dailyPrompt) return;
    const dismissed = ContentCache.getDismissedPrompts();
    // Keep only the last 60 dismissals to cap MMKV growth.
    const next = [dailyPrompt.id, ...dismissed.filter((id) => id !== dailyPrompt.id)].slice(0, 60);
    ContentCache.setDismissedPrompts(next);
    // Recompute from full pool so the user still sees a prompt.
    const prompts = getCachedJournalPrompts();
    const seed = format(new Date(), 'yyyy-MM-dd') + '-' + next.length;
    setDailyPrompt(pickDailyPrompt(prompts, next, seed));
  };

  const handlePromptTap = () => {
    if (!dailyPrompt) return;
    router.push({
      pathname: '/(tabs)/journal/new-entry',
      params: {
        type: 'journal',
        promptId: dailyPrompt.id,
        promptText: dailyPrompt.prompt_text,
      },
    });
  };

  const filteredEntries = useMemo(
    () => getFilteredEntries(),
    // `getFilteredEntries` reads from store; recompute when entries/filter/search change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entries, filter, searchQuery]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Journal</Text>
        <TouchableOpacity
          onPress={() => setSearchOpen((o) => !o)}
          hitSlop={10}
        >
          <Ionicons
            name={searchOpen ? 'close' : 'search'}
            size={22}
            color={Colors.text}
          />
        </TouchableOpacity>
      </View>

      {searchOpen && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search entries..."
            placeholderTextColor={Colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => activeBaby && loadEntries(activeBaby.id)}
            tintColor={Colors.primary}
          />
        }
      >
        {dailyPrompt && activeBaby && searchQuery.length === 0 && (
          <DailyPromptCard
            prompt={dailyPrompt}
            babyName={activeBaby.name}
            onTap={handlePromptTap}
            onDismiss={handlePromptDismiss}
          />
        )}

        {searchQuery.length === 0 && <MoodStrip />}

        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              selected={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </View>

        {filteredEntries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {searchQuery.length > 0
                ? 'No entries match your search'
                : 'No entries yet'}
            </Text>
            {searchQuery.length === 0 && (
              <Text style={styles.emptyBody}>
                Tap the + button to write your first journal entry or letter.
              </Text>
            )}
          </View>
        ) : (
          filteredEntries.map((entry) =>
            entry.entry_type === 'letter' ? (
              <LetterCard
                key={entry.id}
                entry={entry}
                babyName={activeBaby?.name ?? 'little one'}
                onPress={() => router.push(`/(tabs)/journal/entry/${entry.id}`)}
                onDelete={() => deleteEntry(entry.id)}
              />
            ) : (
              <JournalEntryCard
                key={entry.id}
                entry={entry}
                onPress={() => router.push(`/(tabs)/journal/entry/${entry.id}`)}
                onDelete={() => deleteEntry(entry.id)}
              />
            )
          )
        )}
      </ScrollView>

      {activeBaby && (
        <NewEntryFab
          babyName={activeBaby.name}
          onPickJournal={() =>
            router.push('/(tabs)/journal/new-entry?type=journal')
          }
          onPickLetter={() =>
            router.push('/(tabs)/journal/new-entry?type=letter')
          }
          onPickTemplate={() => router.push('/(tabs)/journal/new-template')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    ...Typography.body,
    flex: 1,
    color: Colors.text,
    padding: 0,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 12,
    marginTop: 4,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyBody: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
