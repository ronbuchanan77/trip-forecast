import { Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { TripBackup } from '@/screens/TripBackup';
import { UnitSettings } from '@/screens/UnitSettings';
import { WeatherSources } from '@/screens/WeatherSources';

export default function SettingsScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Settings' }} />
      <UnitSettings />
      <TripBackup />
      <WeatherSources />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { padding: 20, gap: 16 } });
