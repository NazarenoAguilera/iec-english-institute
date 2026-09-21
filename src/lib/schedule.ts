/** 1 = lunes ... 6 = sabado. */
export const WEEKDAYS = [
  { value: 1, label: "Lunes", short: "Lun" },
  { value: 2, label: "Martes", short: "Mar" },
  { value: 3, label: "Miércoles", short: "Mié" },
  { value: 4, label: "Jueves", short: "Jue" },
  { value: 5, label: "Viernes", short: "Vie" },
  { value: 6, label: "Sábado", short: "Sáb" },
] as const;

export function weekdayLabel(value: number): string {
  return WEEKDAYS.find((d) => d.value === value)?.label ?? "";
}

export function formatWeekdays(weekdays: number[]): string {
  const labels = [...weekdays].sort((a, b) => a - b).map(weekdayLabel).filter(Boolean);
  if (labels.length === 0) return "Sin días definidos";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} y ${labels[labels.length - 1]}`;
}

export function formatSchedule(weekdays: number[], startTime: string | null): string {
  const days = formatWeekdays(weekdays);
  return startTime ? `${days} · ${startTime} hs` : days;
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
