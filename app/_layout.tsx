import { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import * as Sentry from '@sentry/react-native';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { LoadingScreen } from '@/components/ui/LoadingScreen';

if (process.env.EXPO_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    environment: __DEV__ ? 'development' : 'production',
    tracesSampleRate: 0.2,
  });
}

export default function RootLayout() {
  const { session, initialized, initialize } = useAuthStore();
  const { babies, loading: babiesLoading, fetchBabies } = useBabyStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (session) {
      fetchBabies();
    }
  }, [session]);

  useEffect(() => {
    if (!initialized || babiesLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboardingGroup = segments[0] === '(onboarding)';

    // Defer navigation to next tick so route groups are mounted
    const timeout = setTimeout(() => {
      if (!session && !inAuthGroup) {
        router.replace('/(auth)/login');
      } else if (session && babies.length === 0 && !inOnboardingGroup) {
        router.replace('/(onboarding)/baby-profile');
      } else if (session && babies.length > 0 && inAuthGroup) {
        router.replace('/(tabs)/activities');
      }
    }, 0);

    return () => clearTimeout(timeout);
  }, [session, initialized, babies, babiesLoading, segments]);

  if (!initialized || (session && babiesLoading)) {
    return <LoadingScreen />;
  }

  return <Slot />;
}
