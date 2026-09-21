import { EnrollmentStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { currentYear } from "@/lib/access";
import { weekdayOf } from "@/lib/dates";

type Scope = { groupId: string | null; levelId: string | null; date: Date; matchWeekday: boolean };

/**
 * Cuentas de alumnos a las que les llega un evento: todo el instituto, los
 * alumnos activos de un nivel (opcionalmente solo los grupos que cursan ese dia
 * de la semana) o los de un grupo puntual.
 */
export async function studentUserIdsForScope(scope: Scope): Promise<string[]> {
  if (!scope.groupId && !scope.levelId) {
    const users = await prisma.user.findMany({ where: { role: Role.STUDENT }, select: { id: true } });
    return users.map((u) => u.id);
  }

  const enrollments = await prisma.enrollment.findMany({
    where: {
      status: EnrollmentStatus.ACTIVE,
      student: { userId: { not: null } },
      group: scope.groupId
        ? { id: scope.groupId }
        : {
            levelId: scope.levelId ?? undefined,
            year: currentYear(),
            ...(scope.matchWeekday ? { weekdays: { has: weekdayOf(scope.date) } } : {}),
          },
    },
    select: { student: { select: { userId: true } } },
  });

  return enrollments.flatMap((e) => (e.student.userId ? [e.student.userId] : []));
}
