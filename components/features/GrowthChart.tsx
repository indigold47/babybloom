import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import {
  VictoryChart,
  VictoryLine,
  VictoryAxis,
  VictoryScatter,
  VictoryTheme,
} from 'victory-native';
import { differenceInMonths } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrowthRecord } from '@/types/database';
import { kgToLb, cmToIn } from '@/lib/utils';

interface GrowthChartProps {
  records: GrowthRecord[];
  metric: 'weight' | 'height';
  units: 'imperial' | 'metric';
  dateOfBirth: string;
}

interface DataPoint {
  x: number; // age in months
  y: number; // measurement in display unit
}

export function GrowthChart({
  records,
  metric,
  units,
  dateOfBirth,
}: GrowthChartProps) {
  const points: DataPoint[] = useMemo(() => {
    const field = metric === 'weight' ? 'weight_kg' : 'height_cm';
    const dob = new Date(dateOfBirth);

    return records
      .filter((r) => r[field] !== null && r[field] !== undefined)
      .map((r) => {
        const ageMonths = differenceInMonths(new Date(r.date), dob);
        let value = Number(r[field]);
        if (units === 'imperial') {
          value = metric === 'weight' ? kgToLb(value) : cmToIn(value);
        }
        return { x: Math.max(0, ageMonths), y: value };
      })
      .sort((a, b) => a.x - b.x);
  }, [records, metric, units, dateOfBirth]);

  const unitLabel =
    metric === 'weight'
      ? units === 'metric'
        ? 'kg'
        : 'lb'
      : units === 'metric'
      ? 'cm'
      : 'in';

  const title = metric === 'weight' ? 'Weight' : 'Height';

  if (points.length < 2) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>{title}</Text>
        <Text style={styles.emptyText}>
          Add one more measurement to see your growth chart
        </Text>
      </View>
    );
  }

  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 40; // account for section padding (20 each side)

  const accent =
    metric === 'weight' ? Colors.focusArea.gross_motor : Colors.focusArea.language;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.unit}>({unitLabel})</Text>
      </View>

      <VictoryChart
        theme={VictoryTheme.material}
        width={chartWidth}
        height={220}
        padding={{ top: 20, bottom: 40, left: 50, right: 20 }}
        domainPadding={{ y: 10 }}
      >
        <VictoryAxis
          label="Age (months)"
          style={{
            axisLabel: { padding: 28, fontSize: 11, fill: Colors.textSecondary },
            tickLabels: { fontSize: 10, fill: Colors.textSecondary },
            grid: { stroke: Colors.borderLight, strokeDasharray: '0' },
          }}
        />
        <VictoryAxis
          dependentAxis
          style={{
            tickLabels: { fontSize: 10, fill: Colors.textSecondary },
            grid: { stroke: Colors.borderLight, strokeDasharray: '0' },
          }}
        />
        <VictoryLine
          data={points}
          style={{
            data: { stroke: accent, strokeWidth: 3 },
          }}
          interpolation="monotoneX"
        />
        <VictoryScatter
          data={points}
          size={4}
          style={{
            data: { fill: accent, stroke: Colors.surface, strokeWidth: 2 },
          }}
        />
      </VictoryChart>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginBottom: 4,
    paddingHorizontal: 8,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  unit: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
