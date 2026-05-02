import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useActivityStore } from '@/stores/activityStore';
import { getAgeInMonths } from '@/lib/utils';
import { DateStrip } from '@/components/features/DateStrip';
import { ActivityCard } from '@/components/features/ActivityCard';
import { PrepSupplyList } from '@/components/features/PrepSupplyList';
import { PremiumGate } from '@/components/features/PremiumGate';
import { Chip } from '@/components/ui/Chip';
import { Badge } from '@/components/ui/Badge';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { FocusArea } from '@/types/database';

const FOCUS_AREA_CONFIG: { id: FocusArea; label: string; color: string }[] = [
  { id: 'gross_motor', label: 'Gross Motor', color: Colors.focusArea.gross_motor },
  { id: 'fine_motor', label: 'Fine Motor', color: Colors.focusArea.fine_motor },
  { id: 'language', label: 'Language', color: Colors.focusArea.language },
  { id: 'cognitive', label: 'Cognitive', color: Colors.focusArea.cognitive },
  { id: 'social_emotional', label: 'Social-Emotional', color: Colors.focusArea.social_emotional },
  { id: 'sensory', label: 'Sensory', color: Colors.focusArea.sensory },
  { id: 'creative', label: 'Creative', color: Colors.focusArea.creative },
];

const TAG_FILTERS = [
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'no-prep', label: 'No Prep' },
  { id: 'messy', label: 'Messy' },
  { id: 'quiet', label: 'Quiet' },
];

export default function ActivitiesScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    todaysPicks,
    todaysPicksLoading,
    templateMap,
    loadTodaysPicks,
    refreshPicks,
    toggleCompletion,
    toggleSaved,
    buildTemplateMap,
    getRefreshesRemaining,
    setExploreFocusArea,
    exploreFocusArea,
    setExploreTags,
    exploreTags,
    applyExploreFilters,
    exploreResults,
  } = useActivityStore();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [showPremiumGate, setShowPremiumGate] = useState(false);
  const [showSupplyList, setShowSupplyList] = useState(true);

  const ageInMonths = activeBaby ? getAgeInMonths(activeBaby.date_of_birth) : 0;

  // Load data on mount
  useEffect(() => {
    if (activeBaby) {
      buildTemplateMap();
      loadTodaysPicks(
        activeBaby.id,
        ageInMonths,
        activeBaby.focus_preferences
      );
      applyExploreFilters(ageInMonths);
    }
  }, [activeBaby?.id]);

  // Update explore results when filters change
  useEffect(() => {
    if (activeBaby) {
      applyExploreFilters(ageInMonths);
    }
  }, [exploreFocusArea, exploreTags]);

  const handleRefresh = async () => {
    if (!activeBaby) return;

    const remaining = getRefreshesRemaining();
    if (remaining <= 0) {
      setShowPremiumGate(true);
      return;
    }

    setRefreshing(true);
    await refreshPicks(
      activeBaby.id,
      ageInMonths,
      activeBaby.focus_preferences
    );
    setRefreshing(false);
  };

  const handlePullRefresh = useCallback(async () => {
    if (!activeBaby) return;
    setRefreshing(true);
    await loadTodaysPicks(
      activeBaby.id,
      ageInMonths,
      activeBaby.focus_preferences
    );
    setRefreshing(false);
  }, [activeBaby?.id, ageInMonths]);

  const handleFocusAreaPress = (area: FocusArea) => {
    setExploreFocusArea(exploreFocusArea === area ? null : area);
  };

  const handleTagPress = (tag: string) => {
    const current = exploreTags;
    if (current.includes(tag)) {
      setExploreTags(current.filter((t) => t !== tag));
    } else {
      setExploreTags([...current, tag]);
    }
  };

  const refreshesRemaining = getRefreshesRemaining();

  if (!activeBaby) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activities</Text>
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/activities/saved')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="bookmark-outline" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Date Strip */}
        <DateStrip
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
        />

        {/* Prep Supply List */}
        {showSupplyList && (
          <View style={styles.section}>
            <PrepSupplyList
              ageInMonths={ageInMonths}
              onDismiss={() => setShowSupplyList(false)}
            />
          </View>
        )}

        {/* Today's Picks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Picks</Text>

          {todaysPicksLoading ? (
            <View style={styles.loadingContainer}>
              <LoadingScreen />
            </View>
          ) : todaysPicks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="sparkles-outline" size={48} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>
                No activities available yet. Check back soon!
              </Text>
            </View>
          ) : (
            todaysPicks.map((pick) => {
              const template = templateMap.get(pick.activity_template_id ?? '');
              if (!template) return null;
              return (
                <ActivityCard
                  key={pick.id}
                  template={template}
                  log={pick}
                  onToggleComplete={toggleCompletion}
                  onToggleSaved={toggleSaved}
                />
              );
            })
          )}

          {/* Refresh Button */}
          <TouchableOpacity
            onPress={handleRefresh}
            style={styles.refreshButton}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color={Colors.primary} />
            <Text style={styles.refreshText}>Refresh picks</Text>
            <Badge
              label={`${refreshesRemaining} left`}
              backgroundColor={
                refreshesRemaining > 0 ? Colors.primaryLight + '40' : Colors.disabled + '40'
              }
              color={refreshesRemaining > 0 ? Colors.primary : Colors.textTertiary}
            />
          </TouchableOpacity>
        </View>

        {/* Explore Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Explore</Text>

          {/* Focus Area Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {FOCUS_AREA_CONFIG.map((area) => (
              <Chip
                key={area.id}
                label={area.label}
                selected={exploreFocusArea === area.id}
                onPress={() => handleFocusAreaPress(area.id)}
                color={area.color}
              />
            ))}
          </ScrollView>

          {/* Tag Filters */}
          <View style={styles.tagRow}>
            {TAG_FILTERS.map((tag) => (
              <Chip
                key={tag.id}
                label={tag.label}
                selected={exploreTags.includes(tag.id)}
                onPress={() => handleTagPress(tag.id)}
              />
            ))}
          </View>

          {/* Filtered Results */}
          {exploreResults.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                No activities match these filters. Try adjusting your selection.
              </Text>
            </View>
          ) : (
            exploreResults.slice(0, 10).map((template) => (
              <ActivityCard
                key={template.id}
                template={template}
                showActions={false}
              />
            ))
          )}

          {exploreResults.length > 10 && (
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/activities/explore')}
              style={styles.viewAllButton}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>
                View all {exploreResults.length} activities
              </Text>
              <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
            </TouchableOpacity>
          )}

          {/* Create Custom Activity — Premium Gate */}
          <TouchableOpacity
            onPress={() => setShowPremiumGate(true)}
            style={styles.customActivityButton}
            activeOpacity={0.7}
          >
            <View style={styles.customActivityLeft}>
              <Ionicons name="add-circle-outline" size={22} color={Colors.textSecondary} />
              <Text style={styles.customActivityText}>Create Custom Activity</Text>
            </View>
            <View style={styles.lockContainer}>
              <Ionicons name="lock-closed" size={16} color={Colors.premium} />
              <Badge
                label="Premium"
                backgroundColor={Colors.premiumBackground}
                color={Colors.premium}
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Premium Gate Bottom Sheet */}
      <PremiumGate
        visible={showPremiumGate}
        onClose={() => setShowPremiumGate(false)}
        feature="Create Custom Activity"
        description="Design personalized activities tailored to your baby's unique interests and developmental needs."
        iconName="create-outline"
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
    paddingBottom: 8,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    ...Typography.h1,
    color: Colors.text,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 16,
    marginTop: 8,
  },
  loadingContainer: {
    height: 200,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    borderRadius: 16,
    marginTop: 4,
    backgroundColor: Colors.surface,
  },
  refreshText: {
    ...Typography.button,
    color: Colors.primary,
  },
  chipsRow: {
    paddingBottom: 8,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  viewAllText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  customActivityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    marginTop: 8,
  },
  customActivityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  customActivityText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  lockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
