import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { JournalEntry } from '@/types/database';
import { getMood } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface LetterCardProps {
  entry: JournalEntry;
  babyName: string;
  onPress: () => void;
  onDelete: () => void;
}

function preview(content: string): string {
  const trimmed = content.trim();
  if (trimmed.length <= 180) return trimmed;
  return trimmed.slice(0, 180) + '…';
}

export function LetterCard({ entry, babyName, onPress, onDelete }: LetterCardProps) {
  const mood = getMood(entry.mood);

  const handleLongPress = () => {
    Alert.alert(
      'Delete letter',
      'This letter will be permanently removed. This cannot be undone.',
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
      activeOpacity={0.9}
      style={styles.wrapper}
    >
      <View style={styles.card}>
        <View style={styles.sealRow}>
          <View style={styles.sealCircle}>
            <Ionicons name="mail" size={14} color="#8B5A2B" />
          </View>
          <Text style={styles.date}>
            {format(new Date(entry.date + 'T00:00:00'), 'MMMM d, yyyy')}
          </Text>
          {mood && <Text style={styles.moodEmoji}>{mood.emoji}</Text>}
        </View>
        <Text style={styles.salutation}>Dear {babyName},</Text>
        <Text style={styles.body} numberOfLines={4}>
          {preview(entry.content)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FDF6E3',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E8D8A8',
    shadowColor: '#8B5A2B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  sealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sealCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3E1B3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D9BE7A',
  },
  date: {
    ...Typography.caption,
    color: '#8B5A2B',
    fontWeight: '600',
    flex: 1,
  },
  moodEmoji: {
    fontSize: 18,
  },
  salutation: {
    ...Typography.h3,
    color: '#5C3A0E',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  body: {
    ...Typography.body,
    color: '#5C3A0E',
    lineHeight: 22,
    fontStyle: 'italic',
  },
});
