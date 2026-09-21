/** Nombre de cada trabajo de la tarea diaria, como se lo muestra a la administración. */
export const JOB_LABELS: Record<string, { label: string; unit: string }> = {
  eventReminders: { label: "Avisos de fechas de evaluación", unit: "eventos avisados" },
  attendanceReminders: { label: "Recordatorios de asistencia a profesores", unit: "grupos recordados" },
  feeReminders: { label: "Avisos de cuota y derecho de examen", unit: "avisos enviados" },
  notificationCleanup: { label: "Limpieza de avisos vencidos", unit: "avisos borrados" },
};

export type JobSummary = { key: string; label: string; unit: string; ok: boolean; count?: number; error?: string };

type RawResult = { ok: true; count: number } | { ok: false; error: string };

const MAX_ERROR_LENGTH = 300;

/** Pasa el resultado crudo de la tarea diaria a un resumen que se puede guardar y mostrar. */
export function summarizeJobs(results: Record<string, unknown>): JobSummary[] {
  return Object.entries(JOB_LABELS).flatMap(([key, info]) => {
    const raw = results[key] as RawResult | undefined;
    if (!raw) return [];
    return [
      raw.ok
        ? { key, ...info, ok: true, count: raw.count }
        : { key, ...info, ok: false, error: raw.error.slice(0, MAX_ERROR_LENGTH) },
    ];
  });
}

/** Si pasan más de 36 horas sin corridas, algo no está funcionando (debería correr una vez por día). */
export const STALE_AFTER_HOURS = 36;

export type JobHealth = "ok" | "failed" | "stale" | "never";

export function jobHealth(lastRun: { startedAt: Date; ok: boolean } | null, now: Date = new Date()): JobHealth {
  if (!lastRun) return "never";
  if (now.getTime() - lastRun.startedAt.getTime() > STALE_AFTER_HOURS * 3_600_000) return "stale";
  return lastRun.ok ? "ok" : "failed";
}

/** "hace 3 horas", "hace 2 días". */
export function timeAgoEs(from: Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - from.getTime()) / 60_000));
  if (minutes < 1) return "hace instantes";
  if (minutes < 60) return `hace ${minutes} minuto${minutes === 1 ? "" : "s"}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} hora${hours === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  return `hace ${days} día${days === 1 ? "" : "s"}`;
}

/** Texto de la notificación para la administración cuando alguna tarea falla. */
export function failureMessage(jobs: JobSummary[]): string {
  const failed = jobs.filter((job) => !job.ok).map((job) => job.label);
  return `La tarea automática de hoy tuvo errores en: ${failed.join(", ")}. Algunos avisos pueden no haberse enviado.`;
}

/** Lee el resultado guardado de una corrida; devuelve null si no tiene el formato esperado. */
export function parseRunResults(value: unknown): { date: string; jobs: JobSummary[] } | null {
  if (typeof value !== "object" || value === null) return null;
  const { date, jobs } = value as { date?: unknown; jobs?: unknown };
  if (typeof date !== "string" || !Array.isArray(jobs)) return null;

  const valid = jobs.filter(
    (job): job is JobSummary =>
      typeof job === "object" &&
      job !== null &&
      typeof (job as JobSummary).key === "string" &&
      typeof (job as JobSummary).label === "string" &&
      typeof (job as JobSummary).ok === "boolean",
  );
  return { date, jobs: valid };
}
