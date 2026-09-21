import { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isStudent, type Actor } from "@/lib/permissions";

export function currentYear() {
  return new Date().getFullYear();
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
