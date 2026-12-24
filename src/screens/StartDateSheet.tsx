import { useState } from 'react';

import type { CalendarDate } from '@/itinerary/calendarDate';

import { BottomSheet } from './BottomSheet';
import { MonthCalendar } from './MonthCalendar';
import { Button } from './ui';

interface Props {
  startDate: CalendarDate;
  onSave: (startDate: CalendarDate) => void;
  onCancel: () => void;
}

/** Lets the user move the whole trip to start on another date. */
export function StartDateSheet({ startDate, onSave, onCancel }: Props) {
  const [chosen, setChosen] = useState(startDate);
  return (
    <BottomSheet title="When does the trip start?" onClose={onCancel}>
      <MonthCalendar selected={chosen} onSelect={setChosen} />
      <Button title="Move trip" onPress={() => onSave(chosen)} />
      <Button title="Cancel" kind="plain" onPress={onCancel} />
    </BottomSheet>
  );
}
