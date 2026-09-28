import { describe, expect, it } from "vitest";
import { MONTHLY_LIMIT } from "@/lib/attendance/alerts";
import { summarizeAbsences, type AbsenceRecord } from "@/lib/attendance/summary";

const hoy = new Date("2026-09-20T12:00:00.000Z");
const falta = (fecha: string, justified = false): AbsenceRecord => ({
  date: new Date(`${fecha}T00:00:00.000Z`),
  justified,
});

describe("summarizeAbsences", () => {
  it("devuelve todo en cero sin faltas", () => {
    const resumen = summarizeAbsences([], hoy);
    expect(resumen).toMatchObject({ year: 0, month: 0, justifiedThisMonth: 0, nearLimit: false, atLimit: false });
    expect(resumen.remainingThisMonth).toBe(MONTHLY_LIMIT);
  });

  it("separa las faltas del mes en curso de las del resto del año", () => {
    const resumen = summarizeAbsences(
      [falta("2026-03-04"), falta("2026-08-31"), falta("2026-09-02"), falta("2026-09-16")],
      hoy
    );
    expect(resumen.year).toBe(4);
    expect(resumen.month).toBe(2);
  });

  it("no mezcla el mismo mes de otro año", () => {
    expect(summarizeAbsences([falta("2025-09-10")], hoy).month).toBe(0);
  });

  it("cuenta las justificadas como faltas, pero las informa aparte", () => {
    const resumen = summarizeAbsences([falta("2026-09-02", true), falta("2026-09-09")], hoy);
    expect(resumen.month).toBe(2);
    expect(resumen.justifiedThisMonth).toBe(1);
  });

  it("avisa cuando queda una sola falta antes del límite", () => {
    const faltas = Array.from({ length: MONTHLY_LIMIT - 1 }, (_, i) => falta(`2026-09-0${i + 1}`));
    const resumen = summarizeAbsences(faltas, hoy);
    expect(resumen.nearLimit).toBe(true);
    expect(resumen.atLimit).toBe(false);
    expect(resumen.remainingThisMonth).toBe(1);
  });

  it("marca el límite alcanzado y no baja de cero al pasarse", () => {
    const faltas = Array.from({ length: MONTHLY_LIMIT + 2 }, (_, i) => falta(`2026-09-${String(i + 1).padStart(2, "0")}`));
    const resumen = summarizeAbsences(faltas, hoy);
    expect(resumen.atLimit).toBe(true);
    expect(resumen.nearLimit).toBe(false);
    expect(resumen.remainingThisMonth).toBe(0);
  });

  it("usa el mes en UTC, para que una falta del día 1 no se cuente en el mes anterior", () => {
    // En Argentina (UTC-3) esta fecha es el 31 de agosto a las 21 h, pero la asistencia se guarda en UTC.
    expect(summarizeAbsences([falta("2026-09-01")], hoy).month).toBe(1);
  });
});
