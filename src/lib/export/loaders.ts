import { prisma } from "@/lib/prisma";
import { todayArgentina } from "@/lib/dates";
import { closedDaySet } from "@/lib/attendance/schedule";
import { buildAttendanceModel, type AttendanceExportModel } from "@/lib/export/attendance";
import { buildGradesModel, type GradesExportModel } from "@/lib/export/grades";

type GroupFilter = { id: string } | { year: number };

const groupSelect = { id: true, name: true, year: true, weekdays: true } as const;

async function findGroups(filter: GroupFilter) {
  return prisma.group.findMany({
    where: filter,
    orderBy: [{ level: { order: "asc" } }, { name: "asc" }],
    select: groupSelect,
  });
}

function yearRange(year: number) {
  return { gte: new Date(Date.UTC(year, 0, 1)), lte: new Date(Date.UTC(year, 11, 31)) };
}

/** Un modelo de asistencia por grupo, para un grupo puntual o para todos los de un año. */
export async function loadAttendanceExport(filter: GroupFilter): Promise<AttendanceExportModel[]> {
  const groups = await findGroups(filter);
  if (groups.length === 0) return [];

  const today = todayArgentina();
  const years = [...new Set(groups.map((g) => g.year))];

  const [academicYears, closedEvents, sessions, enrollments] = await Promise.all([
    prisma.academicYear.findMany({ where: { year: { in: years } } }),
    prisma.calendarEvent.findMany({
      where: { type: { in: ["HOLIDAY", "NO_CLASSES"] } },
      select: { date: true, endDate: true },
    }),
    prisma.attendanceSession.findMany({
      where: { groupId: { in: groups.map((g) => g.id) } },
      include: { absences: { select: { enrollmentId: true, justified: true } } },
    }),
    prisma.enrollment.findMany({
      where: { groupId: { in: groups.map((g) => g.id) } },
      select: { id: true, groupId: true, status: true, student: { select: { firstName: true, lastName: true } } },
    }),
  ]);

  const closed = closedDaySet(closedEvents);

  return groups.map((group) => {
    const academicYear = academicYears.find((y) => y.year === group.year);
    const { gte, lte } = yearRange(group.year);
    return buildAttendanceModel({
      group,
      enrollments: enrollments.filter((e) => e.groupId === group.id),
      sessions: sessions.filter((s) => s.groupId === group.id && s.date >= gte && s.date <= lte),
      closed,
      bounds: academicYear ? { start: academicYear.startDate, end: academicYear.endDate } : null,
      today,
    });
  });
}

/** Un modelo de notas por grupo, para un grupo puntual o para todos los de un año. */
export async function loadGradesExport(filter: GroupFilter): Promise<GradesExportModel[]> {
  const groups = await findGroups(filter);
  if (groups.length === 0) return [];

  const groupIds = groups.map((g) => g.id);
  const [enrollments, absences] = await Promise.all([
    prisma.enrollment.findMany({
      where: { groupId: { in: groupIds } },
      select: {
        id: true,
        groupId: true,
        status: true,
        student: { select: { firstName: true, lastName: true } },
        grades: { select: { key: true, value: true, retaken: true } },
      },
    }),
    prisma.absence.findMany({
      where: { enrollment: { groupId: { in: groupIds } }, session: { held: true } },
      select: { enrollmentId: true, session: { select: { date: true } }, enrollment: { select: { groupId: true } } },
    }),
  ]);

  return groups.map((group) => {
    const { gte, lte } = yearRange(group.year);
    return buildGradesModel({
      group,
      enrollments: enrollments.filter((e) => e.groupId === group.id),
      absences: absences
        .filter((a) => a.enrollment.groupId === group.id && a.session.date >= gte && a.session.date <= lte)
        .map((a) => ({ enrollmentId: a.enrollmentId, date: a.session.date })),
    });
  });
}
