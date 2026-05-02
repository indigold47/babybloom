import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { JournalEntry } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface JournalEntryCardProps {
  entry: JournalEntry;
  onPress: () => void;
  onDelete: () => void;
}

function firstLine(content: string): string {
  const line = content.split('\n')[0] ?? '';
  return line.length > 80 ? line.slice(0, 80) + '…' : line;
}

function preview(content: string): string {
  const trimmed = content.trim();
  if (trimmed.length <= 160) return trimmed;
  return trimmed.slice(0, 160) + '…';
}

export function JournalEntryCard({ entry, onPress, onDelete }: JournalEntryCardProps) {
  const mood = getMood(entry.mood);
  const displayTitle = entry.title?.trim() || firstLine(entry.content);

  const handleLongPress = () => {
    Alert.alert(
      'Delete entry',
      'This journal entry will be permanently removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={handleLongPress}
      activeOpacity={0.85}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.date}>
            {format(new Date(entry.date + 'T00:00:00'), 'MMM d, yyyy')}
          </Text>
          <View style={styles.headerRight}>
            {entry.voice_transcribed && (
              <Ionicons
                name="mic"
                size={14}
                color={Colors.textTertiary}
                style={{ marginRight: 6 }}
              />
            )}
            {mood && <Text style={styles.moodEmoji}>{mood.emoji}</Text>}
          </View>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {displayTitle}
        </Text>
        {entry.title?.trim() ? (
          <Text style={styles.preview} numberOfLines={3}>
            {preview(entry.content)}
          </Text>
        ) : null}
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  date: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  moodEmoji: {
    fontSize: 18,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
    marginBottom: 4,
  },
  preview: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
