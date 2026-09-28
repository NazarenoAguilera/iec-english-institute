export type AttendanceMark = "A" | "J";

type Marks = Record<string, AttendanceMark | undefined>;

/**
 * Si la grilla de asistencia tiene cambios sin guardar.
 *
 * No alcanza con comparar los objetos: al desmarcar una casilla la clave se borra, y al marcarla de
 * nuevo se agrega al final, así que dos estados iguales pueden tener las claves en otro orden. Por
 * eso se comparan las marcas cargadas una por una, ignorando las vacías.
 */
export function hasAttendanceChanges({
  marks,
  initialMarks,
  held,
  initialHeld,
  extraDates = [],
}: {
  marks: Marks;
  initialMarks: Marks;
  held: Record<string, boolean>;
  initialHeld: Record<string, boolean>;
  /** Fechas agregadas a mano que todavía no existen en la base. */
  extraDates?: string[];
}): boolean {
  // Una fecha agregada a mano es un cambio aunque todavía no tenga ninguna falta cargada.
  if (extraDates.length > 0) return true;
  if (!sameMarks(marks, initialMarks)) return true;

  for (const date of new Set([...Object.keys(held), ...Object.keys(initialHeld)])) {
    // Una fecha sin dato se considera con clase, que es como la muestra la grilla.
    if ((held[date] !== false) !== (initialHeld[date] !== false)) return true;
  }

  return false;
}

function sameMarks(a: Marks, b: Marks): boolean {
  const loaded = (marks: Marks) => Object.keys(marks).filter((key) => marks[key]);
  const keysA = loaded(a);
  if (keysA.length !== loaded(b).length) return false;
  return keysA.every((key) => a[key] === b[key]);
}
