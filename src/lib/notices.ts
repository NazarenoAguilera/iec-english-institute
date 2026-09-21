import type { NotificationType } from "@prisma/client";
import { addDays, monthKey } from "@/lib/dates";

export type TemplateKey = "FEE_FIRST" | "FEE_SECOND" | "EXAM_FEE";

export const TEMPLATE_KEYS: TemplateKey[] = ["FEE_FIRST", "FEE_SECOND", "EXAM_FEE"];

export const TEMPLATE_INFO: Record<TemplateKey, { title: string; schedule: string; defaultBody: string }> = {
  FEE_FIRST: {
    title: "Primer aviso de la cuota",
    schedule: "El día 1 de cada mes, de marzo a diciembre, a las 12:00.",
    defaultBody:
      "Ya podés abonar la cuota de {mes} en el instituto. El vencimiento es el día 10. Si ya la abonaste, ignorá este aviso.",
  },
  FEE_SECOND: {
    title: "Recordatorio de la cuota",
    schedule: "El día 7 de cada mes, de marzo a diciembre, a las 12:00.",
    defaultBody:
      "Recordatorio: la cuota de {mes} vence el día 10. Si ya la abonaste, ignorá este aviso.",
  },
  EXAM_FEE: {
    title: "Derecho de examen final",
    schedule: "El día 1 de septiembre, octubre, noviembre y diciembre, a las 12:00.",
    defaultBody:
      "Recordá que ya podés ir abonando el derecho de examen final, que se paga aparte de la cuota.",
  },
};

export const MAX_TEMPLATE_LENGTH = 500;

const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** Reemplaza {mes} por el nombre del mes en minúscula (por ejemplo "octubre"). */
export function renderTemplate(body: string, monthIndex: number): string {
  return body.replace(/\{mes\}/gi, MONTH_NAMES[monthIndex] ?? "");
}

export type DueNotice = {
  template: TemplateKey;
  /** Clave única para no mandar dos veces el mismo aviso en el mismo mes. */
  logKey: string;
  type: NotificationType;
  expiresAt: Date;
};

/** Ventanas de envío: si un día falla el job, al siguiente todavía se envía. */
const FIRST_WINDOW = { from: 1, to: 6 };
const SECOND_WINDOW = { from: 7, to: 9 };
const FIRST_MONTH = 2; // marzo
const LAST_MONTH = 11; // diciembre
const EXAM_FEE_FIRST_MONTH = 8; // septiembre

/**
 * Avisos que corresponde mandar hoy (fecha de Argentina): la cuota el día 1 y el
 * día 7 de marzo a diciembre, y el derecho de examen el día 1 de septiembre a
 * diciembre. Vencen a la medianoche del día 10 (cuota) o a los 14 días (examen).
 */
export function dueFeeNotices(today: Date): DueNotice[] {
  const month = today.getUTCMonth();
  const day = today.getUTCDate();
  if (month < FIRST_MONTH || month > LAST_MONTH) return [];

  const key = monthKey(today);
  const dueDateEnd = new Date(Date.UTC(today.getUTCFullYear(), month, 11, 3, 0, 0)); // 00:00 del 11, hora argentina
  const due: DueNotice[] = [];

  if (day >= FIRST_WINDOW.from && day <= FIRST_WINDOW.to) {
    due.push({ template: "FEE_FIRST", logKey: `fee1-${key}`, type: "FEE_REMINDER", expiresAt: dueDateEnd });
    if (month >= EXAM_FEE_FIRST_MONTH) {
      due.push({
        template: "EXAM_FEE",
        logKey: `examfee-${key}`,
        type: "EXAM_FEE_REMINDER",
        expiresAt: addDays(today, 14),
      });
    }
  }
  if (day >= SECOND_WINDOW.from && day <= SECOND_WINDOW.to) {
    due.push({ template: "FEE_SECOND", logKey: `fee2-${key}`, type: "FEE_REMINDER", expiresAt: dueDateEnd });
  }

  return due;
}
