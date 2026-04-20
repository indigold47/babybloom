import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { syncContentLibrary } from '@/services/contentSync';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { storage } from '@/lib/mmkv';
import { FocusArea } from '@/types/database';

const FOCUS_AREAS: { id: FocusArea; label: string; emoji: string }[] = [
  { id: 'gross_motor', label: 'Gross Motor', emoji: '\u{1F3C3}' },
  { id: 'fine_motor', label: 'Fine Motor', emoji: '\u270B' },
  { id: 'language', label: 'Language', emoji: '\u{1F5E3}\uFE0F' },
  { id: 'cognitive', label: 'Cognitive', emoji: '\u{1F9E0}' },
  { id: 'social_emotional', label: 'Social & Emotional', emoji: '\u{1F91D}' },
  { id: 'sensory', label: 'Sensory', emoji: '\u{1F440}' },
  { id: 'creative', label: 'Creative', emoji: '\u{1F3A8}' },
];

export default function PreferencesScreen() {
  const [selected, setSelected] = useState<FocusArea[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuthStore();
  const { createBaby } = useBabyStore();
  const router = useRouter();

  const toggleArea = (area: FocusArea) => {
    setSelected((prev) => {
      if (prev.includes(area)) return prev.filter((a) => a !== area);
      if (prev.length >= 3) return prev;
      return [...prev, area];
    });
  };

  const handleFinish = async () => {
    if (selected.length === 0) {
      setError('Please select at least one focus area');
      return;
    }

    setError('');
    setLoading(true);

    const name = storage.getString('onboarding_name') ?? '';
    const dob = storage.getString('onboarding_dob') ?? '';
    const allergies: string[] = JSON.parse(
      storage.getString('onboarding_allergies') ?? '[]'
    );
    const feedingApproach = storage.getString('onboarding_feeding_approach') as
      | 'blw'
      | 'puree'
      | 'combo'
      | undefined;

    const { error: createError } = await createBaby({
      user_id: user!.id,
      name,
      date_of_birth: dob,
      photo_url: null,
      allergies,
      dietary_restrictions: [],
      feeding_approach: feedingApproach ?? null,
      focus_preferences: selected,
      preferred_units: 'imperial',
    });

    if (createError) {
      setLoading(false);
      setError(createError);
      return;
    }

    await syncContentLibrary();

    storage.delete('onboarding_name');
    storage.delete('onboarding_dob');
    storage.delete('onboarding_allergies');
    storage.delete('onboarding_feeding_approach');

    setLoading(false);
    router.replace('/(tabs)/activities');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.progress}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
      </View>

      <Text style={styles.title}>What matters most to you?</Text>
      <Text style={styles.subtitle}>
        Pick up to 3 developmental areas you'd like to focus on. We'll prioritize these in daily activity picks.
      </Text>

      <View style={styles.grid}>
        {FOCUS_AREAS.map((area) => (
          <TouchableOpacity
            key={area.id}
            onPress={() => toggleArea(area.id)}
            style={[
              styles.areaCard,
              selected.includes(area.id) && styles.areaCardSelected,
            ]}
          >
            <Text style={styles.areaEmoji}>{area.emoji}</Text>
            <Text
              style={[
                styles.areaLabel,
                selected.includes(area.id) && styles.areaLabelSelected,
              ]}
            >
              {area.label}
            </Text>
            {selected.includes(area.id) && (
              <View style={styles.checkmark}>
                <Text style={styles.checkmarkText}>{'\u2713'}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.hint}>
        {selected.length}/3 selected
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title="Let's Go!"
        onPress={handleFinish}
        loading={loading}
        style={styles.button}
      />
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
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  areaCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    position: 'relative',
  },
  areaCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  areaEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  areaLabel: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  areaLabelSelected: {
    color: Colors.primary,
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: Colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  hint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
});
