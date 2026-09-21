import { describe, expect, it } from "vitest";
import {
  attendanceAuditEntries,
  gradeAuditEntries,
  gradeCellId,
  type AttendanceDay,
  type GradeBefore,
  type StudentRef,
} from "@/lib/audit";
import { gradeLabel } from "@/lib/grading";

const students = new Map<string, StudentRef>([
  ["e1", { studentId: "s1", name: "Acosta, Ana" }],
  ["e2", { studentId: "s2", name: "Zapata, Bruno" }],
]);
const d = (key: string) => new Date(`${key}T00:00:00.000Z`);

describe("gradeLabel", () => {
  it("names monthly, parcial/final and special grades", () => {
    expect(gradeLabel("M1:E")).toBe("Módulo 1 · Escrita");
    expect(gradeLabel("M5:TP")).toBe("Módulo 5 · Trabajo práctico");
    expect(gradeLabel("PARCIAL:O")).toBe("Parcial · Oral");
    expect(gradeLabel("LEC2")).toBe("Lectura 2");
    expect(gradeLabel("???")).toBe("???");
  });
});

describe("gradeAuditEntries", () => {
  const before = new Map<string, GradeBefore>([
    [gradeCellId("e1", "M1:E"), { value: 70, retaken: false }],
    [gradeCellId("e1", "M1:O"), { value: 85, retaken: false }],
    [gradeCellId("e1", "M1:A"), { value: 40, retaken: true }],
  ]);

  it("describes a new grade, a changed grade, a deleted grade and retake marks", () => {
    const entries = gradeAuditEntries({
      students,
      before,
      writes: [
        { enrollmentId: "e2", key: "M1:E", tenths: 100, retaken: false }, // nueva
        { enrollmentId: "e1", key: "M1:E", tenths: 85, retaken: true }, // cambió, recuperatorio
        { enrollmentId: "e1", key: "M1:O", tenths: null, retaken: false }, // borrada
        { enrollmentId: "e1", key: "M1:A", tenths: 40, retaken: false }, // quitó marca
      ],
    });

    expect(entries.map((e) => e.summary)).toEqual([
      "Módulo 1 · Escrita: cargó 10",
      "Módulo 1 · Escrita: cambió de 7 a 8,5 (recuperatorio)",
      "Módulo 1 · Oral: borró la nota 8,5",
      "Módulo 1 · Audición: quitó la marca de recuperatorio de la nota 4",
    ]);
    expect(entries[0]).toMatchObject({ kind: "GRADE", studentId: "s2", studentName: "Zapata, Bruno" });
  });

  it("ignores writes that change nothing and deletions of grades that never existed", () => {
    const entries = gradeAuditEntries({
      students,
      before,
      writes: [
        { enrollmentId: "e1", key: "M1:E", tenths: 70, retaken: false },
        { enrollmentId: "e2", key: "M2:E", tenths: null, retaken: false },
      ],
    });
    expect(entries).toEqual([]);
  });
});

describe("attendanceAuditEntries", () => {
  const empty = { beforeSessions: new Map<string, { held: boolean }>(), beforeAbsences: new Map<string, boolean>(), students };

  it("summarizes new classes once and lists each absence loaded", () => {
    const days: AttendanceDay[] = [
      { date: d("2026-10-05"), held: true, absences: [{ enrollmentId: "e1", justified: false }] },
      { date: d("2026-10-07"), held: true, absences: [{ enrollmentId: "e1", justified: true }] },
    ];
    const entries = attendanceAuditEntries({ ...empty, days });

    expect(entries.map((e) => e.summary)).toEqual([
      "Registró la asistencia de 2 clases: 05/10, 07/10",
      "Falta del 05/10: cargó una falta injustificada",
      "Falta del 07/10: cargó una falta justificada",
    ]);
    expect(entries[1]).toMatchObject({ studentId: "s1", studentName: "Acosta, Ana" });
    expect(entries[0].studentId).toBeNull();
  });

  it("describes changed and removed absences and a class marked as not held", () => {
    const entries = attendanceAuditEntries({
      students,
      days: [
        { date: d("2026-10-05"), held: true, absences: [{ enrollmentId: "e1", justified: true }] }, // cambió A -> J, e2 quitada
        { date: d("2026-10-07"), held: false, absences: [] }, // pasó a sin clase; su falta se quita
      ],
      beforeSessions: new Map([
        ["2026-10-05", { held: true }],
        ["2026-10-07", { held: true }],
      ]),
      beforeAbsences: new Map([
        ["e1|2026-10-05", false],
        ["e2|2026-10-05", false],
        ["e1|2026-10-07", true],
      ]),
    });

    expect(entries.map((e) => e.summary)).toEqual([
      "Falta del 05/10: cambió de injustificada a justificada",
      "Falta del 05/10: quitó la falta injustificada",
      "Clase del 07/10: marcó que no hubo clase",
      "Falta del 07/10: quitó la falta justificada",
    ]);
  });

  it("does not log anything when the same attendance is saved again", () => {
    const entries = attendanceAuditEntries({
      students,
      days: [{ date: d("2026-10-05"), held: true, absences: [{ enrollmentId: "e1", justified: false }] }],
      beforeSessions: new Map([["2026-10-05", { held: true }]]),
      beforeAbsences: new Map([["e1|2026-10-05", false]]),
    });
    expect(entries).toEqual([]);
  });

  it("notes a class that was not held and is dictated again", () => {
    const entries = attendanceAuditEntries({
      students,
      days: [{ date: d("2026-10-05"), held: true, absences: [] }],
      beforeSessions: new Map([["2026-10-05", { held: false }]]),
      beforeAbsences: new Map(),
    });
    expect(entries.map((e) => e.summary)).toEqual(["Clase del 05/10: la marcó como dictada"]);
  });

  it("marks a brand new class that was not held", () => {
    const entries = attendanceAuditEntries({ ...empty, days: [{ date: d("2026-10-05"), held: false, absences: [] }] });
    expect(entries.map((e) => e.summary)).toEqual(["Clase del 05/10: marcó que no hubo clase"]);
  });
});
