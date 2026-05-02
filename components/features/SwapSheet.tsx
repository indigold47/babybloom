import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { PremiumGate } from '@/components/features/PremiumGate';
import { Badge } from '@/components/ui/Badge';
import { useMealStore } from '@/stores/mealStore';
import { MealTemplate, MealType } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface SwapSheetProps {
  visible: boolean;
  dayIndex: number;
  mealType: MealType;
  currentMealId: string;
  onClose: () => void;
  onSwap: (newMealId: string) => void;
}

export function SwapSheet({
  visible,
  dayIndex,
  mealType,
  currentMealId,
  onClose,
  onSwap,
}: SwapSheetProps) {
  const swapAlternatives = useMealStore((s) => s.swapAlternatives);
  const swapLoading = useMealStore((s) => s.swapLoading);
  const loadSwapAlternatives = useMealStore((s) => s.loadSwapAlternatives);
  const [premiumVisible, setPremiumVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      loadSwapAlternatives(currentMealId, mealType);
    }
  }, [visible, currentMealId, mealType, loadSwapAlternatives]);

  function handleSelect(mealId: string) {
    onSwap(mealId);
    onClose();
  }

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose}>
        <Text style={styles.sheetTitle}>Swap Meal</Text>

        {swapLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <View style={styles.content}>
            {swapAlternatives.length === 0 ? (
              <Text style={styles.emptyText}>
                No alternative meals found. Try generating a new plan.
              </Text>
            ) : (
              swapAlternatives.map((meal) => (
                <SwapOption
                  key={meal.id}
                  meal={meal}
                  onSelect={() => handleSelect(meal.id)}
                />
              ))
            )}

            {/* Premium "Custom Swap" option */}
            <View style={styles.premiumSection}>
              <TouchableOpacity
                style={styles.customSwapButton}
                onPress={() => setPremiumVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.customSwapText}>Custom Swap</Text>
                <Text style={styles.premiumBadge}>✦ Premium</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </BottomSheet>

      <PremiumGate
        visible={premiumVisible}
        onClose={() => setPremiumVisible(false)}
        feature="Custom Swap"
        description="Choose any meal from the full library or create your own custom meal."
        iconName="swap-horizontal-outline"
      />
    </>
  );
}

function SwapOption({
  meal,
  onSelect,
}: {
  meal: MealTemplate;
  onSelect: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.optionContainer}
      onPress={onSelect}
      activeOpacity={0.7}
    >
      <View style={styles.optionContent}>
        <Text style={styles.optionTitle}>{meal.title}</Text>
        <View style={styles.optionMeta}>
          {meal.prep_time_minutes ? (
            <Badge
              label={`${meal.prep_time_minutes} min`}
              backgroundColor={Colors.borderLight}
              color={Colors.textSecondary}
            />
          ) : null}
          {meal.freezer_friendly && (
            <Badge
              label="Freezer"
              backgroundColor="#E0F2FE"
              color="#0369A1"
            />
          )}
        </View>
        <Text style={styles.optionIngredients} numberOfLines={1}>
          {meal.ingredients.map((i) => i.name).join(', ')}
        </Text>
      </View>
      <Text style={styles.selectIcon}>→</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  sheetTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 16,
  },
  content: {
    paddingBottom: 8,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    padding: 24,
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  optionMeta: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  optionIngredients: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  selectIcon: {
    fontSize: 20,
    color: Colors.primary,
    marginLeft: 12,
  },
  premiumSection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  customSwapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.premiumBackground,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  customSwapText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.premium,
  },
  premiumBadge: {
    ...Typography.caption,
    color: Colors.premium,
    fontWeight: '700',
  },
});
