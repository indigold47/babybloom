export const Colors = {
  // Brand
  primary: '#6C63FF',
  primaryLight: '#A5A0FF',
  primaryDark: '#4A42CC',

  // Background
  background: '#FAFBFF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Text
  text: '#1A1D26',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textOnPrimary: '#FFFFFF',

  // Focus area colors
  focusArea: {
    gross_motor: '#FF6B6B',
    fine_motor: '#FF9F43',
    language: '#2ED8A3',
    cognitive: '#A855F7',
    social_emotional: '#F472B6',
    sensory: '#FBBF24',
    creative: '#34D399',
  } as const,

  // Milestone category colors
  milestone: {
    physical: '#3B82F6',
    language: '#22C55E',
    cognitive: '#A855F7',
    social: '#F97316',
  } as const,

  // Mood colors
  mood: {
    happy: '#FBBF24',
    tired: '#94A3B8',
    anxious: '#F87171',
    loving: '#F472B6',
    frustrated: '#EF4444',
    sad: '#60A5FA',
    strong: '#34D399',
    reflective: '#A78BFA',
  } as const,

  // UI
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  disabled: '#D1D5DB',

  // Premium
  premium: '#F59E0B',
  premiumBackground: '#FFFBEB',
} as const;
