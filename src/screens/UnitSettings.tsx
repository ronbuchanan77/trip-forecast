import { StyleSheet } from 'react-native';

import { useUnits } from '@/storage/SettingsProvider';

import { AppSwitch } from './AppSwitch';
import { AppText, Card } from './ui';

const LABEL = 'Use metric units (°C, km/h, mm)';

export function UnitSettings() {
  const { units, setUnits } = useUnits();
  return (
    <Card style={styles.row}>
      <AppText style={styles.label}>{LABEL}</AppText>
      <AppSwitch
        accessibilityLabel={LABEL}
        value={units === 'metric'}
        onValueChange={(metric) => setUnits(metric ? 'metric' : 'imperial')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { flex: 1 },
});
