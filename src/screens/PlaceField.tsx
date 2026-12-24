import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type Place, placeLabel } from '@/itinerary/location';

import { PlacePicker } from './PlacePicker';
import { AppText, Button } from './ui';

interface Props {
  value: Place | null;
  onChange: (place: Place) => void;
}

/** Shows the chosen place, or a picker when there is none or the user wants another. */
export function PlaceField({ value, onChange }: Props) {
  const [changing, setChanging] = useState(false);

  function pick(place: Place) {
    setChanging(false);
    onChange(place);
  }

  return (
    <View style={styles.field}>
      <AppText style={styles.label}>Place</AppText>
      {value && !changing ? (
        <View style={styles.chosen}>
          <AppText style={styles.name}>{placeLabel(value)}</AppText>
          <Button title="Change place" kind="plain" onPress={() => setChanging(true)} />
        </View>
      ) : (
        <PlacePicker onPick={pick} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontWeight: '600' },
  chosen: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  name: { flexGrow: 1 },
});
