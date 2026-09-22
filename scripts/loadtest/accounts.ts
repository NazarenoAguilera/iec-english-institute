/** Cuentas ficticias de la prueba de carga. Existen solo en la base de desarrollo y se borran con `npm run loadtest:clean`. */
export const LOADTEST_PASSWORD = "PruebaDeCarga-2026";

/** Cuántos docentes crea el sembrado (los grupos se reparten entre ellos). */
export const TEACHER_COUNT = 8;

const pad = (n: number) => String(n).padStart(3, "0");

export const studentEmail = (n: number) => `carga.alumno${pad(n)}@iec.test`;
export const teacherEmail = (n: number) => `carga.docente${pad(n)}@iec.test`;
