import { StyleSheet } from 'react-native';

import { type CalendarDate, longDate, shortDateNoYear } from '@/itinerary/calendarDate';
import type { Location } from '@/itinerary/location';
import type { Day } from '@/itinerary/trip';

import { AppText, CardButton } from './ui';

interface Props {
  day: Day;
  date: CalendarDate;
  location: Location;
  onPress: () => void;
}

/** One day in the trip summary. */
export function DayRow({ day, date, location, onPress }: Props) {
  return (
    <CardButton
      label={[longDate(date), location.name, day.title].filter(Boolean).join(', ')}
      onPress={onPress}
    >
      <AppText style={styles.date}>{shortDateNoYear(date)}</AppText>
      <AppText style={styles.location}>{location.name}</AppText>
      {day.title !== '' && <AppText>{day.title}</AppText>}
    </CardButton>
  );
}

const styles = StyleSheet.create({
  date: { fontSize: 15, opacity: 0.8 },
  location: { fontSize: 18, fontWeight: '600' },
});
