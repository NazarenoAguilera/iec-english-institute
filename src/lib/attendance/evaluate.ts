import { EnrollmentStatus, NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fullName } from "@/lib/names";
import { addDays, todayArgentina } from "@/lib/dates";
import { notifyUsers } from "@/lib/notify";
import { chooseAlert, CONSECUTIVE_LIMIT, MONTHLY_LIMIT, type Trigger } from "@/lib/attendance/alerts";

const ALERT_LIFETIME_DAYS = 3;

function studentMessage(trigger: Trigger, groupName: string): string {
  return trigger.reason === "CONSECUTIVE"
    ? `Faltaste a ${CONSECUTIVE_LIMIT} clases seguidas de ${groupName}. Si tenés algún problema, hablá con tu profesor/a.`
    : `Ya acumulás ${MONTHLY_LIMIT} faltas este mes en ${groupName}. Si tenés algún problema, hablá con tu profesor/a.`;
}

function teacherMessage(trigger: Trigger, studentName: string, groupName: string): string {
  return trigger.reason === "CONSECUTIVE"
    ? `${studentName} faltó a ${CONSECUTIVE_LIMIT} clases seguidas en ${groupName}.`
    : `${studentName} acumula ${MONTHLY_LIMIT} faltas este mes en ${groupName}.`;
}

/**
 * Revisa a los alumnos activos de un grupo y avisa (al alumno y al profesor)
 * cuando corresponde. Devuelve cuántos avisos generó.
 */
export async function evaluateGroupAlerts(groupId: string, now: Date = new Date()): Promise<number> {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      name: true,
      teacherId: true,
      enrollments: {
        select: {
          id: true,
          status: true,
          student: { select: { firstName: true, lastName: true, userId: true } },
        },
      },
    },
  });
  if (!group) return 0;

  const [sessions, absences, alerts] = await Promise.all([
    prisma.attendanceSession.findMany({
      where: { groupId, held: true },
      orderBy: { date: "asc" },
      select: { id: true, date: true },
    }),
    prisma.absence.findMany({
      where: { session: { groupId } },
      select: { sessionId: true, enrollmentId: true },
    }),
    prisma.absenceAlert.findMany({
      where: { enrollment: { groupId } },
      select: { enrollmentId: true, month: true, createdAt: true },
    }),
  ]);

  const today = todayArgentina(now);
  const expiresAt = addDays(now, ALERT_LIFETIME_DAYS);
  let sent = 0;

  for (const enrollment of group.enrollments) {
    const absentSessionIds = new Set(
      absences.filter((a) => a.enrollmentId === enrollment.id).map((a) => a.sessionId)
    );

    const trigger = chooseAlert({
      sessions,
      absentSessionIds,
      alerts: alerts.filter((a) => a.enrollmentId === enrollment.id),
      today,
      active: enrollment.status === EnrollmentStatus.ACTIVE,
    });
    if (!trigger) continue;

    try {
      await prisma.absenceAlert.create({
        data: { enrollmentId: enrollment.id, month: trigger.month, reason: trigger.reason },
      });
    } catch (err) {
      // Otra evaluacion ya registro el aviso de este mes.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      throw err;
    }

    const studentName = fullName(enrollment.student.firstName, enrollment.student.lastName);
    if (enrollment.student.userId) {
      await notifyUsers(
        [enrollment.student.userId],
        NotificationType.ABSENCE_ALERT,
        studentMessage(trigger, group.name),
        `/lobby/grupos/${group.id}`,
        { expiresAt }
      );
    }
    if (group.teacherId) {
      await notifyUsers(
        [group.teacherId],
        NotificationType.ABSENCE_ALERT,
        teacherMessage(trigger, studentName, group.name),
        `/lobby/grupos/${group.id}/asistencia?mes=${trigger.month}`,
        { expiresAt }
      );
    }
    sent += 1;
  }

  return sent;
}
