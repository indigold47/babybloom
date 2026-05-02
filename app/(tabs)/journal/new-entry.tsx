import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useBabyStore } from '@/stores/babyStore';
import { useJournalStore } from '@/stores/journalStore';
import { Button } from '@/components/ui/Button';
import { MoodSelector } from '@/components/features/MoodSelector';
import { VoiceInputButton } from '@/components/features/VoiceInputButton';
import { MoodKey } from '@/constants/moods';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { JournalEntryType } from '@/types/database';

export default function NewEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    type?: string;
    promptId?: string;
    promptText?: string;
  }>();

  const { activeBaby } = useBabyStore();
  const { addEntry, updateEntry, getEntryById } = useJournalStore();

  const existing = params.id ? getEntryById(params.id) : undefined;
  const isEdit = !!existing;
  const entryType: JournalEntryType =
    (existing?.entry_type as JournalEntryType) ||
    (params.type === 'letter' ? 'letter' : 'journal');
  const isLetter = entryType === 'letter';

  const [date, setDate] = useState<Date>(
    existing ? new Date(existing.date + 'T00:00:00') : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [title, setTitle] = useState(
    existing?.title ?? (params.promptText ? String(params.promptText) : '')
  );
  const [content, setContent] = useState(
    existing?.content ??
      (isLetter && activeBaby ? `Dear ${activeBaby.name},\n\n` : '')
  );
  const [mood, setMood] = useState<MoodKey | null>(
    (existing?.mood as MoodKey | null) ?? null
  );
  const [voiceTranscribed, setVoiceTranscribed] = useState(
    existing?.voice_transcribed ?? false
  );
  const [saving, setSaving] = useState(false);

  // If launched from the daily prompt but user cleared the title, keep the
  // prompt id for linkage regardless.
  const promptId = params.promptId ? String(params.promptId) : null;

  useEffect(() => {
    if (!activeBaby) {
      router.back();
    }
  }, [activeBaby, router]);

  const handleVoiceTranscript = (text: string) => {
    setContent((prev) => {
      const sep = prev.trim().length === 0 ? '' : prev.endsWith('\n') ? '' : ' ';
      return prev + sep + text;
    });
    setVoiceTranscribed(true);
  };

  const handleSave = async () => {
    if (!activeBaby) return;
    if (content.trim().length === 0) {
      Alert.alert('Empty entry', 'Please write something before saving.');
      return;
    }
    setSaving(true);
    const dateString = format(date, 'yyyy-MM-dd');

    if (isEdit && existing) {
      await updateEntry(existing.id, {
        baby_id: existing.baby_id,
        date: dateString,
        entry_type: entryType,
        title: isLetter ? null : title.trim() || null,
        content: content.trim(),
        mood,
        photo_urls: existing.photo_urls,
        template_id: existing.template_id,
        prompt_id: existing.prompt_id,
        voice_transcribed: voiceTranscribed,
      });
    } else {
      await addEntry({
        baby_id: activeBaby.id,
        date: dateString,
        entry_type: entryType,
        title: isLetter ? null : title.trim() || null,
        content: content.trim(),
        mood,
        photo_urls: [],
        template_id: null,
        prompt_id: promptId,
        voice_transcribed: voiceTranscribed,
      });
    }
    setSaving(false);
    router.back();
  };

  const screenTitle = isEdit
    ? isLetter
      ? 'Edit Letter'
      : 'Edit Entry'
    : isLetter
      ? `Letter to ${activeBaby?.name ?? ''}`
      : 'New Journal Entry';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {screenTitle}
        </Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={styles.dateRow}
        >
          <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
          <Text style={styles.dateText}>{format(date, 'EEEE, MMMM d, yyyy')}</Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            maximumDate={new Date()}
            onChange={(_, selected) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        )}

        {!isLetter && (
          <TextInput
            style={styles.titleInput}
            placeholder="Title (optional)"
            placeholderTextColor={Colors.textTertiary}
            value={title}
            onChangeText={setTitle}
            returnKeyType="next"
          />
        )}

        <View style={styles.contentWrapper}>
          <TextInput
            style={[styles.contentInput, isLetter && styles.contentInputLetter]}
            placeholder={
              isLetter
                ? 'Write from the heart...'
                : "What happened today? What's on your mind?"
            }
            placeholderTextColor={Colors.textTertiary}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
          <View style={styles.voiceRow}>
            <VoiceInputButton onTranscript={handleVoiceTranscript} />
            <Text style={styles.voiceHint}>Tap to dictate</Text>
          </View>
        </View>

        <MoodSelector value={mood} onChange={setMood} />
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Entry'}
          onPress={handleSave}
          variant="primary"
          disabled={saving || content.trim().length === 0}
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 4,
  },
  dateText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  titleInput: {
    ...Typography.h2,
    color: Colors.text,
    paddingVertical: 8,
    marginBottom: 4,
  },
  contentWrapper: {
    marginBottom: 16,
  },
  contentInput: {
    ...Typography.body,
    color: Colors.text,
    minHeight: 200,
    paddingVertical: 12,
    lineHeight: 24,
  },
  contentInputLetter: {
    fontStyle: 'italic',
    color: '#5C3A0E',
    backgroundColor: '#FDF6E3',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8D8A8',
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  voiceHint: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
});
