import { Stack } from 'expo-router';

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="edit-baby"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="paywall"
        options={{
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}
