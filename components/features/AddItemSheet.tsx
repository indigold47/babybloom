import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { GrocerySection } from '@/services/groceryAggregation';

const SECTIONS: GrocerySection[] = [
  'Produce',
  'Dairy',
  'Protein',
  'Grains & Bread',
  'Pantry',
  'Frozen',
  'Other',
];

interface AddItemSheetProps {
  visible: boolean;
  onAdd: (name: string, section: string) => void;
  onClose: () => void;
}

export function AddItemSheet({ visible, onAdd, onClose }: AddItemSheetProps) {
  const [name, setName] = useState('');
  const [selectedSection, setSelectedSection] = useState<GrocerySection>('Other');

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd(trimmed, selectedSection);
    setName('');
    setSelectedSection('Other');
    onClose();
  }

  function handleClose() {
    setName('');
    setSelectedSection('Other');
    onClose();
  }

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <Text style={styles.sheetTitle}>Add Item</Text>

      <View style={styles.content}>
        <Text style={styles.label}>Item Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g., Baby rice cereal"
          placeholderTextColor={Colors.textTertiary}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleAdd}
        />

        <Text style={styles.label}>Section</Text>
        <View style={styles.sectionGrid}>
          {SECTIONS.map((section) => (
            <Button
              key={section}
              title={section}
              variant={selectedSection === section ? 'primary' : 'outline'}
              size="small"
              onPress={() => setSelectedSection(section)}
              style={styles.sectionButton}
            />
          ))}
        </View>

        <Button
          title="Add to List"
          onPress={handleAdd}
          disabled={!name.trim()}
          style={styles.addButton}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 16,
  },
  content: {
    paddingBottom: 8,
  },
  label: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  input: {
    ...Typography.body,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.text,
    marginBottom: 20,
  },
  sectionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  sectionButton: {
    marginBottom: 0,
  },
  addButton: {
    marginTop: 8,
  },
});
