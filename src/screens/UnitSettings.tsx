import { StyleSheet, Switch, View } from 'react-native';

import { useUnits } from '@/storage/SettingsProvider';

import { AppText } from './ui';

const LABEL = 'Use metric units (°C, km/h, mm)';

export function UnitSettings() {
  const { units, setUnits } = useUnits();
  return (
    <View style={styles.row}>
      <AppText style={styles.label}>{LABEL}</AppText>
      <Switch
        accessibilityLabel={LABEL}
        value={units === 'metric'}
        onValueChange={(metric) => setUnits(metric ? 'metric' : 'imperial')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  label: { flex: 1 },
});
