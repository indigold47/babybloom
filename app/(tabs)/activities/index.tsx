import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { useBabyStore } from '@/stores/babyStore';
import { formatAge } from '@/lib/utils';

export default function ActivitiesScreen() {
  const { activeBaby } = useBabyStore();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Activities</Text>
      {activeBaby && (
        <Text style={styles.subtitle}>
          {activeBaby.name} {'\u2022'} {formatAge(activeBaby.date_of_birth)}
        </Text>
      )}
      <Text style={styles.placeholder}>Daily activities coming in Plan 2</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
