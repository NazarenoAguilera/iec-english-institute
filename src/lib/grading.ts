export type GradeKind = "E" | "O" | "A" | "TP";

export const KIND_LABEL: Record<GradeKind, string> = {
  E: "Escrita",
  O: "Oral",
  A: "Audición",
  TP: "Trabajo práctico",
};

export const KIND_SHORT: Record<GradeKind, string> = { E: "E", O: "O", A: "A", TP: "TP" };

export type Period = {
  id: string;
  label: string;
  month: string;
  /** Mes de calendario (0-11) cuyas inasistencias se muestran en la columna [I]. */
  monthIndex: number;
  kinds: GradeKind[];
};

const MONTHLY: GradeKind[] = ["E", "O", "A", "TP"];
const KEY_EXAM: GradeKind[] = ["E", "O"];

/** Las columnas de la planilla de notas: un módulo por mes, con el parcial en julio y el final en diciembre. */
export const PERIODS: Period[] = [
  { id: "M1", label: "Módulo 1", month: "Abril", monthIndex: 3, kinds: MONTHLY },
  { id: "M2", label: "Módulo 2", month: "Mayo", monthIndex: 4, kinds: MONTHLY },
  { id: "M3", label: "Módulo 3", month: "Junio", monthIndex: 5, kinds: MONTHLY },
  { id: "PARCIAL", label: "Parcial", month: "Julio", monthIndex: 6, kinds: KEY_EXAM },
  { id: "M4", label: "Módulo 4", month: "Agosto", monthIndex: 7, kinds: MONTHLY },
  { id: "M5", label: "Módulo 5", month: "Septiembre", monthIndex: 8, kinds: MONTHLY },
  { id: "M6", label: "Módulo 6", month: "Octubre", monthIndex: 9, kinds: MONTHLY },
  { id: "M7", label: "Módulo 7", month: "Noviembre", monthIndex: 10, kinds: MONTHLY },
  { id: "FINAL", label: "Final", month: "Diciembre", monthIndex: 11, kinds: KEY_EXAM },
];

/** Notas especiales: dos conferencias y dos lecturas por año, sin mes asignado. */
export const SPECIALS = [
  { key: "CONF1", label: "Conferencia 1" },
  { key: "CONF2", label: "Conferencia 2" },
  { key: "LEC1", label: "Lectura 1" },
  { key: "LEC2", label: "Lectura 2" },
] as const;

export const gradeKey = (periodId: string, kind: GradeKind) => `${periodId}:${kind}`;

export const ALL_GRADE_KEYS: string[] = [
  ...PERIODS.flatMap((period) => period.kinds.map((kind) => gradeKey(period.id, kind))),
  ...SPECIALS.map((special) => special.key),
];

const VALID_KEYS = new Set(ALL_GRADE_KEYS);

export function isValidGradeKey(key: string): boolean {
  return VALID_KEYS.has(key);
}

/** Nota mínima para aprobar (7), expresada en décimas. */
export const PASSING_TENTHS = 70;

/** Los alumnos escriben con coma; si alguien tipea un punto lo pasamos a coma. */
export function normalizeGradeInput(raw: string): string {
  return raw.replace(/\s+/g, "").replace(/\./g, ",");
}

const GRADE_PATTERN = /^(?:0|10(?:,0)?|[1-9](?:,\d)?)$/;

export type ParsedGrade = { ok: true; tenths: number | null } | { ok: false; error: string };

/**
 * Reglas de las notas del instituto: 0 (no asistió o entregó en blanco), o de 1
 * a 10 con un solo decimal. No existen notas entre 0 y 1. Vacío borra la nota.
 * Devuelve la nota en décimas (8,5 => 85) para no arrastrar errores de punto flotante.
 */
export function parseGrade(raw: string): ParsedGrade {
  const value = normalizeGradeInput(raw);
  if (value === "") return { ok: true, tenths: null };
  if (!GRADE_PATTERN.test(value)) {
    return { ok: false, error: "Usá un número del 1 al 10 con un decimal como máximo (o 0)" };
  }
  return { ok: true, tenths: Math.round(Number(value.replace(",", ".")) * 10) };
}

/** 85 => "8,5", 100 => "10", 0 => "0". */
export function formatGrade(tenths: number): string {
  if (tenths % 10 === 0) return String(tenths / 10);
  return (tenths / 10).toFixed(1).replace(".", ",");
}

export function isPassing(tenths: number): boolean {
  return tenths >= PASSING_TENTHS;
}

/** Período de la planilla que corresponde a un mes de calendario (0-11), si lo tiene. */
export function periodForMonth(monthIndex: number): Period | null {
  return PERIODS.find((period) => period.monthIndex === monthIndex) ?? null;
}

/** "M1:E" => "Módulo 1 · Escrita", "CONF1" => "Conferencia 1". */
export function gradeLabel(key: string): string {
  const special = SPECIALS.find((s) => s.key === key);
  if (special) return special.label;

  const [periodId, kind] = key.split(":");
  const period = PERIODS.find((p) => p.id === periodId);
  if (!period) return key;
  return `${period.label} · ${KIND_LABEL[kind as GradeKind] ?? kind}`;
}
