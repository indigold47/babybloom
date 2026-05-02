import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useActivityStore } from '@/stores/activityStore';
import { getAgeInMonths } from '@/lib/utils';
import { ActivityCard } from '@/components/features/ActivityCard';
import { Chip } from '@/components/ui/Chip';
import { ActivityTemplate, FocusArea } from '@/types/database';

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

export default function ExploreScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    exploreFocusArea,
    exploreTags,
    exploreResults,
    setExploreFocusArea,
    setExploreTags,
    applyExploreFilters,
  } = useActivityStore();

  const ageInMonths = activeBaby ? getAgeInMonths(activeBaby.date_of_birth) : 0;

  useEffect(() => {
    applyExploreFilters(ageInMonths);
  }, [exploreFocusArea, exploreTags]);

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

  const renderItem = ({ item }: { item: ActivityTemplate }) => (
    <ActivityCard
      template={item}
      showActions={false}
    />
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Explore Activities</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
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

        <Text style={styles.resultCount}>
          {exploreResults.length} activit{exploreResults.length === 1 ? 'y' : 'ies'} found
        </Text>
      </View>

      {/* Results */}
      {exploreResults.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.emptyText}>
            No activities match these filters. Try adjusting your selection.
          </Text>
        </View>
      ) : (
        <FlatList
          data={exploreResults}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  filtersContainer: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  chipsRow: {
    paddingBottom: 8,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  resultCount: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginBottom: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
