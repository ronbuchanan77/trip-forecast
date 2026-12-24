import type { CalendarDate } from './calendarDate';

export interface Trip {
  id: number;
  name: string;
  startDate: CalendarDate;
}
