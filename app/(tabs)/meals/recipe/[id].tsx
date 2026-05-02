import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMealStore } from '@/stores/mealStore';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

const FEEDING_LABELS: Record<string, string> = {
  blw: 'Baby-Led Weaning',
  puree: 'Puree',
  combo: 'Combo',
};

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const getMealTemplate = useMealStore((s) => s.getMealTemplate);

  const template = id ? getMealTemplate(id) : undefined;

  if (!template) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Recipe not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {template.title}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.title}>{template.title}</Text>

        <View style={styles.badges}>
          {template.prep_time_minutes && (
            <Badge
              label={`${template.prep_time_minutes} min prep`}
              backgroundColor={Colors.borderLight}
              color={Colors.textSecondary}
            />
          )}
          {template.feeding_approach.map((approach) => (
            <Badge
              key={approach}
              label={FEEDING_LABELS[approach] ?? approach}
              backgroundColor={`${Colors.primary}15`}
              color={Colors.primary}
            />
          ))}
          {template.freezer_friendly && (
            <Badge
              label="Freezer Friendly"
              backgroundColor="#E0F2FE"
              color="#0369A1"
            />
          )}
          {template.batch_friendly && (
            <Badge
              label="Batch Friendly"
              backgroundColor="#FEF3C7"
              color="#92400E"
            />
          )}
        </View>

        {template.allergens.length > 0 && (
          <View style={styles.allergenContainer}>
            <Text style={styles.allergenIcon}>⚠️</Text>
            <Text style={styles.allergenText}>
              Contains: {template.allergens.join(', ')}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          {template.ingredients.map((ing, i) => (
            <View key={i} style={styles.ingredientRow}>
              <Text style={styles.ingredientBullet}>•</Text>
              <Text style={styles.ingredientText}>
                {ing.amount} {ing.unit} {ing.name}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          {template.instructions.split('\n').filter(Boolean).map((step, i) => (
            <View key={i} style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{i + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step.trim()}</Text>
            </View>
          ))}
        </View>

        {template.nutrition_notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Nutrition Notes</Text>
            <Text style={styles.nutritionText}>{template.nutrition_notes}</Text>
          </View>
        )}

        {template.tags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tags</Text>
            <View style={styles.tagRow}>
              {template.tags.map((tag) => (
                <Badge
                  key={tag}
                  label={tag}
                  backgroundColor={Colors.borderLight}
                  color={Colors.textSecondary}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.primary,
  },
  headerTitle: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 32,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 12,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  allergenContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 20,
  },
  allergenIcon: {
    fontSize: 16,
  },
  allergenText: {
    ...Typography.bodySmall,
    color: '#DC2626',
    fontWeight: '600',
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginBottom: 12,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  ingredientBullet: {
    ...Typography.body,
    color: Colors.primary,
    lineHeight: 22,
  },
  ingredientText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepNumberText: {
    ...Typography.caption,
    color: Colors.textOnPrimary,
    fontWeight: '700',
  },
  stepText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
    lineHeight: 22,
  },
  nutritionText: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
