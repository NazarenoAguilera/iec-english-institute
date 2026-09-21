import { compareByLastName, listName } from "@/lib/names";
import { KIND_LABEL, PERIODS, SPECIALS, gradeKey, periodForMonth } from "@/lib/grading";

export type GradesExportColumn = {
  id: string;
  /** Encabezado superior (agrupa columnas): módulo, parcial, final o "Notas especiales". */
  group: string;
  label: string;
  kind: "grade" | "absences";
};

export type GradesExportCell = { tenths: number; retaken: boolean };

export type GradesExportRow = {
  name: string;
  dropped: boolean;
  cells: Record<string, GradesExportCell | undefined>;
  absences: Record<string, number>;
};

export type GradesExportModel = {
  groupName: string;
  year: number;
  columns: GradesExportColumn[];
  rows: GradesExportRow[];
};

export type GradesExportInput = {
  group: { name: string; year: number };
  enrollments: {
    id: string;
    status: string;
    student: { firstName: string; lastName: string };
    grades: { key: string; value: number; retaken: boolean }[];
  }[];
  /** Fechas (medianoche UTC) de las clases dadas, con su inscripción faltante. */
  absences: { enrollmentId: string; date: Date }[];
};

/** Las columnas replican la planilla de la pantalla: cada mes con sus notas y sus inasistencias. */
export function gradesColumns(): GradesExportColumn[] {
  const columns: GradesExportColumn[] = [];
  for (const period of PERIODS) {
    const group = `${period.label} · ${period.month}`;
    for (const kind of period.kinds) {
      columns.push({ id: gradeKey(period.id, kind), group, label: KIND_LABEL[kind], kind: "grade" });
    }
    columns.push({ id: `${period.id}:I`, group, label: "Inasistencias", kind: "absences" });
  }
  for (const special of SPECIALS) {
    columns.push({ id: special.key, group: "Notas especiales", label: special.label, kind: "grade" });
  }
  return columns;
}

export function buildGradesModel(input: GradesExportInput): GradesExportModel {
  const absencesByEnrollment = new Map<string, Record<string, number>>();
  for (const absence of input.absences) {
    const period = periodForMonth(absence.date.getUTCMonth());
    if (!period) continue;
    const counts = absencesByEnrollment.get(absence.enrollmentId) ?? {};
    counts[period.id] = (counts[period.id] ?? 0) + 1;
    absencesByEnrollment.set(absence.enrollmentId, counts);
  }

  const rows = [...input.enrollments]
    .sort((a, b) => compareByLastName(a.student, b.student))
    .map((enrollment): GradesExportRow => {
      const cells: GradesExportRow["cells"] = {};
      for (const grade of enrollment.grades) {
        cells[grade.key] = { tenths: grade.value, retaken: grade.retaken };
      }
      return {
        name: listName(enrollment.student.firstName, enrollment.student.lastName),
        dropped: enrollment.status === "DROPPED",
        cells,
        absences: absencesByEnrollment.get(enrollment.id) ?? {},
      };
    });

  return { groupName: input.group.name, year: input.group.year, columns: gradesColumns(), rows };
}
