import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { getCachedActivities } from '@/services/contentSync';
import { isAgeEligible, AGE_BRACKETS } from '@/constants/ageRanges';
import { ContentCache } from '@/lib/mmkv';

const TRIVIAL_MATERIALS = new Set([
  'none',
  'household items',
  'no materials needed',
  'nothing',
]);

const MATERIAL_CATEGORIES: Record<string, string[]> = {
  Sensory: [
    'play dough', 'playdough', 'slime', 'sand', 'water beads', 'rice', 'beans',
    'pasta', 'shaving cream', 'finger paint', 'sensory bin', 'water',
  ],
  Art: [
    'paint', 'crayons', 'markers', 'paper', 'construction paper', 'glue',
    'stickers', 'stamps', 'scissors', 'tape', 'brushes', 'canvas',
  ],
  Motor: [
    'ball', 'balls', 'blocks', 'stacking cups', 'puzzle', 'threading beads',
    'lacing cards', 'tweezers', 'tongs', 'peg board',
  ],
  Outdoor: [
    'chalk', 'sidewalk chalk', 'bubbles', 'bucket', 'shovel', 'watering can',
    'magnifying glass', 'nature items', 'leaves',
  ],
  Household: [
    'boxes', 'cardboard', 'containers', 'spoons', 'cups', 'bowls', 'pillows',
    'blankets', 'towels', 'socks', 'basket', 'mirror', 'scarf',
  ],
};

function categorizeMaterial(material: string): string {
  const lower = material.toLowerCase();
  for (const [category, keywords] of Object.entries(MATERIAL_CATEGORIES)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return 'Household';
}

interface PrepSupplyListProps {
  ageInMonths: number;
  onDismiss: () => void;
}

export function PrepSupplyList({ ageInMonths, onDismiss }: PrepSupplyListProps) {
  // Find current and next bracket
  const currentBracket = AGE_BRACKETS.find(
    (b) => ageInMonths >= b.min && ageInMonths < b.max
  );
  const currentIdx = currentBracket ? AGE_BRACKETS.indexOf(currentBracket) : 0;
  const nextBracket = AGE_BRACKETS[currentIdx + 1];

  // Check dismissal
  const bracketId = currentBracket?.id ?? 'unknown';
  if (ContentCache.isSupplyListDismissed(bracketId)) {
    return null;
  }

  const categorizedMaterials = useMemo(() => {
    const activities = getCachedActivities();

    // Get activities for current + next bracket
    const eligible = activities.filter((a) => {
      if (!a.is_active) return false;
      // Include current bracket
      if (currentBracket && isAgeEligible(ageInMonths, a.age_range_min_months, a.age_range_max_months)) {
        return true;
      }
      // Include next bracket
      if (nextBracket && a.age_range_min_months >= nextBracket.min && a.age_range_max_months <= nextBracket.max) {
        return true;
      }
      return false;
    });

    // Collect unique non-trivial materials
    const uniqueMaterials = new Set<string>();
    for (const activity of eligible) {
      for (const material of activity.materials) {
        if (!TRIVIAL_MATERIALS.has(material.toLowerCase())) {
          uniqueMaterials.add(material);
        }
      }
    }

    // Group by category
    const grouped: Record<string, string[]> = {};
    for (const material of uniqueMaterials) {
      const category = categorizeMaterial(material);
      if (!grouped[category]) grouped[category] = [];
      grouped[category].push(material);
    }

    return grouped;
  }, [ageInMonths, currentBracket, nextBracket]);

  const categoryEntries = Object.entries(categorizedMaterials);
  if (categoryEntries.length === 0) return null;

  const handleDismiss = () => {
    ContentCache.dismissSupplyList(bracketId);
    onDismiss();
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="cart-outline" size={22} color={Colors.primary} />
          <Text style={styles.title}>Get Ready</Text>
        </View>
        <TouchableOpacity
          onPress={handleDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={22} color={Colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>
        Supplies for upcoming activities ({currentBracket?.label}
        {nextBracket ? ` & ${nextBracket.label}` : ''})
      </Text>

      {categoryEntries.map(([category, materials]) => (
        <View key={category} style={styles.categorySection}>
          <Text style={styles.categoryTitle}>{category}</Text>
          <View style={styles.materialsRow}>
            {materials.map((material, idx) => (
              <View key={idx} style={styles.materialChip}>
                <Text style={styles.materialChipText}>{material}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  categorySection: {
    marginBottom: 12,
  },
  categoryTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  materialsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  materialChip: {
    backgroundColor: Colors.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  materialChipText: {
    ...Typography.caption,
    color: Colors.text,
  },
});
