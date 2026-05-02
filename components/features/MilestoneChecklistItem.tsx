import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { MilestoneTemplate, Milestone } from '@/types/database';

interface MilestoneChecklistItemProps {
  template: MilestoneTemplate;
  achievedMilestone: Milestone | undefined;
  categoryColor: string;
  onAchieve: (
    template: MilestoneTemplate,
    date: string,
    notes: string | null
  ) => Promise<void>;
  onUnachieve: (template: MilestoneTemplate) => Promise<void>;
}

function formatAgeRange(min: number, max: number): string {
  if (max <= 24) {
    return `${min}–${max} months`;
  }
  if (min >= 24) {
    return `${Math.floor(min / 12)}–${Math.floor(max / 12)} years`;
  }
  return `${min} months – ${Math.floor(max / 12)} years`;
}

export function MilestoneChecklistItem({
  template,
  achievedMilestone,
  categoryColor,
  onAchieve,
  onUnachieve,
}: MilestoneChecklistItemProps) {
  const achieved = !!achievedMilestone;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePress = async () => {
    if (achieved) {
      // Unmark immediately — no confirmation needed; it's reversible
      await onUnachieve(template);
    } else {
      setDate(new Date());
      setNotes('');
      setSheetVisible(true);
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    await onAchieve(template, format(date, 'yyyy-MM-dd'), notes.trim() || null);
    setSaving(false);
    setSheetVisible(false);
  };

  return (
    <>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.7}
        style={[
          styles.container,
          achieved && { backgroundColor: categoryColor + '12' },
        ]}
      >
        <View
          style={[
            styles.checkbox,
            { borderColor: categoryColor },
            achieved && { backgroundColor: categoryColor },
          ]}
        >
          {achieved && (
            <Ionicons name="checkmark" size={16} color={Colors.surface} />
          )}
        </View>

        <View style={styles.content}>
          <Text
            style={[styles.title, achieved && styles.titleAchieved]}
            numberOfLines={2}
          >
            {template.title}
          </Text>
          <Text style={styles.age}>
            {formatAgeRange(template.age_range_min_months, template.age_range_max_months)}
          </Text>
          {achieved && achievedMilestone?.date && (
            <Text style={[styles.achievedOn, { color: categoryColor }]}>
              ✓ {format(new Date(achievedMilestone.date), 'MMM d, yyyy')}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      <BottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
      >
        <Text style={styles.sheetTitle}>Mark as achieved</Text>
        <Text style={styles.sheetSubtitle}>{template.title}</Text>

        <Text style={styles.sheetLabel}>When?</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateText}>{format(date, 'MMMM d, yyyy')}</Text>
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
          placeholder="First time, where it happened…"
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />

        <Button
          title="Save"
          onPress={handleConfirm}
          loading={saving}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  content: {
    flex: 1,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '500',
  },
  titleAchieved: {
    color: Colors.textSecondary,
  },
  age: {
    ...Typography.caption,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  achievedOn: {
    ...Typography.caption,
    fontWeight: '600',
    marginTop: 4,
  },
  sheetTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 4,
  },
  sheetSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  sheetLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.background,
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
    minHeight: 70,
    textAlignVertical: 'top',
  },
});
