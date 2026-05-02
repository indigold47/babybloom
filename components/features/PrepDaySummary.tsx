import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PrepDay } from '@/types/database';
import { useMealStore } from '@/stores/mealStore';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface PrepDaySummaryProps {
  prepDay: PrepDay;
}

export function PrepDaySummary({ prepDay }: PrepDaySummaryProps) {
  const getMealTemplate = useMealStore((s) => s.getMealTemplate);

  const prepMealTitles = prepDay.meals_to_prep
    .map((id) => getMealTemplate(id)?.title ?? 'Unknown meal')
    .filter(Boolean);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.icon}>🥘</Text>
        <Text style={styles.title}>Prep Day Summary</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{prepDay.meals_to_prep.length}</Text>
          <Text style={styles.statLabel}>Meals</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{prepDay.total_prep_minutes}</Text>
          <Text style={styles.statLabel}>Minutes</Text>
        </View>
      </View>

      <View style={styles.mealList}>
        <Text style={styles.mealListLabel}>Meals to prep:</Text>
        {prepMealTitles.map((title, i) => (
          <View key={i} style={styles.mealItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.mealItemText}>{title}</Text>
          </View>
        ))}
      </View>

      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsLabel}>Instructions:</Text>
        <Text style={styles.instructionsText}>{prepDay.instructions}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF7ED',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  icon: {
    fontSize: 24,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    ...Typography.h2,
    color: Colors.primary,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.border,
  },
  mealList: {
    marginBottom: 16,
  },
  mealListLabel: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  mealItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 4,
  },
  bullet: {
    ...Typography.body,
    color: Colors.primary,
    lineHeight: 22,
  },
  mealItemText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    flex: 1,
  },
  instructionsContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
  },
  instructionsLabel: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  instructionsText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
