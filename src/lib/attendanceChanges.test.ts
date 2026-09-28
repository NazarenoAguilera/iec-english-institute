import { describe, expect, it } from "vitest";
import { hasAttendanceChanges, type AttendanceMark } from "./attendanceChanges";

const marks = (entries: Record<string, AttendanceMark>) => entries;
const base = {
  marks: marks({ "e1|2026-03-02": "A" }),
  initialMarks: marks({ "e1|2026-03-02": "A" }),
  held: { "2026-03-02": true },
  initialHeld: { "2026-03-02": true },
};

describe("hasAttendanceChanges", () => {
  it("no avisa cuando nada se tocó", () => {
    expect(hasAttendanceChanges(base)).toBe(false);
  });

  it("avisa cuando se carga una falta nueva", () => {
    expect(
      hasAttendanceChanges({ ...base, marks: marks({ "e1|2026-03-02": "A", "e2|2026-03-02": "A" }) })
    ).toBe(true);
  });

  it("avisa cuando se borra una falta", () => {
    expect(hasAttendanceChanges({ ...base, marks: {} })).toBe(true);
  });

  it("avisa cuando una falta pasa de injustificada a justificada", () => {
    expect(hasAttendanceChanges({ ...base, marks: marks({ "e1|2026-03-02": "J" }) })).toBe(true);
  });

  it("avisa cuando se marca que un día no hubo clase", () => {
    expect(hasAttendanceChanges({ ...base, held: { "2026-03-02": false } })).toBe(true);
  });

  it("avisa cuando se agrega una fecha a mano, aunque no tenga faltas", () => {
    expect(hasAttendanceChanges({ ...base, extraDates: ["2026-03-09"] })).toBe(true);
  });

  it("no avisa si se marcó y se desmarcó la misma casilla", () => {
    // Al desmarcar se borra la clave, así que el objeto vuelve a tener el mismo contenido.
    const marcada = { ...base.marks, "e2|2026-03-02": "A" as AttendanceMark };
    const { "e2|2026-03-02": _quitada, ...desmarcada } = marcada;
    expect(hasAttendanceChanges({ ...base, marks: desmarcada })).toBe(false);
  });

  it("no le da importancia al orden de las claves", () => {
    expect(
      hasAttendanceChanges({
        ...base,
        marks: marks({ "e2|2026-03-02": "J", "e1|2026-03-02": "A" }),
        initialMarks: marks({ "e1|2026-03-02": "A", "e2|2026-03-02": "J" }),
      })
    ).toBe(false);
  });

  it("trata una casilla vacía igual que una ausente", () => {
    expect(
      hasAttendanceChanges({ ...base, marks: { ...base.marks, "e2|2026-03-02": undefined } })
    ).toBe(false);
  });

  it("trata una fecha sin dato de dictado igual que una con clase", () => {
    // La grilla muestra las fechas nuevas como dictadas mientras nadie las desmarque.
    expect(hasAttendanceChanges({ ...base, held: {}, initialHeld: { "2026-03-02": true } })).toBe(false);
    expect(hasAttendanceChanges({ ...base, held: {}, initialHeld: { "2026-03-02": false } })).toBe(true);
  });
});
