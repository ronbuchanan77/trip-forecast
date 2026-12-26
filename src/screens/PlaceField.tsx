import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { type Place, placeLabel } from '@/itinerary/location';

import { PlacePicker } from './PlacePicker';
import { Icon } from './Icon';
import { FONT, usePalette } from './theme';
import { AppText } from './ui';

interface Props {
  value: Place | null;
  onChange: (place: Place) => void;
}

/** Shows the chosen place, or a picker when there is none or the user wants another. */
export function PlaceField({ value, onChange }: Props) {
  const { card, border, link } = usePalette();
  const [changing, setChanging] = useState(false);

  function pick(place: Place) {
    setChanging(false);
    onChange(place);
  }

  return (
    <View style={styles.field}>
      <AppText style={styles.label}>Place</AppText>
      {value && !changing ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change place"
          accessibilityValue={{ text: placeLabel(value) }}
          onPress={() => setChanging(true)}
          style={({ pressed }) => [
            styles.chosen,
            { backgroundColor: card, borderColor: border },
            pressed && styles.pressed,
          ]}
        >
          <AppText style={styles.name}>{placeLabel(value)}</AppText>
          <Icon name="edit" color={link} size={22} />
        </Pressable>
      ) : (
        <PlacePicker onPick={pick} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: FONT.bold },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 16,
  },
  pressed: { opacity: 0.6 },
  name: { flex: 1 },
});
