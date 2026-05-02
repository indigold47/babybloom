import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMealStore } from '@/stores/mealStore';
import { HistoryPlanCard } from '@/components/features/HistoryPlanCard';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { MealPlan } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function MealHistoryScreen() {
  const router = useRouter();
  const { pastPlans, historyLoading, fetchHistory, reusePlan } = useMealStore();

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleReuse = useCallback(
    async (plan: MealPlan) => {
      Alert.alert(
        'Reuse This Plan',
        'This will replace any existing plan for the current week. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reuse',
            onPress: async () => {
              const { error } = await reusePlan(plan);
              if (error) {
                Alert.alert('Error', error);
              } else {
                router.back();
              }
            },
          },
        ]
      );
    },
    [reusePlan, router]
  );

  const handleView = useCallback((_plan: MealPlan) => {
    // MVP: past plan card shows meal preview inline. Full viewer is future work.
  }, []);

  if (historyLoading) {
    return <LoadingScreen />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meal Plan History</Text>
        <View style={styles.headerSpacer} />
      </View>

      {pastPlans.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>No past plans</Text>
          <Text style={styles.emptyDescription}>
            Your previous meal plans will appear here after each week.
          </Text>
        </View>
      ) : (
        <FlatList
          data={pastPlans}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <HistoryPlanCard
              plan={item}
              onReuse={() => handleReuse(item)}
              onView={() => handleView(item)}
            />
          )}
        />
      )}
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
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.primary,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 32,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 8,
  },
  emptyDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
