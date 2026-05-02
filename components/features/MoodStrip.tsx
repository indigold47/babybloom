import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useJournalStore } from '@/stores/journalStore';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

const DAYS = 14;

export function MoodStrip() {
  const entries = useJournalStore((s) => s.entries);

  const { days, summary } = useMemo(() => {
    // Recompute via store selector semantics — call the pure helper directly
    const days = useJournalStore.getState().getRecentMoods(DAYS);
    const logged = days.filter((d) => d.mood !== null);
    let summary: string | null = null;
    if (logged.length >= 7) {
      const counts = new Map<string, number>();
      for (const d of logged) {
        if (d.mood) counts.set(d.mood, (counts.get(d.mood) ?? 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      const mood = getMood(top?.[0]);
      if (mood) {
        summary = `You've been feeling mostly ${mood.emoji} ${mood.label.toLowerCase()} this week`;
      }
    }
    return { days, summary };
    // We intentionally recompute when `entries` changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  return (
    <View style={styles.container}>
      <View style={styles.strip}>
        {days.map((d) => {
          const mood = getMood(d.mood);
          return (
            <View key={d.date} style={styles.slot}>
              {mood ? (
                <View style={[styles.filled, { backgroundColor: mood.color + '33' }]}>
                  <Text style={styles.emoji}>{mood.emoji}</Text>
                </View>
              ) : (
                <View style={styles.empty} />
              )}
            </View>
          );
        })}
      </View>
      {summary && <Text style={styles.summary}>{summary}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  strip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  filled: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  emoji: {
    fontSize: 14,
  },
  summary: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
});
