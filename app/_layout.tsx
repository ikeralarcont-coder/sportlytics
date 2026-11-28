import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: '#0b1220' }, headerTintColor: '#fff', contentStyle: { backgroundColor: '#0b1220' } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="partido/[id]" options={{ title: 'Detalle del partido' }} />
      </Stack>
    </>
  );
}
