import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  color?: string;
  style?: ViewStyle;
}

export function Chip({
  label,
  selected = false,
  onPress,
  color = Colors.primary,
  style,
}: ChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[
        styles.chip,
        selected && { backgroundColor: color, borderColor: color },
        !selected && styles.chipUnselected,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          selected && styles.labelSelected,
          !selected && { color: Colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    marginRight: 8,
    marginBottom: 8,
  },
  chipUnselected: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  label: {
    ...Typography.caption,
    fontWeight: '600',
  },
  labelSelected: {
    color: Colors.textOnPrimary,
  },
});
