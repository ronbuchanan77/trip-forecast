import { View } from 'react-native';

import { type Place, placeLabel } from '@/itinerary/location';

import { BUILT_IN_PLACES } from './builtInPlaces';
import { AppText, CardButton } from './ui';

/** Lets the user choose a place. */
export function PlacePicker({ onPick }: { onPick: (place: Place) => void }) {
  return (
    <View style={{ gap: 8 }}>
      {BUILT_IN_PLACES.map((place) => (
        <CardButton key={placeLabel(place)} label={placeLabel(place)} onPress={() => onPick(place)}>
          <AppText>{placeLabel(place)}</AppText>
        </CardButton>
      ))}
    </View>
  );
}
