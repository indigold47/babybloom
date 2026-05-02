import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useBabyStore } from '@/stores/babyStore';
import { useMilestoneStore } from '@/stores/milestoneStore';
import { MilestoneCategory } from '@/types/database';

const CATEGORIES: { id: MilestoneCategory; label: string }[] = [
  { id: 'physical', label: 'Physical' },
  { id: 'language', label: 'Language' },
  { id: 'cognitive', label: 'Cognitive' },
  { id: 'social', label: 'Social' },
];

export default function AddMilestoneScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const { addMilestone } = useMilestoneStore();
  const { category: initialCategory } = useLocalSearchParams<{
    category?: MilestoneCategory;
  }>();

  const [category, setCategory] = useState<MilestoneCategory>(
    initialCategory ?? 'physical'
  );
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!activeBaby) return;
    if (title.trim().length < 2) {
      Alert.alert('Missing title', 'Please enter a milestone title.');
      return;
    }

    setSaving(true);
    const { error } = await addMilestone({
      baby_id: activeBaby.id,
      date: format(date, 'yyyy-MM-dd'),
      category,
      title: title.trim(),
      notes: notes.trim() || null,
      photo_url: null,
      is_suggested: false,
      suggested_template_id: null,
    });
    setSaving(false);

    if (error) {
      Alert.alert('Save failed', error);
      return;
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom Milestone</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((c) => {
            const selected = category === c.id;
            const color = Colors.milestone[c.id];
            return (
              <TouchableOpacity
                key={c.id}
                onPress={() => setCategory(c.id)}
                activeOpacity={0.7}
                style={[
                  styles.categoryButton,
                  selected && { backgroundColor: color + '20', borderColor: color },
                ]}
              >
                <View style={[styles.categoryDot, { backgroundColor: color }]} />
                <Text
                  style={[
                    styles.categoryText,
                    selected && { color, fontWeight: '700' },
                  ]}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Input
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="First steps, waved goodbye, etc."
        />

        <Text style={styles.label}>Date</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateText}>
            {format(date, 'MMMM d, yyyy')}
          </Text>
          <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            maximumDate={new Date()}
            onChange={(_event, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        )}

        <Input
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Details, feelings, context…"
          multiline
          numberOfLines={4}
          style={styles.notesInput}
        />

        <Button
          title="Save Milestone"
          onPress={handleSave}
          loading={saving}
          style={styles.saveButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  dateText: {
    ...Typography.body,
    color: Colors.text,
  },
  notesInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    marginTop: 12,
  },
});
