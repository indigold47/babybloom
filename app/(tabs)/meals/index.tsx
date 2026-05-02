import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { useMealStore } from '@/stores/mealStore';
import { DayCard } from '@/components/features/DayCard';
import { StyleSelector } from '@/components/features/StyleSelector';
import { PrepDaySummary } from '@/components/features/PrepDaySummary';
import { SwapSheet } from '@/components/features/SwapSheet';
import { PremiumGate } from '@/components/features/PremiumGate';
import { Button } from '@/components/ui/Button';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { MealPlanStyle, MealType } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function MealsHomeScreen() {
  const router = useRouter();
  const {
    activePlan,
    loading,
    generating,
    fetchActivePlan,
    generatePlan,
  } = useMealStore();

  const [selectedStyle, setSelectedStyle] = useState<MealPlanStyle>('weekly');
  const [showStyleSelector, setShowStyleSelector] = useState(false);

  const [swapVisible, setSwapVisible] = useState(false);
  const [swapDayIndex, setSwapDayIndex] = useState(0);
  const [swapMealType, setSwapMealType] = useState<MealType>('lunch');
  const [swapCurrentMealId, setSwapCurrentMealId] = useState('');

  const [premiumVisible, setPremiumVisible] = useState(false);

  const swapMeal = useMealStore((s) => s.swapMeal);

  useEffect(() => {
    fetchActivePlan();
  }, [fetchActivePlan]);

  const handleGeneratePlan = useCallback(async () => {
    const { error } = await generatePlan(selectedStyle);
    if (error) {
      Alert.alert('Error', error);
    }
    setShowStyleSelector(false);
  }, [generatePlan, selectedStyle]);

  const handleMealPress = useCallback(
    (mealId: string) => {
      router.push(`/(tabs)/meals/recipe/${mealId}`);
    },
    [router]
  );

  const handleSwapPress = useCallback(
    (dayIndex: number, mealType: MealType, currentMealId: string) => {
      setSwapDayIndex(dayIndex);
      setSwapMealType(mealType);
      setSwapCurrentMealId(currentMealId);
      setSwapVisible(true);
    },
    []
  );

  const handleSwapConfirm = useCallback(
    async (newMealId: string) => {
      const { error } = await swapMeal(swapDayIndex, swapMealType, newMealId);
      if (error) {
        Alert.alert('Error', error);
      }
      setSwapVisible(false);
    },
    [swapMeal, swapDayIndex, swapMealType]
  );

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  if (loading) {
    return <LoadingScreen />;
  }

  if (!activePlan) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Meal Planning</Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/meals/history')}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonIcon}>📋</Text>
          </TouchableOpacity>
        </View>

        {showStyleSelector ? (
          <View style={styles.generatorContainer}>
            <StyleSelector
              selected={selectedStyle}
              onSelect={setSelectedStyle}
            />
            <Button
              title={generating ? 'Generating...' : "Generate This Week's Plan"}
              onPress={handleGeneratePlan}
              loading={generating}
              disabled={generating}
            />
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🍽️</Text>
            <Text style={styles.emptyTitle}>No meal plan yet</Text>
            <Text style={styles.emptyDescription}>
              Generate a personalized weekly meal plan based on your baby's age
              and dietary needs.
            </Text>
            <Button
              title="Generate This Week's Plan"
              onPress={() => setShowStyleSelector(true)}
              style={styles.generateButton}
            />
            <TouchableOpacity
              onPress={() => setPremiumVisible(true)}
              style={styles.customPlanButton}
            >
              <Text style={styles.customPlanText}>Create Custom Plan ✦</Text>
            </TouchableOpacity>
          </View>
        )}

        <PremiumGate
          visible={premiumVisible}
          onClose={() => setPremiumVisible(false)}
          feature="Custom Plan"
          description="Build a fully customized meal plan, choosing each meal yourself."
          iconName="create-outline"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Meal Planning</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/meals/grocery')}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonIcon}>🛒</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/meals/history')}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonIcon}>📋</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {activePlan.style === 'batch' && activePlan.meals.prep_day && (
          <PrepDaySummary prepDay={activePlan.meals.prep_day} />
        )}

        <FlatList
          data={activePlan.meals.days}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayList}
          keyExtractor={(item) => item.date}
          renderItem={({ item, index }) => (
            <DayCard
              day={item}
              dayIndex={index}
              isToday={item.date === todayStr}
              onMealPress={handleMealPress}
              onSwapPress={handleSwapPress}
            />
          )}
          initialScrollIndex={
            activePlan.meals.days.findIndex((d) => d.date === todayStr) >= 0
              ? activePlan.meals.days.findIndex((d) => d.date === todayStr)
              : 0
          }
          getItemLayout={(_, index) => ({
            length: 316,
            offset: 316 * index,
            index,
          })}
        />

        <View style={styles.quickLinks}>
          <Button
            title="View Grocery List"
            onPress={() => router.push('/(tabs)/meals/grocery')}
            variant="outline"
            style={styles.quickLinkButton}
          />
        </View>
      </ScrollView>

      <SwapSheet
        visible={swapVisible}
        dayIndex={swapDayIndex}
        mealType={swapMealType}
        currentMealId={swapCurrentMealId}
        onClose={() => setSwapVisible(false)}
        onSwap={handleSwapConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  headerButton: {
    padding: 8,
  },
  headerButtonIcon: {
    fontSize: 24,
  },
  scrollContainer: {
    flex: 1,
  },
  dayList: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 8,
  },
  emptyDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  generateButton: {
    width: '100%',
    marginBottom: 16,
  },
  generatorContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  customPlanButton: {
    paddingVertical: 14,
  },
  customPlanText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.premium,
  },
  quickLinks: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  quickLinkButton: {
    marginBottom: 0,
  },
});
