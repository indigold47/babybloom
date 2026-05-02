import { Stack } from 'expo-router';

export default function MilestonesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="add-growth"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="add-milestone"
        options={{
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}
