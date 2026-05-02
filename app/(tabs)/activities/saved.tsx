import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useActivityStore } from '@/stores/activityStore';
import { ActivityCard } from '@/components/features/ActivityCard';
import { Button } from '@/components/ui/Button';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { ActivityLog } from '@/types/database';

export default function SavedActivitiesScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    savedActivities,
    savedLoading,
    templateMap,
    loadSavedActivities,
    toggleSaved,
    addToToday,
    buildTemplateMap,
  } = useActivityStore();

  useEffect(() => {
    if (activeBaby) {
      buildTemplateMap();
      loadSavedActivities(activeBaby.id);
    }
  }, [activeBaby?.id]);

  const handleAddToToday = (templateId: string) => {
    if (activeBaby) {
      addToToday(activeBaby.id, templateId);
    }
  };

  const renderItem = ({ item }: { item: ActivityLog }) => {
    const template = templateMap.get(item.activity_template_id ?? '');
    if (!template) return null;

    return (
      <View style={styles.cardContainer}>
        <ActivityCard
          template={template}
          log={item}
          onToggleSaved={toggleSaved}
          showActions={true}
        />
        <TouchableOpacity
          onPress={() => handleAddToToday(template.id)}
          style={styles.addButton}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
          <Text style={styles.addButtonText}>Add to Today</Text>
        </TouchableOpacity>
      </View>
    );
  };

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
        <Text style={styles.headerTitle}>Saved Activities</Text>
        <View style={{ width: 24 }} />
      </View>

      {savedLoading ? (
        <LoadingScreen />
      ) : savedActivities.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="bookmark-outline" size={64} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>No saved activities yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the bookmark icon on any activity to save it for later.
          </Text>
          <Button
            title="Back to Activities"
            onPress={() => router.back()}
            variant="outline"
            style={styles.emptyButton}
          />
        </View>
      ) : (
        <FlatList
          data={savedActivities}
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
    paddingBottom: 16,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  cardContainer: {
    marginBottom: 4,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: -4,
    marginBottom: 12,
  },
  addButtonText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginTop: 8,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 16,
  },
});
