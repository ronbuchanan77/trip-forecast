import { Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { TripBackup } from '@/screens/TripBackup';

export default function SettingsScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Settings' }} />
      <TripBackup />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { padding: 20, gap: 32 } });
