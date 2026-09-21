import { dateKey } from "@/lib/dates";
import { compareByLastName, listName } from "@/lib/names";
import { classDatesInMonth } from "@/lib/attendance/schedule";

export type AttendanceMark = "" | "A" | "J" | "-";

export type AttendanceColumn = {
  date: string;
  monthIndex: number;
  held: boolean;
};

export type AttendanceExportRow = {
  name: string;
  dropped: boolean;
  marks: AttendanceMark[];
  unjustified: number;
  justified: number;
};

export type AttendanceExportModel = {
  groupName: string;
  year: number;
  columns: AttendanceColumn[];
  rows: AttendanceExportRow[];
};

export type AttendanceExportInput = {
  group: { name: string; year: number; weekdays: number[] };
  enrollments: { id: string; status: string; student: { firstName: string; lastName: string } }[];
  sessions: { date: Date; held: boolean; absences: { enrollmentId: string; justified: boolean }[] }[];
  closed: Set<string>;
  bounds: { start: Date; end: Date } | null;
  /** Hoy (medianoche UTC, fecha de Argentina): no se exportan clases futuras. */
  today: Date;
};

/**
 * Planilla anual de asistencia de un grupo: una columna por clase dada hasta hoy
 * (las programadas más cualquier clase extra que se haya cargado) y una fila por
 * alumno. "Presente" queda vacío, igual que en la pantalla de asistencia.
 */
export function buildAttendanceModel(input: AttendanceExportInput): AttendanceExportModel {
  const { group, enrollments, sessions, closed, bounds, today } = input;
  const todayKey = dateKey(today);
  const sessionByDate = new Map(sessions.map((s) => [dateKey(s.date), s]));

  const dates = new Set<string>(sessionByDate.keys());
  for (let month = 0; month < 12; month++) {
    for (const date of classDatesInMonth({ year: group.year, month, weekdays: group.weekdays, closed, bounds })) {
      dates.add(dateKey(date));
    }
  }

  const columns: AttendanceColumn[] = [...dates]
    .filter((date) => date <= todayKey)
    .sort()
    .map((date) => ({
      date,
      monthIndex: Number(date.slice(5, 7)) - 1,
      held: sessionByDate.get(date)?.held ?? true,
    }));

  const absenceByCell = new Map<string, boolean>();
  for (const session of sessions) {
    if (!session.held) continue;
    for (const absence of session.absences) {
      absenceByCell.set(`${absence.enrollmentId}|${dateKey(session.date)}`, absence.justified);
    }
  }

  const rows = [...enrollments]
    .sort((a, b) => compareByLastName(a.student, b.student))
    .map((enrollment): AttendanceExportRow => {
      let unjustified = 0;
      let justified = 0;
      const marks = columns.map((column): AttendanceMark => {
        if (!column.held) return "-";
        const isJustified = absenceByCell.get(`${enrollment.id}|${column.date}`);
        if (isJustified === undefined) return "";
        if (isJustified) {
          justified += 1;
          return "J";
        }
        unjustified += 1;
        return "A";
      });
      return {
        name: listName(enrollment.student.firstName, enrollment.student.lastName),
        dropped: enrollment.status === "DROPPED",
        marks,
        unjustified,
        justified,
      };
    });

  return { groupName: group.name, year: group.year, columns, rows };
}
