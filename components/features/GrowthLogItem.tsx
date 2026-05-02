import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrowthRecord } from '@/types/database';
import { displayWeight, displayHeight } from '@/lib/utils';

interface GrowthLogItemProps {
  record: GrowthRecord;
  units: 'imperial' | 'metric';
  onEdit: (record: GrowthRecord) => void;
  onDelete: (record: GrowthRecord) => void;
}

export function GrowthLogItem({
  record,
  units,
  onEdit,
  onDelete,
}: GrowthLogItemProps) {
  const handleLongPress = () => {
    Alert.alert(
      'Delete Entry?',
      `This will remove the measurement from ${format(
        new Date(record.date),
        'MMM d, yyyy'
      )}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(record),
        },
      ]
    );
  };

  const parts: string[] = [];
  if (record.weight_kg !== null) {
    parts.push(displayWeight(Number(record.weight_kg), units));
  }
  if (record.height_cm !== null) {
    parts.push(displayHeight(Number(record.height_cm), units));
  }
  if (record.head_circ_cm !== null) {
    parts.push(`head ${displayHeight(Number(record.head_circ_cm), units)}`);
  }

  return (
    <TouchableOpacity
      onPress={() => onEdit(record)}
      onLongPress={handleLongPress}
      activeOpacity={0.7}
      style={styles.container}
    >
      <View style={styles.dateColumn}>
        <Text style={styles.dateDay}>
          {format(new Date(record.date), 'd')}
        </Text>
        <Text style={styles.dateMonth}>
          {format(new Date(record.date), 'MMM').toUpperCase()}
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.values}>{parts.join(' · ') || 'No values'}</Text>
        {record.notes && (
          <Text style={styles.notes} numberOfLines={1}>
            {record.notes}
          </Text>
        )}
      </View>

      <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dateColumn: {
    width: 44,
    alignItems: 'center',
    marginRight: 12,
  },
  dateDay: {
    ...Typography.h3,
    color: Colors.text,
    lineHeight: 22,
  },
  dateMonth: {
    ...Typography.caption,
    color: Colors.textTertiary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  values: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '500',
  },
  notes: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
