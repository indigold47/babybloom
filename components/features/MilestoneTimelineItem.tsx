import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Milestone, MilestoneCategory } from '@/types/database';

interface MilestoneTimelineItemProps {
  milestone: Milestone;
  isFirst: boolean;
  isLast: boolean;
  onDelete: (milestone: Milestone) => void;
}

function categoryColor(category: MilestoneCategory): string {
  return Colors.milestone[category];
}

function categoryLabel(category: MilestoneCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export function MilestoneTimelineItem({
  milestone,
  isFirst,
  isLast,
  onDelete,
}: MilestoneTimelineItemProps) {
  const color = categoryColor(milestone.category);

  const handleLongPress = () => {
    Alert.alert('Delete milestone?', `"${milestone.title}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onDelete(milestone),
      },
    ]);
  };

  return (
    <TouchableOpacity
      onLongPress={handleLongPress}
      activeOpacity={0.8}
      style={styles.row}
    >
      {/* Left rail with dot + line */}
      <View style={styles.rail}>
        <View style={[styles.line, isFirst && { top: 18 }]} />
        {isLast && <View style={[styles.line, styles.lineHide]} />}
        <View style={[styles.dot, { backgroundColor: color }]} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {milestone.date && (
          <Text style={styles.date}>
            {format(new Date(milestone.date), 'MMM d, yyyy')}
          </Text>
        )}
        <View style={[styles.categoryChip, { backgroundColor: color + '20' }]}>
          <Text style={[styles.categoryText, { color }]}>
            {categoryLabel(milestone.category)}
          </Text>
        </View>
        <Text style={styles.title}>{milestone.title}</Text>
        {milestone.notes && (
          <Text style={styles.notes} numberOfLines={3}>
            {milestone.notes}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingLeft: 4,
  },
  rail: {
    width: 28,
    alignItems: 'center',
    position: 'relative',
  },
  line: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.borderLight,
  },
  lineHide: {
    bottom: '50%',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 14,
    borderWidth: 3,
    borderColor: Colors.background,
    zIndex: 1,
  },
  content: {
    flex: 1,
    paddingBottom: 16,
    paddingLeft: 8,
  },
  date: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  categoryChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 6,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    fontSize: 10,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  notes: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
});
