import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MOODS, MoodKey } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface MoodSelectorProps {
  value: MoodKey | null;
  onChange: (mood: MoodKey | null) => void;
}

export function MoodSelector({ value, onChange }: MoodSelectorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>How are you feeling?</Text>
      <View style={styles.grid}>
        {MOODS.map((mood) => {
          const selected = value === mood.key;
          return (
            <TouchableOpacity
              key={mood.key}
              onPress={() => onChange(selected ? null : mood.key)}
              activeOpacity={0.7}
              style={[
                styles.item,
                selected && {
                  backgroundColor: mood.color + '22',
                  borderColor: mood.color,
                },
              ]}
            >
              <Text style={styles.emoji}>{mood.emoji}</Text>
              <Text
                style={[
                  styles.itemLabel,
                  selected && { color: Colors.text, fontWeight: '700' },
                ]}
              >
                {mood.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  item: {
    width: '23%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  emoji: {
    fontSize: 26,
    marginBottom: 2,
  },
  itemLabel: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontSize: 10,
  },
});
