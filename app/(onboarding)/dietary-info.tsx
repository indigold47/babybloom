import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { storage } from '@/lib/mmkv';
import { getAgeInMonths } from '@/lib/utils';

const COMMON_ALLERGENS = [
  'Milk', 'Eggs', 'Peanuts', 'Tree nuts', 'Wheat',
  'Soy', 'Fish', 'Shellfish', 'Sesame',
];

const FEEDING_APPROACHES = [
  { id: 'blw', label: 'Baby-Led Weaning', description: 'Self-feeding with finger foods' },
  { id: 'puree', label: 'Purees', description: 'Spoon-fed purees and mashes' },
  { id: 'combo', label: 'Combination', description: 'Mix of both approaches' },
] as const;

export default function DietaryInfoScreen() {
  const [allergies, setAllergies] = useState<string[]>([]);
  const [feedingApproach, setFeedingApproach] = useState<string | null>(null);
  const router = useRouter();

  const dobStr = storage.getString('onboarding_dob') ?? '';
  const ageMonths = dobStr ? getAgeInMonths(dobStr) : 0;
  const showFeedingApproach = ageMonths >= 6;

  const toggleAllergen = (allergen: string) => {
    setAllergies((prev) =>
      prev.includes(allergen)
        ? prev.filter((a) => a !== allergen)
        : [...prev, allergen]
    );
  };

  const handleNext = () => {
    storage.set('onboarding_allergies', JSON.stringify(allergies));
    if (feedingApproach) {
      storage.set('onboarding_feeding_approach', feedingApproach);
    }
    router.push('/(onboarding)/preferences');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.progress}>
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
      </View>

      <Text style={styles.title}>Any allergies or restrictions?</Text>
      <Text style={styles.subtitle}>
        We'll make sure to exclude these from meal recommendations. You can update this later.
      </Text>

      <View style={styles.chipContainer}>
        {COMMON_ALLERGENS.map((allergen) => (
          <TouchableOpacity
            key={allergen}
            onPress={() => toggleAllergen(allergen)}
            style={[
              styles.chip,
              allergies.includes(allergen) && styles.chipSelected,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                allergies.includes(allergen) && styles.chipTextSelected,
              ]}
            >
              {allergen}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {showFeedingApproach && (
        <>
          <Text style={styles.sectionTitle}>Feeding approach</Text>
          {FEEDING_APPROACHES.map((approach) => (
            <TouchableOpacity
              key={approach.id}
              onPress={() => setFeedingApproach(approach.id)}
              style={[
                styles.radioCard,
                feedingApproach === approach.id && styles.radioCardSelected,
              ]}
            >
              <View style={styles.radioRow}>
                <View
                  style={[
                    styles.radio,
                    feedingApproach === approach.id && styles.radioSelected,
                  ]}
                >
                  {feedingApproach === approach.id && (
                    <View style={styles.radioDot} />
                  )}
                </View>
                <View style={styles.radioContent}>
                  <Text style={styles.radioLabel}>{approach.label}</Text>
                  <Text style={styles.radioDescription}>
                    {approach.description}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </>
      )}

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
    marginBottom: 24,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 32,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  chipText: {
    ...Typography.bodySmall,
    color: Colors.text,
  },
  chipTextSelected: {
    color: Colors.primary,
    fontWeight: '600',
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 12,
  },
  radioCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  radioCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '08',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  radioContent: {
    flex: 1,
  },
  radioLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  radioDescription: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  button: {
    marginTop: 24,
  },
});
