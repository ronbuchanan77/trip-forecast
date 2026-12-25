import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { calendarDate, type CalendarDate, longDate, monthAndYear } from '@/itinerary/calendarDate';

import { FONT, usePalette } from './theme';
import { AppText } from './ui';

interface Props {
  selected: CalendarDate;
  onSelect: (date: CalendarDate) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function MonthCalendar({ selected, onSelect }: Props) {
  const { accent, onAccent } = usePalette();
  const [year, month] = selected.split('-').map(Number);
  const [monthsAhead, setMonthsAhead] = useState(0);
  const shown = calendarDate(year, month + monthsAhead, 1);
  const [shownYear, shownMonth] = shown.split('-').map(Number);

  const dayCount = new Date(Date.UTC(shownYear, shownMonth, 0)).getUTCDate();
  const blanks = new Date(shown).getUTCDay();
  const cells: (CalendarDate | null)[] = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: dayCount }, (_, i) => calendarDate(shownYear, shownMonth, i + 1)),
  ];

  function select(date: CalendarDate) {
    setMonthsAhead(0); // the shown month is now the selected month
    onSelect(date);
  }

  return (
    <View>
      <View style={styles.header}>
        <ArrowButton label="Previous month" arrow="‹" onPress={() => setMonthsAhead(monthsAhead - 1)} />
        <AppText style={styles.month}>{monthAndYear(shown)}</AppText>
        <ArrowButton label="Next month" arrow="›" onPress={() => setMonthsAhead(monthsAhead + 1)} />
      </View>
      <View style={styles.grid}>
        {WEEKDAYS.map((day) => (
          <View key={day} style={styles.cell} aria-hidden>
            <AppText muted style={styles.weekday}>{day}</AppText>
          </View>
        ))}
        {cells.map((date, index) =>
          date === null ? (
            <View key={`blank-${index}`} style={styles.cell} />
          ) : (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityLabel={longDate(date)}
              accessibilityState={{ selected: date === selected }}
              onPress={() => select(date)}
              style={styles.cell}
            >
              <View style={[styles.date, date === selected && { backgroundColor: accent }]}>
                <AppText style={date === selected && [styles.selected, { color: onAccent }]}>
                  {Number(date.slice(8))}
                </AppText>
              </View>
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}

function ArrowButton({ label, arrow, onPress }: { label: string; arrow: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.arrow}>
      <AppText style={styles.arrowText}>{arrow}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontFamily: FONT.sign, fontSize: 22, lineHeight: 27 },
  arrow: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 30, lineHeight: 36 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  date: {
    minWidth: 42,
    minHeight: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: { fontFamily: FONT.medium, fontSize: 14 },
  selected: { fontFamily: FONT.bold },
});
