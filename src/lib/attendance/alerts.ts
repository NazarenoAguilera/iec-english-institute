import { addDays, dateKey, monthKey } from "@/lib/dates";

export const CONSECUTIVE_LIMIT = 4;
export const MONTHLY_LIMIT = 5;
export const MAX_ALERTS = 3;
export const RECENT_DAYS = 14;

export type HeldSession = { id: string; date: Date };
export type AlertReason = "CONSECUTIVE" | "MONTHLY";
export type Trigger = { reason: AlertReason; month: string; date: Date };

/**
 * Recorre las clases dictadas (en orden) y devuelve cada vez que un alumno
 * llega a 4 faltas seguidas o a 5 faltas dentro de un mismo mes. Las
 * justificadas cuentan igual que cualquier otra falta.
 */
export function findTriggers(sessions: HeldSession[], absentSessionIds: Set<string>): Trigger[] {
  const triggers: Trigger[] = [];
  const perMonth = new Map<string, number>();
  let streak = 0;

  for (const session of sessions) {
    if (!absentSessionIds.has(session.id)) {
      streak = 0;
      continue;
    }

    const month = monthKey(session.date);
    streak += 1;
    if (streak === CONSECUTIVE_LIMIT) triggers.push({ reason: "CONSECUTIVE", month, date: session.date });

    const count = (perMonth.get(month) ?? 0) + 1;
    perMonth.set(month, count);
    if (count === MONTHLY_LIMIT) triggers.push({ reason: "MONTHLY", month, date: session.date });
  }

  return triggers;
}

/**
 * Decide si hay que avisar ahora. Reglas: como máximo un aviso por mes, hasta
 * 3 en total (el primero y dos más); si el alumno vuelve a asistir el conteo
 * arranca de nuevo; no se avisa por alumnos dados de baja ni por faltas viejas.
 */
export function chooseAlert(params: {
  sessions: HeldSession[];
  absentSessionIds: Set<string>;
  alerts: { month: string; createdAt: Date }[];
  today: Date;
  active: boolean;
}): Trigger | null {
  const { sessions, absentSessionIds, alerts, today, active } = params;
  if (!active) return null;

  const attended = sessions.filter((s) => !absentSessionIds.has(s.id));
  const lastAttended = attended.length > 0 ? attended[attended.length - 1].date : null;
  const sinceReturn = lastAttended
    ? alerts.filter((a) => a.createdAt.getTime() > addDays(lastAttended, 1).getTime())
    : alerts;
  if (sinceReturn.length >= MAX_ALERTS) return null;

  const alertedMonths = new Set(alerts.map((a) => a.month));
  const recentSince = dateKey(addDays(today, -RECENT_DAYS));

  const candidates = findTriggers(sessions, absentSessionIds)
    .filter((t) => dateKey(t.date) >= recentSince && !alertedMonths.has(t.month))
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  return candidates[0] ?? null;
}
