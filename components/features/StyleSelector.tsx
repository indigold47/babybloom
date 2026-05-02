import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MealPlanStyle } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface StyleSelectorProps {
  selected: MealPlanStyle;
  onSelect: (style: MealPlanStyle) => void;
}

interface StyleOption {
  value: MealPlanStyle;
  label: string;
  icon: string;
  description: string;
}

const OPTIONS: StyleOption[] = [
  {
    value: 'weekly',
    label: 'Daily Cooking',
    icon: '🍳',
    description: 'Fresh meals each day',
  },
  {
    value: 'batch',
    label: 'Batch Cook',
    icon: '🥘',
    description: 'Prep ahead, save time',
  },
];

export function StyleSelector({ selected, onSelect }: StyleSelectorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Cooking Style</Text>
      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const isSelected = selected === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[styles.option, isSelected && styles.optionSelected]}
              onPress={() => onSelect(option.value)}
              activeOpacity={0.7}
            >
              <Text style={styles.optionIcon}>{option.icon}</Text>
              <Text
                style={[
                  styles.optionLabel,
                  isSelected && styles.optionLabelSelected,
                ]}
              >
                {option.label}
              </Text>
              <Text style={styles.optionDescription}>
                {option.description}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    gap: 12,
  },
  option: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.borderLight,
  },
  optionSelected: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}08`,
  },
  optionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  optionLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  optionLabelSelected: {
    color: Colors.primary,
  },
  optionDescription: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
