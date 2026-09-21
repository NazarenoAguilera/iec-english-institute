import { addDays, dateKey, dayInRange, weekdayOf } from "@/lib/dates";

const MAX_CLOSED_RANGE_DAYS = 400;

/** Claves YYYY-MM-DD de todos los días sin clases (feriados y recesos, con sus rangos expandidos). */
export function closedDaySet(events: { date: Date; endDate: Date | null }[]): Set<string> {
  const closed = new Set<string>();
  for (const event of events) {
    const end = event.endDate ?? event.date;
    let day = event.date;
    for (let i = 0; i <= MAX_CLOSED_RANGE_DAYS && day.getTime() <= end.getTime(); i++) {
      closed.add(dateKey(day));
      day = addDays(day, 1);
    }
  }
  return closed;
}

type CalendarBounds = { start: Date; end: Date } | null;

function isClassDay(day: Date, weekdays: number[], closed: Set<string>, bounds: CalendarBounds): boolean {
  if (!weekdays.includes(weekdayOf(day))) return false;
  if (closed.has(dateKey(day))) return false;
  if (bounds && !dayInRange(day, bounds.start, bounds.end)) return false;
  return true;
}

/** Fechas en que el grupo debería tener clase dentro de un mes. */
export function classDatesInMonth(params: {
  year: number;
  month: number;
  weekdays: number[];
  closed: Set<string>;
  bounds: CalendarBounds;
}): Date[] {
  const { year, month, weekdays, closed, bounds } = params;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const dates: Date[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(Date.UTC(year, month, day));
    if (isClassDay(date, weekdays, closed, bounds)) dates.push(date);
  }
  return dates;
}

export const OVERDUE_AFTER_DAYS = 14;

/**
 * ¿Hay que recordarle al profesor que cargue asistencia? Cuenta solo días
 * hábiles (sin feriados ni recesos, dentro del ciclo lectivo) desde la última
 * carga, para no reclamar después de las vacaciones, y exige que haya habido
 * al menos una clase desde entonces.
 */
export function isAttendanceOverdue(params: {
  lastRecorded: Date;
  today: Date;
  weekdays: number[];
  closed: Set<string>;
  bounds: CalendarBounds;
}): boolean {
  const { lastRecorded, today, weekdays, closed, bounds } = params;
  if (!bounds || !dayInRange(today, bounds.start, bounds.end) || closed.has(dateKey(today))) return false;

  let activeDays = 0;
  let classSinceLastRecord = false;

  for (let day = addDays(lastRecorded, 1); day.getTime() <= today.getTime(); day = addDays(day, 1)) {
    const inSchool = dayInRange(day, bounds.start, bounds.end) && !closed.has(dateKey(day));
    if (!inSchool) continue;

    activeDays += 1;
    if (day.getTime() < today.getTime() && isClassDay(day, weekdays, closed, bounds)) {
      classSinceLastRecord = true;
    }
  }

  return activeDays > OVERDUE_AFTER_DAYS && classSinceLastRecord;
}
