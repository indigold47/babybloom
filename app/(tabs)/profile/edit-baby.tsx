import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useBabyStore } from '@/stores/babyStore';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

type FeedingApproach = 'blw' | 'puree' | 'combo';

const FEEDING_OPTIONS: Array<{ key: FeedingApproach; label: string }> = [
  { key: 'blw', label: 'Baby-led weaning' },
  { key: 'puree', label: 'Purees' },
  { key: 'combo', label: 'Combo' },
];

const COMMON_ALLERGIES = [
  'Dairy',
  'Eggs',
  'Peanuts',
  'Tree nuts',
  'Soy',
  'Wheat',
  'Fish',
  'Shellfish',
  'Sesame',
];

export default function EditBabyScreen() {
  const router = useRouter();
  const { activeBaby, updateBaby, deleteBaby, babies } = useBabyStore();

  const [name, setName] = useState(activeBaby?.name ?? '');
  const [dob, setDob] = useState<Date>(
    activeBaby ? new Date(activeBaby.date_of_birth + 'T00:00:00') : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [feedingApproach, setFeedingApproach] = useState<FeedingApproach | null>(
    (activeBaby?.feeding_approach as FeedingApproach | null) ?? null
  );
  const [allergies, setAllergies] = useState<string[]>(activeBaby?.allergies ?? []);
  const [saving, setSaving] = useState(false);

  if (!activeBaby) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>No baby profile loaded.</Text>
      </View>
    );
  }

  const toggleAllergy = (a: string) => {
    setAllergies((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  const handleSave = async () => {
    if (name.trim().length === 0) {
      Alert.alert('Missing name', "Please enter your baby's name.");
      return;
    }
    setSaving(true);
    const { error } = await updateBaby(activeBaby.id, {
      name: name.trim(),
      date_of_birth: format(dob, 'yyyy-MM-dd'),
      feeding_approach: feedingApproach,
      allergies,
    });
    setSaving(false);
    if (error) {
      Alert.alert('Save failed', error);
      return;
    }
    router.back();
  };

  const handleDelete = () => {
    if (babies.length <= 1) {
      Alert.alert(
        'Cannot remove',
        'You need at least one baby profile. Add another child first.'
      );
      return;
    }
    Alert.alert(
      `Remove ${activeBaby.name}?`,
      'This permanently deletes the baby profile and all related data (growth, milestones, journal entries, meal plans). This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteBaby(activeBaby.id);
            if (error) {
              Alert.alert('Delete failed', error);
              return;
            }
            router.back();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>NAME</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Baby's name"
          placeholderTextColor={Colors.textTertiary}
          returnKeyType="done"
        />

        <Text style={styles.sectionLabel}>DATE OF BIRTH</Text>
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={styles.datePickerButton}
        >
          <Text style={styles.inputText}>{format(dob, 'MMMM d, yyyy')}</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={dob}
            mode="date"
            maximumDate={new Date()}
            onChange={(_, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDob(selected);
            }}
          />
        )}

        <Text style={styles.sectionLabel}>FEEDING APPROACH</Text>
        <View style={styles.chipRow}>
          {FEEDING_OPTIONS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              selected={feedingApproach === f.key}
              onPress={() =>
                setFeedingApproach(feedingApproach === f.key ? null : f.key)
              }
            />
          ))}
        </View>

        <Text style={styles.sectionLabel}>ALLERGIES</Text>
        <View style={styles.chipRow}>
          {COMMON_ALLERGIES.map((a) => (
            <Chip
              key={a}
              label={a}
              selected={allergies.includes(a)}
              onPress={() => toggleAllergy(a)}
            />
          ))}
        </View>

        <TouchableOpacity onPress={handleDelete} style={styles.deleteRow}>
          <Ionicons name="trash-outline" size={18} color={Colors.error} />
          <Text style={styles.deleteText}>Remove this baby</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={saving ? 'Saving...' : 'Save Changes'}
          onPress={handleSave}
          variant="primary"
          disabled={saving}
        />
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  empty: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 48,
  },
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    ...Typography.body,
    color: Colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  datePickerButton: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: 'center' as const,
  },
  inputText: {
    ...Typography.body,
    color: Colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 32,
    paddingVertical: 12,
  },
  deleteText: {
    ...Typography.body,
    color: Colors.error,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
});
