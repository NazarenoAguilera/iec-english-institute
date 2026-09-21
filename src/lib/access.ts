import { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isStudent, type Actor } from "@/lib/permissions";
import { todayArgentina } from "@/lib/dates";

/** Año lectivo en curso. Se calcula con la fecha de Argentina: el servidor corre en UTC y cambiaría de año 3 horas antes. */
export function currentYear(now: Date = new Date()) {
  return todayArgentina(now).getUTCFullYear();
}

/**
 * Niveles cuyo contenido puede abrir el usuario. `null` significa "todos":
 * aplica al equipo docente y a los alumnos que todavia no estan inscriptos en
 * ningun grupo (asi nadie pierde acceso hasta que se carguen las listas).
 */
export async function getAllowedLevelIds(user: Actor & { id: string }): Promise<Set<string> | null> {
  if (!isStudent(user)) return null;

  const enrollments = await prisma.enrollment.findMany({
    where: {
      status: EnrollmentStatus.ACTIVE,
      student: { userId: user.id },
      group: { year: currentYear() },
    },
    select: { group: { select: { levelId: true } } },
  });

  if (enrollments.length === 0) return null;
  return new Set(enrollments.map((e) => e.group.levelId));
}

export function canOpenLevel(allowed: Set<string> | null, levelId: string): boolean {
  return allowed === null || allowed.has(levelId);
}
