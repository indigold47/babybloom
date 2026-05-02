import { Stack } from 'expo-router';

export default function ActivitiesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="saved"
        options={{
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="explore"
        options={{
          presentation: 'card',
        }}
      />
    </Stack>
  );
}
