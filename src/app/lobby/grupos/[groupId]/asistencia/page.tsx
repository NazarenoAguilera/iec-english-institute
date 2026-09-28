import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin, isStaff } from "@/lib/permissions";
import {
  capitalizeFirst,
  dateKey,
  formatMonthEs,
  monthParam,
  parseMonthParam,
  shiftMonth,
  todayArgentina,
} from "@/lib/dates";
import { compareByLastName, listName } from "@/lib/names";
import { classDatesInMonth, closedDaySet } from "@/lib/attendance/schedule";
import { GroupTabs } from "@/components/GroupTabs";
import { AttendanceGrid, type AttendanceColumn, type AttendanceRow } from "@/components/AttendanceGrid";
import { Icon } from "@/components/Icon";
import { PageHeader, buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Asistencia · IEC English Institute" };

export default async function AttendancePage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ mes?: string }>;
}) {
  const { groupId } = await params;
  const { mes } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaff(user)) redirect(`/lobby/grupos/${groupId}`);

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      enrollments: { include: { student: { select: { firstName: true, lastName: true } } } },
    },
  });
  if (!group) notFound();
  if (!isAdmin(user) && group.teacherId !== user.id) notFound();

  const today = todayArgentina();
  const { year, month } = parseMonthParam(mes) ?? { year: today.getUTCFullYear(), month: today.getUTCMonth() };
  const monthStart = new Date(Date.UTC(year, month, 1));
  const monthEnd = new Date(Date.UTC(year, month + 1, 0));

  const [academicYear, closedEvents, sessions, yearAbsences] = await Promise.all([
    prisma.academicYear.findUnique({ where: { year } }),
    prisma.calendarEvent.findMany({
      where: {
        type: { in: ["HOLIDAY", "NO_CLASSES"] },
        date: { lte: monthEnd },
        OR: [{ endDate: { gte: monthStart } }, { endDate: null, date: { gte: monthStart } }],
      },
      select: { date: true, endDate: true },
    }),
    prisma.attendanceSession.findMany({
      where: { groupId, date: { gte: monthStart, lte: monthEnd } },
      include: { absences: { select: { enrollmentId: true, justified: true } } },
    }),
    prisma.absence.findMany({
      where: {
        enrollment: { groupId },
        session: { held: true, date: { gte: new Date(Date.UTC(year, 0, 1)), lte: new Date(Date.UTC(year, 11, 31)) } },
      },
      select: { enrollmentId: true },
    }),
  ]);

  const bounds = academicYear ? { start: academicYear.startDate, end: academicYear.endDate } : null;
  const scheduled = classDatesInMonth({
    year,
    month,
    weekdays: group.weekdays,
    closed: closedDaySet(closedEvents),
    bounds,
  }).map(dateKey);

  const sessionByDate = new Map(sessions.map((s) => [dateKey(s.date), s]));
  const dates = [...new Set([...scheduled, ...sessionByDate.keys()])].sort();
  const scheduledSet = new Set(scheduled);
  const todayKey = dateKey(today);

  const columns: AttendanceColumn[] = dates.map((date) => {
    const session = sessionByDate.get(date);
    return {
      date,
      recorded: Boolean(session),
      held: session ? session.held : true,
      extra: !scheduledSet.has(date),
      future: date > todayKey,
    };
  });

  const initialMarks: Record<string, "A" | "J"> = {};
  for (const session of sessions) {
    for (const absence of session.absences) {
      initialMarks[`${absence.enrollmentId}|${dateKey(session.date)}`] = absence.justified ? "J" : "A";
    }
  }

  const yearTotals = new Map<string, number>();
  for (const absence of yearAbsences) {
    yearTotals.set(absence.enrollmentId, (yearTotals.get(absence.enrollmentId) ?? 0) + 1);
  }

  const rows: AttendanceRow[] = [...group.enrollments]
    .sort((a, b) => compareByLastName(a.student, b.student))
    .map((enrollment) => ({
      enrollmentId: enrollment.id,
      name: listName(enrollment.student.firstName, enrollment.student.lastName),
      dropped: enrollment.status === "DROPPED",
      yearTotal: yearTotals.get(enrollment.id) ?? 0,
    }));

  const previous = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const base = `/lobby/grupos/${groupId}/asistencia`;
  const navLink =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-surface text-slate-600 transition hover:bg-slate-50";

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/grupos", label: "Volver a grupos" }}
        eyebrow="Asistencia"
        title={group.name}
        description="Marcá las faltas de cada clase. Todos son presentes hasta que marques lo contrario."
        actions={
          <a href={`/lobby/grupos/${groupId}/exportar/asistencia`} className={buttonClass("secondary")}>
            <Icon name="download" className="h-4 w-4" />
            Descargar Excel
          </a>
        }
      />

      <GroupTabs groupId={groupId} active="asistencia" isStaff />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href={`${base}?mes=${monthParam(previous.year, previous.month)}`} className={navLink} aria-label="Mes anterior">
          <Icon name="chevronLeft" className="h-4 w-4" />
        </Link>
        <span className="min-w-44 text-center text-sm font-semibold text-slate-800">
          {capitalizeFirst(formatMonthEs(year, month))}
        </span>
        <Link href={`${base}?mes=${monthParam(next.year, next.month)}`} className={navLink} aria-label="Mes siguiente">
          <Icon name="chevronRight" className="h-4 w-4" />
        </Link>
      </div>

      {!academicYear && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {isAdmin(user) ? (
            <>
              Todavía no cargaste el ciclo lectivo {year}. Sin eso, los recordatorios de asistencia no se envían.{" "}
              <Link href="/lobby/administracion/calendario" className="font-semibold underline">
                Cargarlo
              </Link>
            </>
          ) : (
            <>Todavía no está cargado el ciclo lectivo {year}: se muestran todos los días de cursada del grupo.</>
          )}
        </p>
      )}

      {rows.length > 0 ? (
        <AttendanceGrid
          key={`${groupId}-${year}-${month}`}
          groupId={groupId}
          month={monthParam(year, month)}
          columns={columns}
          rows={rows}
          initialMarks={initialMarks}
          minDate={dateKey(monthStart)}
          maxDate={dateKey(monthEnd) < todayKey ? dateKey(monthEnd) : todayKey}
        />
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-surface/60 p-6 text-sm text-slate-500">
          Este grupo todavía no tiene alumnos. Cargá la lista en la pestaña Alumnos.
        </p>
      )}
    </>
  );
}
