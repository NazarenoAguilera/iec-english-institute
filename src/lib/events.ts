import type { EventType } from "@prisma/client";
import type { BadgeTone } from "@/components/ui";
import { dayInRange, weekdayOf } from "@/lib/dates";

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  EXAM: "Examen",
  PRE_EXAM: "Pre-examen",
  PRACTICAL: "Trabajo práctico",
  LISTENING: "Listening",
  PARCIAL: "Parcial",
  FINAL: "Final",
  CONFERENCE: "Conferencia",
  READING: "Lectura",
  HOLIDAY: "Feriado",
  NO_CLASSES: "Sin clases",
  OTHER: "Otro",
};

export const EVENT_TYPE_TONE: Record<EventType, BadgeTone> = {
  EXAM: "red",
  PRE_EXAM: "amber",
  PRACTICAL: "sky",
  LISTENING: "indigo",
  PARCIAL: "red",
  FINAL: "red",
  CONFERENCE: "emerald",
  READING: "emerald",
  HOLIDAY: "slate",
  NO_CLASSES: "slate",
  OTHER: "slate",
};

/** Colores de los chips dentro de la grilla mensual. */
export const EVENT_TYPE_CHIP: Record<EventType, string> = {
  EXAM: "bg-red-100 text-red-800",
  PRE_EXAM: "bg-amber-100 text-amber-800",
  PRACTICAL: "bg-brand-100 text-accent-strong",
  LISTENING: "bg-indigo-100 text-indigo-800",
  PARCIAL: "bg-red-100 text-red-800",
  FINAL: "bg-red-100 text-red-800",
  CONFERENCE: "bg-emerald-100 text-emerald-800",
  READING: "bg-emerald-100 text-emerald-800",
  HOLIDAY: "bg-slate-200 text-slate-700",
  NO_CLASSES: "bg-slate-200 text-slate-700",
  OTHER: "bg-slate-100 text-slate-700",
};

/** Puntos de color para la grilla en pantallas chicas. */
export const EVENT_TYPE_DOT: Record<EventType, string> = {
  EXAM: "bg-red-500",
  PRE_EXAM: "bg-amber-500",
  PRACTICAL: "bg-brand-500",
  LISTENING: "bg-indigo-500",
  PARCIAL: "bg-red-500",
  FINAL: "bg-red-500",
  CONFERENCE: "bg-emerald-500",
  READING: "bg-emerald-500",
  HOLIDAY: "bg-slate-400",
  NO_CLASSES: "bg-slate-400",
  OTHER: "bg-slate-400",
};

export const EVENT_TYPES = Object.keys(EVENT_TYPE_LABEL) as EventType[];

/** Feriados y recesos: definen los dias sin clases de todo el instituto. */
export function isNonClassType(type: EventType): boolean {
  return type === "HOLIDAY" || type === "NO_CLASSES";
}

/** Los avisos se mandan para fechas academicas; un feriado no necesita notificacion. */
export function isNotifiableType(type: EventType): boolean {
  return !isNonClassType(type);
}

export type EventLike = {
  date: Date;
  endDate: Date | null;
  groupId: string | null;
  levelId: string | null;
  matchWeekday: boolean;
};

export type GroupLike = { id: string; levelId: string; weekdays: number[] };

/**
 * Un evento de nivel con `matchWeekday` (como los cronogramas, que traen una
 * fecha para lunes/miercoles y otra para martes/jueves) solo aplica a los
 * grupos que cursan ese dia de la semana.
 */
export function eventAppliesToGroup(event: EventLike, group: GroupLike): boolean {
  if (event.groupId) return event.groupId === group.id;
  if (event.levelId) {
    if (event.levelId !== group.levelId) return false;
    if (!event.matchWeekday) return true;
    return group.weekdays.includes(weekdayOf(event.date));
  }
  return true;
}

/** Filtro final de visibilidad para una persona que pertenece a `groups`. */
export function eventVisibleToGroups(event: EventLike, groups: GroupLike[]): boolean {
  if (!event.groupId && !event.levelId) return true;
  return groups.some((group) => eventAppliesToGroup(event, group));
}

export function eventsOnDay<T extends Pick<EventLike, "date" | "endDate">>(events: T[], day: Date): T[] {
  return events.filter((event) => dayInRange(day, event.date, event.endDate));
}

export type ScopeValue = { kind: "institute" } | { kind: "level"; id: string } | { kind: "group"; id: string };

export function parseScope(value: string): ScopeValue | null {
  if (value === "institute") return { kind: "institute" };
  const [kind, id] = value.split(":");
  if ((kind === "level" || kind === "group") && id) return { kind, id };
  return null;
}
