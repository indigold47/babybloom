import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { useMilestoneStore } from '@/stores/milestoneStore';
import { getCachedMilestoneTemplates } from '@/services/contentSync';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { LatestStatsCard } from '@/components/features/LatestStatsCard';
import { GrowthChart } from '@/components/features/GrowthChart';
import { GrowthLogItem } from '@/components/features/GrowthLogItem';
import { MilestoneChecklistItem } from '@/components/features/MilestoneChecklistItem';
import { MilestoneTimelineItem } from '@/components/features/MilestoneTimelineItem';
import {
  GrowthRecord,
  Milestone,
  MilestoneCategory,
  MilestoneTemplate,
} from '@/types/database';

type TopSegment = 'growth' | 'milestones';
type MilestoneSegment = 'checklist' | 'timeline';

const MILESTONE_CATEGORIES: {
  id: MilestoneCategory;
  label: string;
}[] = [
  { id: 'physical', label: 'Physical' },
  { id: 'language', label: 'Language' },
  { id: 'cognitive', label: 'Cognitive' },
  { id: 'social', label: 'Social' },
];

export default function MilestonesScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const {
    growthRecords,
    growthLoading,
    fetchGrowthRecords,
    deleteGrowthRecord,
    milestones,
    milestonesLoading,
    fetchMilestones,
    markTemplateAchieved,
    unmarkTemplateAchieved,
    isTemplateAchieved,
    deleteMilestone,
  } = useMilestoneStore();

  const [topSegment, setTopSegment] = useState<TopSegment>('growth');
  const [milestoneSegment, setMilestoneSegment] =
    useState<MilestoneSegment>('checklist');
  const [timelineFilter, setTimelineFilter] =
    useState<MilestoneCategory | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const units = activeBaby?.preferred_units ?? 'imperial';

  // Load data on mount / baby change
  useEffect(() => {
    if (!activeBaby) return;
    fetchGrowthRecords(activeBaby.id);
    fetchMilestones(activeBaby.id);
  }, [activeBaby?.id]);

  const handlePullRefresh = useCallback(async () => {
    if (!activeBaby) return;
    setRefreshing(true);
    await Promise.all([
      fetchGrowthRecords(activeBaby.id),
      fetchMilestones(activeBaby.id),
    ]);
    setRefreshing(false);
  }, [activeBaby?.id]);

  // Load templates from the MMKV cache once per render
  const templates = useMemo(() => getCachedMilestoneTemplates(), [activeBaby?.id]);

  // Group templates by category, sort each group by typical age
  const templatesByCategory = useMemo(() => {
    const grouped: Record<MilestoneCategory, MilestoneTemplate[]> = {
      physical: [],
      language: [],
      cognitive: [],
      social: [],
    };
    for (const t of templates) {
      const cat = t.category as MilestoneCategory;
      if (grouped[cat]) grouped[cat].push(t);
    }
    for (const cat of Object.keys(grouped) as MilestoneCategory[]) {
      grouped[cat].sort((a, b) => a.age_range_min_months - b.age_range_min_months);
    }
    return grouped;
  }, [templates]);

  // Timeline data: sort all milestones descending by date
  const timelineMilestones = useMemo(() => {
    const sorted = [...milestones].sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    });
    if (timelineFilter) {
      return sorted.filter((m) => m.category === timelineFilter);
    }
    return sorted;
  }, [milestones, timelineFilter]);

  if (!activeBaby) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Milestones & Growth</Text>
      </View>

      <View style={styles.topSegmentContainer}>
        <SegmentedControl<TopSegment>
          options={[
            { id: 'growth', label: 'Growth' },
            { id: 'milestones', label: 'Milestones' },
          ]}
          value={topSegment}
          onChange={setTopSegment}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {topSegment === 'growth' ? (
          <GrowthView
            records={growthRecords}
            loading={growthLoading}
            units={units}
            dateOfBirth={activeBaby.date_of_birth}
            onAddEntry={() => router.push('/(tabs)/milestones/add-growth')}
            onEditRecord={(r) =>
              router.push({
                pathname: '/(tabs)/milestones/add-growth',
                params: { id: r.id },
              })
            }
            onDeleteRecord={(r) => deleteGrowthRecord(r.id)}
          />
        ) : (
          <MilestonesView
            segment={milestoneSegment}
            onSegmentChange={setMilestoneSegment}
            templatesByCategory={templatesByCategory}
            loading={milestonesLoading}
            timelineMilestones={timelineMilestones}
            timelineFilter={timelineFilter}
            onTimelineFilterChange={setTimelineFilter}
            onAchieveTemplate={async (template, date, notes) => {
              await markTemplateAchieved(
                activeBaby.id,
                template.category as MilestoneCategory,
                template.id,
                template.title,
                date,
                notes
              );
            }}
            onUnachieveTemplate={async (template) => {
              await unmarkTemplateAchieved(activeBaby.id, template.id);
            }}
            onDeleteMilestone={(m) => deleteMilestone(m.id)}
            isTemplateAchieved={isTemplateAchieved}
            onAddCustom={(category) =>
              router.push({
                pathname: '/(tabs)/milestones/add-milestone',
                params: { category },
              })
            }
          />
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

// --------------------------------------------------------
// Growth sub-view
// --------------------------------------------------------

interface GrowthViewProps {
  records: GrowthRecord[];
  loading: boolean;
  units: 'imperial' | 'metric';
  dateOfBirth: string;
  onAddEntry: () => void;
  onEditRecord: (r: GrowthRecord) => void;
  onDeleteRecord: (r: GrowthRecord) => void;
}

function GrowthView({
  records,
  loading,
  units,
  dateOfBirth,
  onAddEntry,
  onEditRecord,
  onDeleteRecord,
}: GrowthViewProps) {
  const sortedDesc = useMemo(
    () => [...records].sort((a, b) => b.date.localeCompare(a.date)),
    [records]
  );

  return (
    <View style={styles.subView}>
      <LatestStatsCard records={records} units={units} />

      <Button
        title="+ Add Measurement"
        onPress={onAddEntry}
        variant="primary"
        style={styles.addButton}
      />

      <Text style={styles.sectionHeader}>Charts</Text>
      <GrowthChart
        records={records}
        metric="weight"
        units={units}
        dateOfBirth={dateOfBirth}
      />
      <GrowthChart
        records={records}
        metric="height"
        units={units}
        dateOfBirth={dateOfBirth}
      />

      <Text style={styles.sectionHeader}>Log</Text>
      {loading && records.length === 0 ? (
        <Text style={styles.emptyText}>Loading…</Text>
      ) : sortedDesc.length === 0 ? (
        <Text style={styles.emptyText}>
          No measurements yet. Add your first entry above.
        </Text>
      ) : (
        sortedDesc.map((record) => (
          <GrowthLogItem
            key={record.id}
            record={record}
            units={units}
            onEdit={onEditRecord}
            onDelete={onDeleteRecord}
          />
        ))
      )}
    </View>
  );
}

// --------------------------------------------------------
// Milestones sub-view (Checklist | Timeline)
// --------------------------------------------------------

interface MilestonesViewProps {
  segment: MilestoneSegment;
  onSegmentChange: (s: MilestoneSegment) => void;
  templatesByCategory: Record<MilestoneCategory, MilestoneTemplate[]>;
  loading: boolean;
  timelineMilestones: Milestone[];
  timelineFilter: MilestoneCategory | null;
  onTimelineFilterChange: (c: MilestoneCategory | null) => void;
  onAchieveTemplate: (
    template: MilestoneTemplate,
    date: string,
    notes: string | null
  ) => Promise<void>;
  onUnachieveTemplate: (template: MilestoneTemplate) => Promise<void>;
  onDeleteMilestone: (m: Milestone) => void;
  isTemplateAchieved: (templateId: string) => Milestone | undefined;
  onAddCustom: (category: MilestoneCategory) => void;
}

function MilestonesView({
  segment,
  onSegmentChange,
  templatesByCategory,
  loading,
  timelineMilestones,
  timelineFilter,
  onTimelineFilterChange,
  onAchieveTemplate,
  onUnachieveTemplate,
  onDeleteMilestone,
  isTemplateAchieved,
  onAddCustom,
}: MilestonesViewProps) {
  return (
    <View style={styles.subView}>
      <SegmentedControl<MilestoneSegment>
        options={[
          { id: 'checklist', label: 'Checklist' },
          { id: 'timeline', label: 'Timeline' },
        ]}
        value={segment}
        onChange={onSegmentChange}
        style={styles.innerSegment}
      />

      {segment === 'checklist' ? (
        <>
          {MILESTONE_CATEGORIES.map((cat) => {
            const list = templatesByCategory[cat.id];
            const color = Colors.milestone[cat.id];
            return (
              <View key={cat.id} style={styles.categorySection}>
                <View style={styles.categoryHeader}>
                  <View style={[styles.categoryDot, { backgroundColor: color }]} />
                  <Text style={styles.categoryHeaderText}>{cat.label}</Text>
                </View>

                {list.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No templates loaded for this category.
                  </Text>
                ) : (
                  list.map((template) => (
                    <MilestoneChecklistItem
                      key={template.id}
                      template={template}
                      achievedMilestone={isTemplateAchieved(template.id)}
                      categoryColor={color}
                      onAchieve={async (t, date, notes) => {
                        await onAchieveTemplate(t, date, notes);
                      }}
                      onUnachieve={async (t) => {
                        await onUnachieveTemplate(t);
                      }}
                    />
                  ))
                )}

                <TouchableOpacity
                  onPress={() => onAddCustom(cat.id)}
                  style={styles.addCustomButton}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={18} color={color} />
                  <Text style={[styles.addCustomText, { color }]}>
                    Add Custom Milestone
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      ) : (
        <>
          {/* Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Chip
              label="All"
              selected={timelineFilter === null}
              onPress={() => onTimelineFilterChange(null)}
            />
            {MILESTONE_CATEGORIES.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.label}
                selected={timelineFilter === cat.id}
                onPress={() =>
                  onTimelineFilterChange(
                    timelineFilter === cat.id ? null : cat.id
                  )
                }
                color={Colors.milestone[cat.id]}
              />
            ))}
          </ScrollView>

          {loading && timelineMilestones.length === 0 ? (
            <Text style={styles.emptyText}>Loading…</Text>
          ) : timelineMilestones.length === 0 ? (
            <Text style={styles.emptyText}>
              No milestones recorded yet. Start with the checklist or add a
              custom one.
            </Text>
          ) : (
            timelineMilestones.map((m, i) => (
              <MilestoneTimelineItem
                key={m.id}
                milestone={m}
                isFirst={i === 0}
                isLast={i === timelineMilestones.length - 1}
                onDelete={onDeleteMilestone}
              />
            ))
          )}
        </>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
  },
  headerTitle: {
    ...Typography.h1,
    color: Colors.text,
  },
  topSegmentContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  subView: {
    gap: 0,
  },
  addButton: {
    marginVertical: 16,
  },
  sectionHeader: {
    ...Typography.h3,
    color: Colors.text,
    marginTop: 16,
    marginBottom: 12,
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  innerSegment: {
    marginBottom: 16,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  categoryHeaderText: {
    ...Typography.h3,
    color: Colors.text,
  },
  addCustomButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: 12,
  },
  addCustomText: {
    ...Typography.bodySmall,
    fontWeight: '600',
  },
  chipsRow: {
    paddingBottom: 12,
  },
});
