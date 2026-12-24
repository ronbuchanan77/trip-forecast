import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useColorScheme } from 'react-native';

import { TripStoreProvider } from '@/storage/TripStoreProvider';

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <TripStoreProvider>
        <Stack />
      </TripStoreProvider>
    </ThemeProvider>
  );
}
