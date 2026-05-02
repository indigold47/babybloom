import { Ionicons } from '@expo/vector-icons';

export interface PremiumFeature {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export const PREMIUM_FEATURES: readonly PremiumFeature[] = [
  {
    icon: 'sparkles-outline',
    title: 'AI-powered custom activities',
    description:
      'Generate brand-new play ideas tailored to your baby beyond the built-in library.',
  },
  {
    icon: 'restaurant-outline',
    title: 'Custom meal plans',
    description:
      "Get a personalized weekly plan built around your baby's allergies, preferences, and schedule.",
  },
  {
    icon: 'swap-horizontal-outline',
    title: 'Unlimited swaps & refreshes',
    description:
      'No daily cap on activity refreshes or meal swaps — change anything, any time.',
  },
  {
    icon: 'trending-up-outline',
    title: 'WHO growth percentiles',
    description:
      'See how your baby compares to WHO growth standards with percentile curves.',
  },
  {
    icon: 'cloud-upload-outline',
    title: 'Backups & multi-device sync',
    description:
      'Keep your journal entries and milestones safe and available on all your devices.',
  },
] as const;

export const PREMIUM_PRICE_LABEL = '$5.99 / month';
export const PREMIUM_TAGLINE =
  'One app for every part of the first three years.';
