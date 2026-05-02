import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { JournalPrompt } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface DailyPromptCardProps {
  prompt: JournalPrompt;
  babyName: string;
  onTap: () => void;
  onDismiss: () => void;
}

export function DailyPromptCard({
  prompt,
  babyName,
  onTap,
  onDismiss,
}: DailyPromptCardProps) {
  return (
    <TouchableOpacity
      onPress={onTap}
      activeOpacity={0.85}
      style={styles.card}
    >
      <View style={styles.header}>
        <Text style={styles.title}>💬 {babyName} wants to know...</Text>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={18} color={Colors.textTertiary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.prompt}>{prompt.prompt_text}</Text>
      <View style={styles.cta}>
        <Text style={styles.ctaText}>Write about it</Text>
        <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF9EC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE8B0',
    marginVertical: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  prompt: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 12,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ctaText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
  },
});
