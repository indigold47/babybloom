import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { storage } from '@/lib/mmkv';

export default function BabyProfileScreen() {
  const [name, setName] = useState('');
  const [dob, setDob] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleDateChange = (_event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (date) setDob(date);
  };

  const handleNext = () => {
    if (!name.trim()) {
      setError('Please enter your baby\'s name');
      return;
    }
    if (!dob) {
      setError('Please select your baby\'s date of birth');
      return;
    }
    if (dob > new Date()) {
      setError('Date of birth cannot be in the future');
      return;
    }
    setError('');
    storage.set('onboarding_name', name.trim());
    storage.set('onboarding_dob', dob.toISOString().split('T')[0]);
    router.push('/(onboarding)/dietary-info');
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.progress}>
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>

      <Text style={styles.title}>Tell us about your little one</Text>
      <Text style={styles.subtitle}>
        We'll personalize activities and meals based on your baby's age
      </Text>

      <Input
        label="Baby's Name"
        value={name}
        onChangeText={setName}
        placeholder="Enter your baby's name"
        autoCapitalize="words"
      />

      <Text style={styles.label}>Date of Birth</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={dob ?? new Date()}
          mode="date"
          display="spinner"
          maximumDate={new Date()}
          minimumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 4))}
          onChange={handleDateChange}
          style={styles.datePicker}
        />
      ) : (
        <>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={styles.dateButton}
          >
            <Text style={dob ? styles.dateText : styles.datePlaceholder}>
              {dob ? formatDate(dob) : 'Select date of birth'}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={dob ?? new Date()}
              mode="date"
              display="default"
              maximumDate={new Date()}
              minimumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 4))}
              onChange={handleDateChange}
            />
          )}
        </>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Next" onPress={handleNext} style={styles.button} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  progress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 32,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  datePicker: {
    height: 150,
    marginBottom: 16,
  },
  dateButton: {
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
  datePlaceholder: {
    ...Typography.body,
    color: Colors.textTertiary,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 16,
  },
});
