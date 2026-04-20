import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';

export default function Index() {
  const { session } = useAuthStore();
  const { babies } = useBabyStore();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (babies.length === 0) return <Redirect href="/(onboarding)/baby-profile" />;
  return <Redirect href="/(tabs)/activities" />;
}
