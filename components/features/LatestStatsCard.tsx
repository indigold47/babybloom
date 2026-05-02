import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrowthRecord } from '@/types/database';
import { displayWeight, displayHeight } from '@/lib/utils';

interface LatestStatsCardProps {
  records: GrowthRecord[];
  units: 'imperial' | 'metric';
}

/**
 * Show the most recent non-null measurement for each metric, independently.
 * A parent may log weight at one visit and height at another — we surface
 * the latest value for each regardless of whether it was in the same record.
 */
function getLatest(records: GrowthRecord[], field: 'weight_kg' | 'height_cm' | 'head_circ_cm'):
  | { value: number; date: string }
  | null {
  // records are sorted ascending by date in the store; walk backward
  for (let i = records.length - 1; i >= 0; i--) {
    const v = records[i][field];
    if (v !== null && v !== undefined) {
      return { value: Number(v), date: records[i].date };
    }
  }
  return null;
}

export function LatestStatsCard({ records, units }: LatestStatsCardProps) {
  const weight = getLatest(records, 'weight_kg');
  const height = getLatest(records, 'height_cm');
  const headCirc = getLatest(records, 'head_circ_cm');

  if (!weight && !height && !headCirc) {
    return (
      <Card style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No measurements yet</Text>
        <Text style={styles.emptyBody}>
          Add your first entry to start tracking growth.
        </Text>
      </Card>
    );
  }

  return (
    <Card>
      <Text style={styles.header}>Latest Measurements</Text>
      <View style={styles.grid}>
        <StatCell
          label="Weight"
          value={weight ? displayWeight(weight.value, units) : '—'}
          date={weight?.date}
        />
        <StatCell
          label="Height"
          value={height ? displayHeight(height.value, units) : '—'}
          date={height?.date}
        />
        <StatCell
          label="Head"
          value={headCirc ? displayHeight(headCirc.value, units) : '—'}
          date={headCirc?.date}
        />
      </View>
    </Card>
  );
}

function StatCell({
  label,
  value,
  date,
}: {
  label: string;
  value: string;
  date?: string;
}) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellValue}>{value}</Text>
      {date && (
        <Text style={styles.cellDate}>{format(new Date(date), 'MMM d')}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    alignItems: 'center',
    padding: 24,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 4,
  },
  emptyBody: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  header: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  cellLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  cellValue: {
    ...Typography.h2,
    color: Colors.text,
  },
  cellDate: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginTop: 4,
  },
});
