import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { useJournalStore } from '@/stores/journalStore';
import { useBabyStore } from '@/stores/babyStore';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function EntryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useJournalStore((s) => s.getEntryById(id));
  const deleteEntry = useJournalStore((s) => s.deleteEntry);
  const { activeBaby } = useBabyStore();

  if (!entry) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="close" size={26} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ width: 26 }} />
        </View>
        <View style={styles.centerContent}>
          <Text style={styles.notFound}>Entry not found.</Text>
        </View>
      </View>
    );
  }

  const isLetter = entry.entry_type === 'letter';
  const mood = getMood(entry.mood);

  const handleEdit = () => {
    router.push(`/(tabs)/journal/new-entry?id=${entry.id}`);
  };

  const handleDelete = () => {
    Alert.alert(
      isLetter ? 'Delete letter' : 'Delete entry',
      'This will be permanently removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteEntry(entry.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, isLetter && styles.containerLetter]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleEdit} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="create-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={22} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.metaRow}>
          <Text style={[styles.date, isLetter && styles.dateLetter]}>
            {format(new Date(entry.date + 'T00:00:00'), 'EEEE, MMMM d, yyyy')}
          </Text>
          {mood && (
            <View style={styles.moodBadge}>
              <Text style={styles.moodEmoji}>{mood.emoji}</Text>
              <Text style={styles.moodLabel}>{mood.label}</Text>
            </View>
          )}
        </View>

        {isLetter ? (
          <Text style={styles.salutation}>Dear {activeBaby?.name ?? 'little one'},</Text>
        ) : entry.title ? (
          <Text style={styles.title}>{entry.title}</Text>
        ) : null}

        <Text style={[styles.body, isLetter && styles.bodyLetter]}>
          {entry.content}
        </Text>

        {entry.voice_transcribed && (
          <View style={styles.voiceBadge}>
            <Ionicons name="mic" size={12} color={Colors.textTertiary} />
            <Text style={styles.voiceText}>Dictated with voice input</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  containerLetter: {
    backgroundColor: '#FDF6E3',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 16,
  },
  iconBtn: {
    padding: 4,
  },
  content: {
    padding: 24,
    paddingTop: 8,
    paddingBottom: 48,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  date: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateLetter: {
    color: '#8B5A2B',
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.surface,
  },
  moodEmoji: {
    fontSize: 16,
  },
  moodLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 16,
  },
  salutation: {
    ...Typography.h1,
    color: '#5C3A0E',
    fontStyle: 'italic',
    marginBottom: 16,
  },
  body: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 26,
  },
  bodyLetter: {
    color: '#5C3A0E',
    fontStyle: 'italic',
  },
  voiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 24,
    alignSelf: 'flex-start',
  },
  voiceText: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
});
