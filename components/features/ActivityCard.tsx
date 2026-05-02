import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { ActivityTemplate, ActivityLog, FocusArea } from '@/types/database';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FOCUS_AREA_LABELS: Record<FocusArea, string> = {
  gross_motor: 'Gross Motor',
  fine_motor: 'Fine Motor',
  language: 'Language',
  cognitive: 'Cognitive',
  social_emotional: 'Social-Emotional',
  sensory: 'Sensory',
  creative: 'Creative',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  simple: 'Simple',
  moderate: 'Moderate',
  involved: 'Involved',
};

interface ActivityCardProps {
  template: ActivityTemplate;
  log?: ActivityLog;
  onToggleComplete?: (logId: string) => void;
  onToggleSaved?: (logId: string) => void;
  showActions?: boolean;
}

export function ActivityCard({
  template,
  log,
  onToggleComplete,
  onToggleSaved,
  showActions = true,
}: ActivityCardProps) {
  const [expanded, setExpanded] = useState(false);

  const accentColor = Colors.focusArea[template.focus_area] ?? Colors.primary;
  const materialCount = template.materials.filter(
    (m) => !['none', 'household items', 'no materials needed'].includes(m.toLowerCase())
  ).length;

  const handleToggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <Card accentColor={accentColor} style={styles.card}>
      <TouchableOpacity onPress={handleToggleExpand} activeOpacity={0.8}>
        {/* Header Row */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Badge
              label={FOCUS_AREA_LABELS[template.focus_area]}
              backgroundColor={accentColor + '20'}
              color={accentColor}
              style={styles.focusBadge}
            />
            <Text style={styles.title} numberOfLines={expanded ? undefined : 2}>
              {template.title}
            </Text>
          </View>

          {showActions && log && (
            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={() => onToggleSaved?.(log.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.iconButton}
              >
                <Ionicons
                  name={log.saved ? 'bookmark' : 'bookmark-outline'}
                  size={22}
                  color={log.saved ? Colors.primary : Colors.textTertiary}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Meta Row */}
        <View style={styles.metaRow}>
          {template.duration_minutes && (
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.metaText}>{template.duration_minutes} min</Text>
            </View>
          )}
          <View style={styles.metaItem}>
            <Ionicons name="speedometer-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.metaText}>
              {DIFFICULTY_LABELS[template.difficulty] ?? template.difficulty}
            </Text>
          </View>
          {materialCount > 0 && (
            <View style={styles.metaItem}>
              <Ionicons name="cube-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.metaText}>
                {materialCount} item{materialCount !== 1 ? 's' : ''}
              </Text>
            </View>
          )}

          {/* Completion checkbox */}
          {showActions && log && onToggleComplete && (
            <TouchableOpacity
              onPress={() => onToggleComplete(log.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.checkbox}
            >
              <Ionicons
                name={log.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={26}
                color={log.completed ? Colors.success : Colors.border}
              />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>

      {/* Expanded Content */}
      {expanded && (
        <View style={styles.expandedContent}>
          {/* Instructions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How to Play</Text>
            <Text style={styles.sectionBody}>{template.instructions}</Text>
          </View>

          {/* Developmental Benefit */}
          {template.developmental_benefit && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="sparkles" size={16} color={Colors.primary} />
                <Text style={[styles.sectionTitle, styles.sectionTitleWithIcon]}>
                  Why It Matters
                </Text>
              </View>
              <Text style={styles.sectionBody}>{template.developmental_benefit}</Text>
            </View>
          )}

          {/* Parent Tip */}
          {template.tip && (
            <View style={[styles.section, styles.tipSection]}>
              <View style={styles.sectionHeader}>
                <Ionicons name="bulb-outline" size={16} color={Colors.warning} />
                <Text style={[styles.sectionTitle, styles.sectionTitleWithIcon]}>Tip</Text>
              </View>
              <Text style={styles.sectionBody}>{template.tip}</Text>
            </View>
          )}

          {/* Materials List */}
          {template.materials.length > 0 &&
            !template.materials.every((m) =>
              ['none', 'household items', 'no materials needed'].includes(m.toLowerCase())
            ) && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Materials</Text>
                {template.materials.map((material, idx) => (
                  <View key={idx} style={styles.materialItem}>
                    <View style={styles.materialDot} />
                    <Text style={styles.materialText}>{material}</Text>
                  </View>
                ))}
              </View>
            )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    marginRight: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  focusBadge: {
    marginBottom: 8,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  iconButton: {
    padding: 4,
  },
  checkbox: {
    marginLeft: 'auto',
  },
  expandedContent: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  sectionTitleWithIcon: {
    marginLeft: 6,
    marginBottom: 0,
  },
  sectionBody: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  tipSection: {
    backgroundColor: Colors.premiumBackground,
    padding: 12,
    borderRadius: 12,
  },
  materialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  materialDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginRight: 10,
  },
  materialText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
