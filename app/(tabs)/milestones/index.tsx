import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function MilestonesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Milestones & Growth</Text>
      <Text style={styles.placeholder}>Growth tracking coming in Plan 4</Text>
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
