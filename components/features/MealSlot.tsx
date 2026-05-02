import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MealTemplate, MealType } from '@/types/database';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface MealSlotProps {
  mealType: MealType;
  template: MealTemplate | undefined;
  onPress: () => void;
  onSwap: () => void;
}

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

const MEAL_TYPE_ICONS: Record<MealType, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
};

const FEEDING_ICONS: Record<string, string> = {
  blw: '🤚',
  puree: '🥄',
  combo: '🍽️',
};

export function MealSlot({ mealType, template, onPress, onSwap }: MealSlotProps) {
  if (!template) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.mealTypeIcon}>{MEAL_TYPE_ICONS[mealType]}</Text>
          <Text style={styles.mealTypeLabel}>{MEAL_TYPE_LABELS[mealType]}</Text>
        </View>
        <Text style={styles.emptyText}>No meal available</Text>
      </View>
    );
  }

  const feedingIcon = template.feeding_approach.length > 0
    ? FEEDING_ICONS[template.feeding_approach[0]] ?? ''
    : '';

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.mealTypeIcon}>{MEAL_TYPE_ICONS[mealType]}</Text>
          <Text style={styles.mealTypeLabel}>{MEAL_TYPE_LABELS[mealType]}</Text>
        </View>
        <TouchableOpacity
          onPress={onSwap}
          style={styles.swapButton}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.swapIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {template.title}
      </Text>

      <View style={styles.meta}>
        {template.prep_time_minutes && (
          <Badge
            label={`${template.prep_time_minutes} min`}
            backgroundColor={Colors.borderLight}
            color={Colors.textSecondary}
          />
        )}
        {feedingIcon ? (
          <Text style={styles.feedingIcon}>{feedingIcon}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mealTypeIcon: {
    fontSize: 14,
  },
  mealTypeLabel: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  swapButton: {
    padding: 4,
  },
  swapIcon: {
    fontSize: 16,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '600',
    marginBottom: 6,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedingIcon: {
    fontSize: 14,
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
});
