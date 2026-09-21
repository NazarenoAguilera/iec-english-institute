import { EnrollmentStatus, NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { addDays, dateKey, dayInRange, todayArgentina } from "@/lib/dates";
import { notifyUsers } from "@/lib/notify";
import { closedDaySet, isAttendanceOverdue } from "@/lib/attendance/schedule";

const REMINDER_COOLDOWN_DAYS = 7;

/**
 * Le recuerda a cada profesor que cargue la asistencia de un grupo cuando pasaron
 * más de dos semanas hábiles desde la última carga. Como máximo una vez por semana
 * por grupo. Devuelve a cuántos grupos avisó.
 */
export async function sendAttendanceReminders(now: Date): Promise<number> {
  const today = todayArgentina(now);
  const year = today.getUTCFullYear();

  const academicYear = await prisma.academicYear.findUnique({ where: { year } });
  if (!academicYear) return 0;
  const bounds = { start: academicYear.startDate, end: academicYear.endDate };
  if (!dayInRange(today, bounds.start, bounds.end)) return 0;

  const [groups, lastLoads, closedEvents] = await Promise.all([
    prisma.group.findMany({
      where: {
        year,
        teacherId: { not: null },
        enrollments: { some: { status: EnrollmentStatus.ACTIVE } },
      },
      select: { id: true, name: true, teacherId: true, weekdays: true, createdAt: true, attendanceReminderAt: true },
    }),
    prisma.attendanceSession.groupBy({ by: ["groupId"], _max: { updatedAt: true } }),
    prisma.calendarEvent.findMany({
      where: {
        type: { in: ["HOLIDAY", "NO_CLASSES"] },
        date: { lte: today },
        OR: [{ endDate: { gte: bounds.start } }, { endDate: null, date: { gte: bounds.start } }],
      },
      select: { date: true, endDate: true },
    }),
  ]);

  const closed = closedDaySet(closedEvents);
  const lastByGroup = new Map(lastLoads.map((l) => [l.groupId, l._max.updatedAt]));
  const cooldownStart = addDays(now, -REMINDER_COOLDOWN_DAYS);
  let reminded = 0;

  for (const group of groups) {
    if (!group.teacherId) continue;
    if (group.attendanceReminderAt && group.attendanceReminderAt > cooldownStart) continue;

    const lastRecorded = todayArgentina(lastByGroup.get(group.id) ?? group.createdAt);
    const overdue = isAttendanceOverdue({
      lastRecorded,
      today,
      weekdays: group.weekdays,
      closed,
      bounds,
    });
    if (!overdue) continue;

    const daysSince = Math.round((today.getTime() - lastRecorded.getTime()) / 86_400_000);
    await notifyUsers(
      [group.teacherId],
      NotificationType.ATTENDANCE_REMINDER,
      `Falta cargar la asistencia de ${group.name}: la última carga fue el ${dateKey(lastRecorded).split("-").reverse().join("/")} (hace ${daysSince} días).`,
      `/lobby/grupos/${group.id}/asistencia`,
      { expiresAt: addDays(now, REMINDER_COOLDOWN_DAYS) }
    );
    await prisma.group.update({ where: { id: group.id }, data: { attendanceReminderAt: now } });
    reminded += 1;
  }

  return reminded;
}
