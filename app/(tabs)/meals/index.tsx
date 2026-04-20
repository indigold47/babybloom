import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function MealsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Meal Planning</Text>
      <Text style={styles.placeholder}>Meal plans coming in Plan 3</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    marginBottom: 8,
  },
  placeholder: {
    ...Typography.bodySmall,
    color: Colors.textTertiary,
  },
});
