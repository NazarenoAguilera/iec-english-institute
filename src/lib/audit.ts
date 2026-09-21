import { dateKey, formatDateShort } from "@/lib/dates";
import { formatGrade, gradeLabel } from "@/lib/grading";

/** Una línea del historial, lista para guardar (sin quién la hizo ni de qué grupo: eso lo agrega quien guarda). */
export type AuditEntry = {
  kind: "GRADE" | "ATTENDANCE";
  studentId: string | null;
  studentName: string | null;
  summary: string;
};

export type StudentRef = { studentId: string; name: string };

const ref = (students: Map<string, StudentRef>, enrollmentId: string) => students.get(enrollmentId);

/* ---------- notas ---------- */

export type GradeWrite = { enrollmentId: string; key: string; tenths: number | null; retaken: boolean };
export type GradeBefore = { value: number; retaken: boolean };

export const gradeCellId = (enrollmentId: string, key: string) => `${enrollmentId}|${key}`;

/** Compara lo que había con lo que se guarda y describe solo lo que realmente cambió. */
export function gradeAuditEntries(params: {
  writes: GradeWrite[];
  before: Map<string, GradeBefore>;
  students: Map<string, StudentRef>;
}): AuditEntry[] {
  const entries: AuditEntry[] = [];

  for (const write of params.writes) {
    const student = ref(params.students, write.enrollmentId);
    if (!student) continue;

    const previous = params.before.get(gradeCellId(write.enrollmentId, write.key));
    const label = gradeLabel(write.key);
    let summary: string | null = null;

    if (write.tenths === null) {
      if (previous) summary = `${label}: borró la nota ${formatGrade(previous.value)}`;
    } else if (!previous) {
      summary = `${label}: cargó ${formatGrade(write.tenths)}${write.retaken ? " (recuperatorio)" : ""}`;
    } else if (previous.value !== write.tenths) {
      summary = `${label}: cambió de ${formatGrade(previous.value)} a ${formatGrade(write.tenths)}${
        write.retaken ? " (recuperatorio)" : ""
      }`;
    } else if (previous.retaken !== write.retaken) {
      summary = write.retaken
        ? `${label}: marcó la nota ${formatGrade(write.tenths)} como recuperatorio`
        : `${label}: quitó la marca de recuperatorio de la nota ${formatGrade(write.tenths)}`;
    }

    if (summary) entries.push({ kind: "GRADE", studentId: student.studentId, studentName: student.name, summary });
  }

  return entries;
}

/* ---------- asistencia ---------- */

export type AttendanceDay = { date: Date; held: boolean; absences: { enrollmentId: string; justified: boolean }[] };

const day = (date: Date) => formatDateShort(date).slice(0, 5);
const absenceWord = (justified: boolean) => (justified ? "justificada" : "injustificada");

/**
 * Describe lo que cambió en una carga de asistencia: clases nuevas, clases sin
 * dictar, y faltas cargadas, cambiadas o quitadas. Guardar de nuevo lo mismo no
 * genera nada.
 */
export function attendanceAuditEntries(params: {
  days: AttendanceDay[];
  /** Fecha (YYYY-MM-DD) -> si la clase ya estaba registrada, y si se había dictado. */
  beforeSessions: Map<string, { held: boolean }>;
  /** `enrollmentId|YYYY-MM-DD` -> si la falta ya estaba cargada, y si era justificada. */
  beforeAbsences: Map<string, boolean>;
  students: Map<string, StudentRef>;
}): AuditEntry[] {
  const entries: AuditEntry[] = [];
  const general = (summary: string): AuditEntry => ({ kind: "ATTENDANCE", studentId: null, studentName: null, summary });
  const forStudent = (enrollmentId: string, summary: string): AuditEntry | null => {
    const student = ref(params.students, enrollmentId);
    return student ? { kind: "ATTENDANCE", studentId: student.studentId, studentName: student.name, summary } : null;
  };

  const newlyRecorded: string[] = [];

  for (const d of params.days) {
    const key = dateKey(d.date);
    const before = params.beforeSessions.get(key);

    if (!before && d.held) newlyRecorded.push(day(d.date));
    if (!before && !d.held) entries.push(general(`Clase del ${day(d.date)}: marcó que no hubo clase`));
    if (before && before.held && !d.held) entries.push(general(`Clase del ${day(d.date)}: marcó que no hubo clase`));
    if (before && !before.held && d.held) entries.push(general(`Clase del ${day(d.date)}: la marcó como dictada`));

    const after = new Map(d.absences.map((a) => [a.enrollmentId, a.justified]));

    for (const [enrollmentId, justified] of after) {
      const previous = params.beforeAbsences.get(`${enrollmentId}|${key}`);
      let summary: string | null = null;
      if (previous === undefined) summary = `Falta del ${day(d.date)}: cargó una falta ${absenceWord(justified)}`;
      else if (previous !== justified) {
        summary = `Falta del ${day(d.date)}: cambió de ${absenceWord(previous)} a ${absenceWord(justified)}`;
      }
      const entry = summary ? forStudent(enrollmentId, summary) : null;
      if (entry) entries.push(entry);
    }

    for (const [cell, justified] of params.beforeAbsences) {
      const [enrollmentId, cellDay] = cell.split("|");
      if (cellDay !== key || after.has(enrollmentId)) continue;
      const entry = forStudent(enrollmentId, `Falta del ${day(d.date)}: quitó la falta ${absenceWord(justified)}`);
      if (entry) entries.push(entry);
    }
  }

  if (newlyRecorded.length > 0) {
    const list = newlyRecorded.join(", ");
    entries.unshift(
      general(
        newlyRecorded.length === 1
          ? `Registró la asistencia de la clase del ${list}`
          : `Registró la asistencia de ${newlyRecorded.length} clases: ${list}`,
      ),
    );
  }

  return entries;
}
