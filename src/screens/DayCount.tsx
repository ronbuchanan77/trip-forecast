import { StyleSheet, View } from 'react-native';

import { FONT } from './theme';
import { AppText, IconButton } from './ui';

interface Props {
  count: number;
  max: number;
  onChange: (count: number) => void;
}

/** Chooses how many days to add, from 1 to `max`. */
export function DayCount({ count, max, onChange }: Props) {
  return (
    <View style={styles.row}>
      <AppText style={styles.label}>Number of days</AppText>
      <IconButton
        icon="remove"
        label="One day fewer"
        disabled={count === 1}
        onPress={() => onChange(count - 1)}
      />
      <AppText accessibilityLiveRegion="polite" style={styles.count}>
        {count}
      </AppText>
      <IconButton
        icon="add"
        label="One more day"
        disabled={count === max}
        onPress={() => onChange(count + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { flex: 1 },
  count: { minWidth: 32, textAlign: 'center', fontFamily: FONT.bold },
});
