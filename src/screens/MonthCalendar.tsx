import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { calendarDate, type CalendarDate, longDate, monthAndYear } from '@/itinerary/calendarDate';

import { AppText } from './ui';

interface Props {
  selected: CalendarDate;
  onSelect: (date: CalendarDate) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function MonthCalendar({ selected, onSelect }: Props) {
  const { colors } = useTheme();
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
            <AppText style={styles.weekday}>{day}</AppText>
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
              style={[styles.cell, date === selected && { backgroundColor: colors.primary }]}
            >
              <AppText style={date === selected && styles.selected}>{Number(date.slice(8))}</AppText>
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
  month: { fontWeight: '600' },
  arrow: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  weekday: { fontSize: 13, opacity: 0.7 },
  selected: { color: '#fff', fontWeight: '700' },
});
