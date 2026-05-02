import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { getCachedJournalTemplates } from '@/services/contentSync';
import { useBabyStore } from '@/stores/babyStore';
import { useJournalStore } from '@/stores/journalStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MoodSelector } from '@/components/features/MoodSelector';
import { MoodKey } from '@/constants/moods';
import { JournalTemplate } from '@/types/database';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function NewTemplateScreen() {
  const router = useRouter();
  const { activeBaby } = useBabyStore();
  const { addEntry } = useJournalStore();

  const templates = useMemo(() => getCachedJournalTemplates(), []);
  const [selected, setSelected] = useState<JournalTemplate | null>(null);
  const [sectionValues, setSectionValues] = useState<Record<string, string>>({});
  const [mood, setMood] = useState<MoodKey | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!activeBaby) router.back();
  }, [activeBaby, router]);

  const buildContent = (): string => {
    if (!selected) return '';
    return selected.sections
      .map((section) => {
        const value = sectionValues[section.heading]?.trim() ?? '';
        return `${section.heading}\n${value}`;
      })
      .join('\n\n');
  };

  const hasAnyContent = (): boolean => {
    return Object.values(sectionValues).some((v) => v.trim().length > 0);
  };

  const handleSave = async () => {
    if (!activeBaby || !selected) return;
    if (!hasAnyContent()) {
      Alert.alert('Empty entry', 'Please fill in at least one section.');
      return;
    }
    setSaving(true);
    await addEntry({
      baby_id: activeBaby.id,
      date: format(new Date(), 'yyyy-MM-dd'),
      entry_type: 'journal',
      title: selected.title,
      content: buildContent(),
      mood,
      photo_urls: [],
      template_id: selected.id,
      prompt_id: null,
      voice_transcribed: false,
    });
    setSaving(false);
    router.back();
  };

  if (!selected) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="close" size={26} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pick a Template</Text>
          <View style={{ width: 26 }} />
        </View>
        <ScrollView contentContainerStyle={styles.list}>
          {templates.length === 0 ? (
            <Text style={styles.empty}>
              No templates available yet. Check back once content has synced.
            </Text>
          ) : (
            templates.map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => {
                  setSelected(t);
                  const initial: Record<string, string> = {};
                  for (const s of t.sections) initial[s.heading] = '';
                  setSectionValues(initial);
                }}
                activeOpacity={0.85}
              >
                <Card style={styles.templateCard}>
                  <Text style={styles.templateTitle}>{t.title}</Text>
                  <Text style={styles.templateMeta}>
                    {t.sections.length} section{t.sections.length === 1 ? '' : 's'}
                  </Text>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setSelected(null)} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {selected.title}
        </Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
      >
        {selected.sections.map((section) => (
          <View key={section.heading} style={styles.sectionWrapper}>
            <Text style={styles.sectionHeading}>{section.heading}</Text>
            <TextInput
              style={styles.sectionInput}
              placeholder={section.placeholder_text}
              placeholderTextColor={Colors.textTertiary}
              value={sectionValues[section.heading] ?? ''}
              onChangeText={(text) =>
                setSectionValues((prev) => ({ ...prev, [section.heading]: text }))
              }
              multiline
              textAlignVertical="top"
            />
          </View>
        ))}
        <MoodSelector value={mood} onChange={setMood} />
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={saving ? 'Saving...' : 'Save Entry'}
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
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  empty: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 32,
  },
  templateCard: {
    marginBottom: 12,
  },
  templateTitle: {
    ...Typography.body,
    color: Colors.text,
    fontWeight: '700',
    marginBottom: 2,
  },
  templateMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  formContent: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionWrapper: {
    marginBottom: 16,
  },
  sectionHeading: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionInput: {
    ...Typography.body,
    color: Colors.text,
    minHeight: 80,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    lineHeight: 22,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
});
