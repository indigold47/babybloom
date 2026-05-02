import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { GroceryItem } from '@/types/database';
import { GroceryItemRow } from '@/components/features/GroceryItemRow';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface GrocerySectionProps {
  section: string;
  items: GroceryItem[];
  startIndex: number; // Global index offset for toggleGroceryItem
  onToggle: (globalIndex: number) => void;
}

export function GrocerySection({
  section,
  items,
  startIndex,
  onToggle,
}: GrocerySectionProps) {
  const [expanded, setExpanded] = useState(true);

  const checkedCount = items.filter((i) => i.checked).length;
  const totalCount = items.length;

  // Sort: unchecked first, then checked
  const sortedItems = [...items].sort((a, b) => {
    if (a.checked === b.checked) return 0;
    return a.checked ? 1 : -1;
  });

  // Map sorted items back to their original indices
  const sortedWithIndex = sortedItems.map((item) => {
    const originalIdx = items.indexOf(item);
    return { item, globalIndex: startIndex + originalIdx };
  });

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.expandIcon}>{expanded ? '▾' : '▸'}</Text>
          <Text style={styles.sectionName}>{section}</Text>
        </View>
        <Text style={styles.count}>
          {checkedCount}/{totalCount}
        </Text>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.items}>
          {sortedWithIndex.map(({ item, globalIndex }) => (
            <GroceryItemRow
              key={`${globalIndex}-${item.name}`}
              item={item}
              onToggle={() => onToggle(globalIndex)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandIcon: {
    fontSize: 14,
    color: Colors.textSecondary,
    width: 16,
  },
  sectionName: {
    ...Typography.h3,
    color: Colors.text,
    fontSize: 16,
  },
  count: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  items: {
    paddingLeft: 24,
  },
});
