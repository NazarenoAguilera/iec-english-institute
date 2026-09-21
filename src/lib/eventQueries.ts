import { EnrollmentStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { currentYear } from "@/lib/access";
import { isAdmin, type Actor } from "@/lib/permissions";
import { eventVisibleToGroups, type GroupLike } from "@/lib/events";

type Viewer = Actor & { id: string };

/** Grupos del usuario este año: los que dicta (profesor) o en los que esta inscripto y activo (alumno). */
export async function groupsOfViewer(user: Viewer): Promise<GroupLike[]> {
  const year = currentYear();
  const select = { id: true, levelId: true, weekdays: true } as const;

  if (user.role === "TEACHER") {
    return prisma.group.findMany({ where: { teacherId: user.id, year }, select });
  }
  if (user.role === "STUDENT") {
    const enrollments = await prisma.enrollment.findMany({
      where: { status: EnrollmentStatus.ACTIVE, student: { userId: user.id }, group: { year } },
      select: { group: { select } },
    });
    return enrollments.map((e) => e.group);
  }
  return [];
}

const eventInclude = {
  group: { select: { id: true, name: true, teacherId: true } },
  level: { select: { id: true, name: true } },
} satisfies Prisma.CalendarEventInclude;

export type EventWithScope = Prisma.CalendarEventGetPayload<{ include: typeof eventInclude }>;

/** Eventos que cruzan [from, to] y que la persona tiene permitido ver. */
export async function getVisibleEvents(user: Viewer, from: Date, to: Date): Promise<EventWithScope[]> {
  const overlap: Prisma.CalendarEventWhereInput = {
    date: { lte: to },
    OR: [{ endDate: { gte: from } }, { endDate: null, date: { gte: from } }],
  };

  if (isAdmin(user)) {
    return prisma.calendarEvent.findMany({
      where: overlap,
      include: eventInclude,
      orderBy: [{ date: "asc" }, { title: "asc" }],
    });
  }

  const groups = await groupsOfViewer(user);
  const events = await prisma.calendarEvent.findMany({
    where: {
      AND: [
        overlap,
        {
          OR: [
            { groupId: null, levelId: null },
            { groupId: { in: groups.map((g) => g.id) } },
            { levelId: { in: [...new Set(groups.map((g) => g.levelId))] } },
            ...(user.role === "TEACHER" ? [{ createdById: user.id }] : []),
          ],
        },
      ],
    },
    include: eventInclude,
    orderBy: [{ date: "asc" }, { title: "asc" }],
  });

  return events.filter(
    (event) => event.createdById === user.id || eventVisibleToGroups(event, groups)
  );
}
