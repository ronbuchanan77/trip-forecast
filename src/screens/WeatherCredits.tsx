import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from './ui';

const SOURCES = [
  { text: 'Weather data by Open-Meteo.com', url: 'https://open-meteo.com/' },
  { text: 'Visual Crossing Weather', url: 'https://www.visualcrossing.com/' },
];

/** Both services require a visible link near their data. */
export function WeatherCredits() {
  return (
    <View style={styles.credits}>
      {SOURCES.map(({ text, url }) => (
        <CreditLink key={url} text={text} url={url} />
      ))}
    </View>
  );
}

export function CreditLink({ text, url }: { text: string; url: string }) {
  return (
    <AppText
      muted
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url)}
      style={styles.link}
    >
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  credits: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 },
  link: { fontSize: 13, textDecorationLine: 'underline', paddingVertical: 8 },
});
