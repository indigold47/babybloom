import { Colors } from './colors';

export type MoodKey =
  | 'happy'
  | 'tired'
  | 'anxious'
  | 'loving'
  | 'frustrated'
  | 'sad'
  | 'strong'
  | 'reflective';

export interface MoodOption {
  key: MoodKey;
  emoji: string;
  label: string;
  color: string;
}

export const MOODS: readonly MoodOption[] = [
  { key: 'happy', emoji: '😊', label: 'Happy', color: Colors.mood.happy },
  { key: 'tired', emoji: '😴', label: 'Tired', color: Colors.mood.tired },
  { key: 'anxious', emoji: '😰', label: 'Anxious', color: Colors.mood.anxious },
  { key: 'loving', emoji: '🥰', label: 'Loving', color: Colors.mood.loving },
  { key: 'frustrated', emoji: '😤', label: 'Frustrated', color: Colors.mood.frustrated },
  { key: 'sad', emoji: '😢', label: 'Sad', color: Colors.mood.sad },
  { key: 'strong', emoji: '💪', label: 'Strong', color: Colors.mood.strong },
  { key: 'reflective', emoji: '🤔', label: 'Reflective', color: Colors.mood.reflective },
] as const;

/**
 * Look up a mood by its key. Returns undefined for unknown keys.
 */
export function getMood(key: string | null | undefined): MoodOption | undefined {
  if (!key) return undefined;
  return MOODS.find((m) => m.key === key);
}
