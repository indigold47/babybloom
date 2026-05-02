import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Baby } from '@/types/database';
import { formatAge } from '@/lib/utils';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface BabySwitcherProps {
  babies: Baby[];
  activeBabyId: string | null;
  onSelect: (id: string) => void;
  onAddAnother: () => void;
}

export function BabySwitcher({
  babies,
  activeBabyId,
  onSelect,
  onAddAnother,
}: BabySwitcherProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {babies.map((baby) => {
        const selected = baby.id === activeBabyId;
        return (
          <TouchableOpacity
            key={baby.id}
            onPress={() => onSelect(baby.id)}
            activeOpacity={0.8}
            style={[styles.pill, selected && styles.pillSelected]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {baby.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.pillText}>
              <Text
                style={[styles.name, selected && styles.nameSelected]}
                numberOfLines={1}
              >
                {baby.name}
              </Text>
              <Text style={styles.age}>{formatAge(baby.date_of_birth)}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
      <TouchableOpacity
        onPress={onAddAnother}
        activeOpacity={0.8}
        style={styles.addPill}
      >
        <Ionicons name="add" size={22} color={Colors.primary} />
        <Text style={styles.addText}>Add child</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginRight: 8,
    minWidth: 140,
  },
  pillSelected: {
    backgroundColor: Colors.primary + '15',
    borderColor: Colors.primary,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary + '33',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  avatarText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.primary,
  },
  pillText: {
    flexShrink: 1,
  },
  name: {
    ...Typography.bodySmall,
    color: Colors.text,
    fontWeight: '700',
  },
  nameSelected: {
    color: Colors.primary,
  },
  age: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    gap: 4,
  },
  addText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
  },
});
