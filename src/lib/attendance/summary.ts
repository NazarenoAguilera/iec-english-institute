import { MONTHLY_LIMIT } from "@/lib/attendance/alerts";

export type AbsenceRecord = { date: Date; justified: boolean };

export type AbsenceSummary = {
  /** Faltas del año, contando las justificadas: para los avisos pesan igual. */
  year: number;
  month: number;
  justifiedThisMonth: number;
  /** Cuántas faltas más caben este mes antes de que salte el aviso. */
  remainingThisMonth: number;
  /** Ya está a una falta del aviso mensual. */
  nearLimit: boolean;
  /** Ya llegó al límite del mes. */
  atLimit: boolean;
};

/**
 * Resumen de las faltas del alumno para mostrarle en su inicio.
 *
 * Hasta ahora el alumno solo veía sus faltas entrando al detalle de cada grupo, así que se enteraba
 * del problema cuando ya le había llegado el aviso. Esto se lo pone adelante: cuántas lleva y
 * cuántas le quedan antes de que salte.
 *
 * Las justificadas se cuentan igual que el resto, porque así funcionan los avisos del instituto;
 * se informan aparte solo para que el número no lo sorprenda.
 */
export function summarizeAbsences(absences: AbsenceRecord[], today: Date): AbsenceSummary {
  const currentMonth = monthKey(today);
  const ofMonth = absences.filter((absence) => monthKey(absence.date) === currentMonth);

  const month = ofMonth.length;
  return {
    year: absences.length,
    month,
    justifiedThisMonth: ofMonth.filter((absence) => absence.justified).length,
    remainingThisMonth: Math.max(MONTHLY_LIMIT - month, 0),
    nearLimit: month === MONTHLY_LIMIT - 1,
    atLimit: month >= MONTHLY_LIMIT,
  };
}

/** Año y mes en UTC, que es como se guardan las fechas de asistencia. */
function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
