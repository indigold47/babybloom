import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { format, parseISO } from 'date-fns';
import { MealPlan } from '@/types/database';
import { useMealStore } from '@/stores/mealStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface HistoryPlanCardProps {
  plan: MealPlan;
  onReuse: () => void;
  onView: () => void;
}

export function HistoryPlanCard({ plan, onReuse, onView }: HistoryPlanCardProps) {
  const getMealTemplate = useMealStore((s) => s.getMealTemplate);

  const weekStartDate = parseISO(plan.week_start);
  const weekLabel = `Week of ${format(weekStartDate, 'MMM d, yyyy')}`;

  // Collect unique meal titles for preview
  const mealTitles: string[] = [];
  for (const day of plan.meals.days) {
    for (const id of [day.breakfast_id, day.lunch_id, day.dinner_id, day.snack_id]) {
      if (id) {
        const template = getMealTemplate(id);
        if (template && !mealTitles.includes(template.title)) {
          mealTitles.push(template.title);
        }
      }
    }
    if (mealTitles.length >= 6) break; // Only show a preview
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onView} activeOpacity={0.7}>
        <View style={styles.header}>
          <Text style={styles.weekLabel}>{weekLabel}</Text>
          <Badge
            label={plan.style === 'batch' ? 'Batch' : 'Daily'}
            backgroundColor={
              plan.style === 'batch' ? '#FEF3C7' : Colors.borderLight
            }
            color={plan.style === 'batch' ? '#92400E' : Colors.textSecondary}
          />
        </View>

        <Text style={styles.mealPreview} numberOfLines={2}>
          {mealTitles.join(' · ')}
        </Text>

        <Text style={styles.dayCount}>
          {plan.meals.days.length} days · {plan.meals.days.length * 4} meals
        </Text>
      </TouchableOpacity>

      <View style={styles.actions}>
        <Button
          title="Reuse This Plan"
          onPress={onReuse}
          variant="outline"
          size="small"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  weekLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  mealPreview: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  dayCount: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});
