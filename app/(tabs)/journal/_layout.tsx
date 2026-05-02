import { Stack } from 'expo-router';

export default function JournalLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="new-entry"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="new-template"
        options={{
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="entry/[id]"
        options={{
          presentation: 'card',
        }}
      />
    </Stack>
  );
}
