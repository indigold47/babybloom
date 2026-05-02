import React, { useState, useEffect } from 'react';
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
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useBabyStore } from '@/stores/babyStore';
import { useMilestoneStore } from '@/stores/milestoneStore';
import { lbToKg, inToCm, kgToLb, cmToIn } from '@/lib/utils';

type UnitMode = 'imperial' | 'metric';

function parseNumberInput(value: string): number | null {
  if (value.trim() === '') return null;
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export default function AddGrowthScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { activeBaby } = useBabyStore();
  const {
    growthRecords,
    addGrowthRecord,
    updateGrowthRecord,
  } = useMilestoneStore();

  const isEditing = !!id;
  const editingRecord = growthRecords.find((r) => r.id === id);

  // User's baby preference sets the initial unit mode
  const [unitMode, setUnitMode] = useState<UnitMode>(
    activeBaby?.preferred_units ?? 'imperial'
  );

  const [date, setDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [headCirc, setHeadCirc] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Pre-fill form if editing
  useEffect(() => {
    if (!editingRecord) return;
    setDate(new Date(editingRecord.date));
    if (editingRecord.weight_kg !== null) {
      const kg = Number(editingRecord.weight_kg);
      setWeight(
        unitMode === 'metric' ? String(kg) : String(kgToLb(kg))
      );
    }
    if (editingRecord.height_cm !== null) {
      const cm = Number(editingRecord.height_cm);
      setHeight(
        unitMode === 'metric' ? String(cm) : String(cmToIn(cm))
      );
    }
    if (editingRecord.head_circ_cm !== null) {
      const cm = Number(editingRecord.head_circ_cm);
      setHeadCirc(
        unitMode === 'metric' ? String(cm) : String(cmToIn(cm))
      );
    }
    setNotes(editingRecord.notes ?? '');
  }, [editingRecord?.id]);

  // When unit mode toggles, convert the field values so the user sees the
  // same measurement in the new unit.
  const handleUnitChange = (next: UnitMode) => {
    if (next === unitMode) return;

    const convert = (value: string, kind: 'weight' | 'length'): string => {
      const n = parseNumberInput(value);
      if (n === null) return value;
      if (kind === 'weight') {
        return next === 'metric'
          ? String(lbToKg(n))
          : String(kgToLb(n));
      }
      return next === 'metric' ? String(inToCm(n)) : String(cmToIn(n));
    };

    setWeight(convert(weight, 'weight'));
    setHeight(convert(height, 'length'));
    setHeadCirc(convert(headCirc, 'length'));
    setUnitMode(next);
  };

  const handleSave = async () => {
    if (!activeBaby) return;

    const w = parseNumberInput(weight);
    const h = parseNumberInput(height);
    const hc = parseNumberInput(headCirc);

    if (w === null && h === null && hc === null) {
      Alert.alert(
        'Missing values',
        'Please enter at least one measurement.'
      );
      return;
    }

    // Convert to canonical metric for storage
    const weight_kg = w !== null ? (unitMode === 'metric' ? w : lbToKg(w)) : null;
    const height_cm = h !== null ? (unitMode === 'metric' ? h : inToCm(h)) : null;
    const head_circ_cm =
      hc !== null ? (unitMode === 'metric' ? hc : inToCm(hc)) : null;

    setSaving(true);

    if (isEditing && editingRecord) {
      const { error } = await updateGrowthRecord(editingRecord.id, {
        date: format(date, 'yyyy-MM-dd'),
        weight_kg,
        height_cm,
        head_circ_cm,
        notes: notes.trim() || null,
      });
      setSaving(false);
      if (error) {
        Alert.alert('Save failed', error);
        return;
      }
    } else {
      const { error } = await addGrowthRecord({
        baby_id: activeBaby.id,
        date: format(date, 'yyyy-MM-dd'),
        weight_kg,
        height_cm,
        head_circ_cm,
        notes: notes.trim() || null,
      });
      setSaving(false);
      if (error) {
        Alert.alert('Save failed', error);
        return;
      }
    }

    router.back();
  };

  const weightUnit = unitMode === 'metric' ? 'kg' : 'lb';
  const lengthUnit = unitMode === 'metric' ? 'cm' : 'in';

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
        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Entry' : 'Add Measurement'}
        </Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Unit toggle */}
        <SegmentedControl
          options={[
            { id: 'imperial', label: 'Imperial (lb/in)' },
            { id: 'metric', label: 'Metric (kg/cm)' },
          ]}
          value={unitMode}
          onChange={handleUnitChange}
          style={styles.unitToggle}
        />

        {/* Date */}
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

        {/* Measurements */}
        <Input
          label={`Weight (${weightUnit})`}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <Input
          label={`Height (${lengthUnit})`}
          value={height}
          onChangeText={setHeight}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <Input
          label={`Head circumference (${lengthUnit})`}
          value={headCirc}
          onChangeText={setHeadCirc}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <Input
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Growth spurt, pediatrician visit, etc."
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />

        <Button
          title={isEditing ? 'Save Changes' : 'Add Entry'}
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
  unitToggle: {
    marginBottom: 24,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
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
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    marginTop: 12,
  },
});
