import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Baby } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { formatAge } from '@/lib/utils';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface ActiveBabyCardProps {
  baby: Baby;
  onEdit: () => void;
}

export function ActiveBabyCard({ baby, onEdit }: ActiveBabyCardProps) {
  return (
    <Card style={styles.card} accentColor={Colors.primary}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {baby.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{baby.name}</Text>
          <Text style={styles.age}>{formatAge(baby.date_of_birth)}</Text>
          {baby.feeding_approach && (
            <Text style={styles.detail}>
              {feedingLabel(baby.feeding_approach)}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={onEdit} hitSlop={10} style={styles.editBtn}>
          <Ionicons name="pencil" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

function feedingLabel(approach: 'blw' | 'puree' | 'combo'): string {
  switch (approach) {
    case 'blw':
      return 'Baby-led weaning';
    case 'puree':
      return 'Purees';
    case 'combo':
      return 'Mixed feeding';
  }
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary + '22',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    ...Typography.h1,
    color: Colors.primary,
  },
  info: {
    flex: 1,
  },
  name: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 2,
  },
  age: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  detail: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
