import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#0b1220' },
        headerTintColor: '#fff',
        tabBarStyle: { backgroundColor: '#0b1220', borderTopColor: '#1f2937' },
        tabBarActiveTintColor: '#22c55e',
        sceneStyle: { backgroundColor: '#0b1220' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Partidos' }} />
      <Tabs.Screen name="equipos" options={{ title: 'Equipos' }} />
      <Tabs.Screen name="comparar" options={{ title: 'Comparar' }} />
    </Tabs>
  );
}
