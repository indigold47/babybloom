import { View, Text, StyleSheet } from 'react-native';
import { useAuthStore } from '@/stores/authStore';
import { useBabyStore } from '@/stores/babyStore';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { formatAge } from '@/lib/utils';

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();
  const { activeBaby } = useBabyStore();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      {activeBaby && (
        <View style={styles.babyCard}>
          <Text style={styles.babyName}>{activeBaby.name}</Text>
          <Text style={styles.babyAge}>
            {formatAge(activeBaby.date_of_birth)}
          </Text>
        </View>
      )}
      <Text style={styles.email}>{user?.email}</Text>
      <Button
        title="Sign Out"
        onPress={signOut}
        variant="outline"
        style={styles.signOut}
      />
      <Text style={styles.placeholder}>Full profile coming in Plan 6</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
    paddingTop: 80,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 24,
  },
  babyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  babyName: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 4,
  },
  babyAge: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  email: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  signOut: {
    width: '100%',
    marginBottom: 24,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
