import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format, parseISO } from 'date-fns';
import { MealPlanDay, MealType } from '@/types/database';
import { MealSlot } from '@/components/features/MealSlot';
import { useMealStore } from '@/stores/mealStore';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface DayCardProps {
  day: MealPlanDay;
  dayIndex: number;
  isToday: boolean;
  onMealPress: (mealId: string) => void;
  onSwapPress: (dayIndex: number, mealType: MealType, currentMealId: string) => void;
}

const MEAL_SLOTS: { type: MealType; idKey: keyof MealPlanDay }[] = [
  { type: 'breakfast', idKey: 'breakfast_id' },
  { type: 'lunch', idKey: 'lunch_id' },
  { type: 'dinner', idKey: 'dinner_id' },
  { type: 'snack', idKey: 'snack_id' },
];

export function DayCard({
  day,
  dayIndex,
  isToday,
  onMealPress,
  onSwapPress,
}: DayCardProps) {
  const getMealTemplate = useMealStore((s) => s.getMealTemplate);

  const dateObj = parseISO(day.date);
  const dayName = format(dateObj, 'EEEE');
  const dateLabel = format(dateObj, 'MMM d');

  return (
    <View style={[styles.container, isToday && styles.todayContainer]}>
      <View style={styles.dayHeader}>
        <Text style={[styles.dayName, isToday && styles.todayText]}>
          {dayName}
        </Text>
        <Text style={styles.dateLabel}>{dateLabel}</Text>
        {isToday && (
          <View style={styles.todayBadge}>
            <Text style={styles.todayBadgeText}>Today</Text>
          </View>
        )}
      </View>

      {MEAL_SLOTS.map(({ type, idKey }) => {
        const mealId = day[idKey] as string;
        const template = mealId ? getMealTemplate(mealId) : undefined;
        return (
          <MealSlot
            key={type}
            mealType={type}
            template={template}
            onPress={() => mealId && onMealPress(mealId)}
            onSwap={() => onSwapPress(dayIndex, type, mealId)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 300,
    backgroundColor: Colors.background,
    borderRadius: 20,
    padding: 16,
    marginRight: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  todayContainer: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  dayName: {
    ...Typography.h3,
    color: Colors.text,
  },
  todayText: {
    color: Colors.primary,
  },
  dateLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  todayBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  todayBadgeText: {
    ...Typography.caption,
    color: Colors.textOnPrimary,
    fontWeight: '700',
    fontSize: 10,
  },
});
