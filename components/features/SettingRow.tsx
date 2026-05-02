import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface SettingRowProps {
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  destructive?: boolean;
}

export function SettingRow({
  icon,
  label,
  value,
  onPress,
  right,
  destructive = false,
}: SettingRowProps) {
  const Wrapper: React.ComponentType<any> = onPress ? TouchableOpacity : View;
  const color = destructive ? Colors.error : Colors.text;

  return (
    <Wrapper
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.row}
    >
      {icon && (
        <View style={styles.iconWrap}>
          <Ionicons
            name={icon}
            size={20}
            color={destructive ? Colors.error : Colors.textSecondary}
          />
        </View>
      )}
      <Text style={[styles.label, { color }]}>{label}</Text>
      <View style={styles.rightSlot}>
        {value && <Text style={styles.value}>{value}</Text>}
        {right}
        {onPress && !right && (
          <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
        )}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderLight,
  },
  iconWrap: {
    width: 28,
    alignItems: 'center',
    marginRight: 12,
  },
  label: {
    ...Typography.body,
    flex: 1,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  value: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
});
