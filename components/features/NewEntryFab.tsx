import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

interface NewEntryFabProps {
  babyName: string;
  onPickJournal: () => void;
  onPickLetter: () => void;
  onPickTemplate: () => void;
}

export function NewEntryFab({
  babyName,
  onPickJournal,
  onPickLetter,
  onPickTemplate,
}: NewEntryFabProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const handlePick = (handler: () => void) => {
    setSheetOpen(false);
    // Defer navigation until after the sheet dismisses
    setTimeout(handler, 200);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setSheetOpen(true)}
        activeOpacity={0.85}
        style={styles.fab}
      >
        <Ionicons name="add" size={28} color={Colors.textOnPrimary} />
      </TouchableOpacity>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <Text style={styles.sheetTitle}>New entry</Text>
        <View style={styles.options}>
          <Option
            icon="book-outline"
            title="Journal Entry"
            subtitle="Free-form thoughts and memories"
            onPress={() => handlePick(onPickJournal)}
          />
          <Option
            icon="mail-outline"
            title={`Letter to ${babyName}`}
            subtitle="A love note for them to read one day"
            onPress={() => handlePick(onPickLetter)}
          />
          <Option
            icon="list-outline"
            title="Use a Template"
            subtitle="Guided prompts with section headers"
            onPress={() => handlePick(onPickTemplate)}
          />
        </View>
      </BottomSheet>
    </>
  );
}

function Option({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.option} activeOpacity={0.7}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={22} color={Colors.primary} />
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  sheetTitle: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 16,
  },
  options: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
  },
  optionSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
