import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { GroceryItem } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface GroceryItemRowProps {
  item: GroceryItem;
  onToggle: () => void;
}

export function GroceryItemRow({ item, onToggle }: GroceryItemRowProps) {
  const amountText = item.amount && item.unit
    ? `${item.amount} ${item.unit}`
    : item.amount
    ? `${item.amount}`
    : '';

  return (
    <TouchableOpacity
      style={[styles.container, item.checked && styles.containerChecked]}
      onPress={onToggle}
      activeOpacity={0.7}
    >
      <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
        {item.checked && <Text style={styles.checkmark}>✓</Text>}
      </View>
      <View style={styles.content}>
        <Text
          style={[styles.name, item.checked && styles.nameChecked]}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        {amountText ? (
          <Text style={[styles.amount, item.checked && styles.amountChecked]}>
            {amountText}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 12,
  },
  containerChecked: {
    opacity: 0.5,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  checkmark: {
    color: Colors.textOnPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  nameChecked: {
    textDecorationLine: 'line-through',
    color: Colors.textTertiary,
  },
  amount: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginLeft: 8,
  },
  amountChecked: {
    color: Colors.textTertiary,
  },
});
