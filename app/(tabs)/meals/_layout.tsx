import { Stack } from 'expo-router';

export default function MealsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="recipe/[id]" />
      <Stack.Screen name="grocery" />
      <Stack.Screen name="history" />
    </Stack>
  );
}
