import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getJson } from '@/forecast/getJson';
import { searchPlaces } from '@/forecast/placeSearch';
import { type Place, placeLabel } from '@/itinerary/location';

import { TextField } from './TextField';
import { AppText, Button, CardButton } from './ui';

/** Wait for a pause in typing, so each letter does not start a search. */
const PAUSE_MS = 350;

type Search =
  | { state: 'waiting' }
  | { state: 'found'; places: Place[]; text: string }
  | { state: 'failed' };

/** Lets the user find and choose any place in the world. */
export function PlacePicker({ onPick }: { onPick: (place: Place) => void }) {
  const [text, setText] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState<Search>({ state: 'waiting' });

  useEffect(() => {
    let current = true; // false once the text changes, so late replies are ignored
    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces(text, getJson);
        if (current) setSearch({ state: 'found', places, text: text.trim() });
      } catch {
        if (current) setSearch({ state: 'failed' });
      }
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, attempt]);

  return (
    <View style={styles.picker}>
      <TextField label="Search for a place" value={text} onChangeText={setText} autoCorrect={false} />
      {search.state === 'found' &&
        search.places.map((place) => (
          <CardButton
            key={`${placeLabel(place)} ${place.latitude} ${place.longitude}`}
            label={placeLabel(place)}
            onPress={() => onPick(place)}
          >
            <AppText>{placeLabel(place)}</AppText>
          </CardButton>
        ))}
      {search.state === 'found' && search.places.length === 0 && search.text.length > 1 && (
        <AppText accessibilityRole="alert">No places found for “{search.text}”.</AppText>
      )}
      {search.state === 'failed' && (
        <>
          <AppText accessibilityRole="alert">
            Place search needs an internet connection. Check it and try again.
          </AppText>
          <Button title="Try again" kind="plain" onPress={() => setAttempt(attempt + 1)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ picker: { gap: 8 } });
