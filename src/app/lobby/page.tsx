import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, type CurrentUser } from "@/lib/session";
import { canOpenLevel, currentYear, getAllowedLevelIds } from "@/lib/access";
import { isAdmin, isStaff } from "@/lib/permissions";
import { GroupCard } from "@/components/GroupCard";
import { MyAbsenceSummary } from "@/components/MyAbsenceSummary";
import { summarizeAbsences } from "@/lib/attendance/summary";
import { UpcomingEvents } from "@/components/UpcomingEvents";
import { SetupChecklist } from "@/components/SetupChecklist";
import { buildSetupSteps, setupPending } from "@/lib/setup";
import { hasContact } from "@/lib/contact";
import { jobHealth } from "@/lib/jobs/status";
import { getContactInfo } from "@/lib/siteSettings";
import { Icon } from "@/components/Icon";
import { Card, EmptyState, SectionTitle, StatCard, buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Inicio · IEC English Institute" };

function Hero({
  greeting,
  title,
  description,
  children,
}: {
  greeting?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 overflow-hidden rounded-3xl bg-brand-600 p-6 text-white shadow-sm sm:p-8">
      {greeting && <p className="text-sm font-medium text-on-brand">{greeting}</p>}
      <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-xl text-sm text-on-brand">{description}</p>
      {children}
    </div>
  );
}

async function StudentHome({ user }: { user: CurrentUser }) {
  const year = currentYear();
  const [allowed, enrollments, student] = await Promise.all([
    getAllowedLevelIds(user),
    prisma.enrollment.findMany({
      where: { student: { userId: user.id }, status: EnrollmentStatus.ACTIVE, group: { year } },
      orderBy: { group: { name: "asc" } },
      select: {
        group: {
          select: {
            id: true,
            name: true,
            weekdays: true,
            startTime: true,
            room: true,
            level: { select: { name: true, kind: true } },
            teacher: { select: { name: true } },
          },
        },
      },
    }),
    prisma.student.findUnique({ where: { userId: user.id }, select: { id: true } }),
  ]);

  // Las faltas del año en curso, de todos sus grupos: los avisos se cuentan por mes sobre ese total.
  const absences = await prisma.absence.findMany({
    where: {
      enrollment: { student: { userId: user.id }, group: { year } },
      session: { held: true },
    },
    select: { justified: true, session: { select: { date: true } } },
  });
  const absenceSummary = summarizeAbsences(
    absences.map((absence) => ({ date: absence.session.date, justified: absence.justified })),
    new Date()
  );

  const classes = await prisma.class.findMany({
    orderBy: [
      { course: { level: { order: "asc" } } },
      { course: { order: "asc" } },
      { orderIndex: "asc" },
    ],
    select: {
      id: true,
      title: true,
      courseId: true,
      course: { select: { levelId: true } },
      completions: { where: { userId: user.id }, select: { id: true } },
    },
  });

  const visible = classes.filter((c) => canOpenLevel(allowed, c.course.levelId));
  const completed = visible.filter((c) => c.completions.length > 0).length;
  const next = visible.find((c) => c.completions.length === 0);
  const pct = visible.length === 0 ? 0 : Math.round((completed / visible.length) * 100);
  const firstName = user.firstName ?? user.name.split(" ")[0];

  return (
    <>
      <Hero
        greeting={`Hola, ${firstName}`}
        title="Tu espacio de estudio"
        description="Retomá tus clases, seguí tu progreso y encontrá todo el material de tus cursos."
      >
        {visible.length > 0 && (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-white/10 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <div className="flex items-center justify-between text-sm">
                <span>Tu progreso general</span>
                <span className="font-semibold">
                  {completed}/{visible.length} clases · {pct}%
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-surface transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
            {next ? (
              <Link
                href={`/lobby/${next.course.levelId}/${next.courseId}/${next.id}`}
                className="shrink-0 rounded-full bg-surface px-4 py-2 text-center text-sm font-semibold text-accent-strong transition hover:bg-brand-50"
              >
                Continuar: {next.title} &rarr;
              </Link>
            ) : (
              <span className="shrink-0 rounded-full bg-emerald-400/20 px-4 py-2 text-center text-sm font-semibold text-emerald-50">
                Completaste todo el contenido disponible
              </span>
            )}
          </div>
        )}
      </Hero>

      <UpcomingEvents user={user} />

      {/* Solo si ya cursa en algún grupo: sin inscripción no hay asistencia que mostrar. */}
      {enrollments.length > 0 && <MyAbsenceSummary summary={absenceSummary} />}

      <section className="mb-10">
        <SectionTitle
          action={
            <Link href="/lobby/grupos" className="text-sm font-medium text-accent hover:underline">
              Ver todos
            </Link>
          }
        >
          Mis cursos
        </SectionTitle>
        {enrollments.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {enrollments.map(({ group }) => (
              <GroupCard
                key={group.id}
                group={{
                  ...group,
                  levelName: group.level.name,
                  levelKind: group.level.kind,
                  teacherName: group.teacher?.name ?? null,
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="users"
            title={student ? "Todavía no estás inscripto/a en ningún curso" : "Tu cuenta todavía no está asociada a un curso"}
            description="Cuando tu profesor/a te sume a la lista de un grupo, vas a verlo acá. Mientras tanto podés explorar todo el contenido."
            action={
              <Link href="/lobby/contenido" className={buttonClass()}>
                Explorar contenido
              </Link>
            }
          />
        )}
      </section>
    </>
  );
}

async function loadSetupSteps(year: number) {
  const [academicYear, nonClassDays, groups, groupsWithoutTeacher, activeStudents, customTemplates, contact] =
    await Promise.all([
      prisma.academicYear.findUnique({ where: { year }, select: { id: true } }),
      prisma.calendarEvent.count({
        where: {
          type: { in: ["HOLIDAY", "NO_CLASSES"] },
          date: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) },
        },
      }),
      prisma.group.count({ where: { year } }),
      prisma.group.count({ where: { year, teacherId: null } }),
      prisma.student.count({
        where: { enrollments: { some: { status: EnrollmentStatus.ACTIVE, group: { year } } } },
      }),
      prisma.messageTemplate.count(),
      getContactInfo(),
    ]);

  return buildSetupSteps({
    year,
    hasAcademicYear: academicYear !== null,
    nonClassDays,
    groups,
    groupsWithoutTeacher,
    activeStudents,
    customTemplates,
    hasContact: hasContact(contact),
  });
}

async function StaffHome({ user }: { user: CurrentUser }) {
  const admin = isAdmin(user);
  const year = currentYear();
  const teacherFilter = user.role === "TEACHER" ? { teacherId: user.id } : {};
  const setupSteps = admin ? await loadSetupSteps(year) : null;
  const lastJobRun = admin
    ? await prisma.jobRun.findFirst({ orderBy: { startedAt: "desc" }, select: { startedAt: true, ok: true } })
    : null;
  const jobProblem = admin ? jobHealth(lastJobRun) : "ok";
  const hasJobProblem = jobProblem === "failed" || jobProblem === "stale";

  const [groups, groupCount, activeStudents, levels, classes, unlinkedAccounts, unassignedGroups] = await Promise.all([
    prisma.group.findMany({
      where: { year, ...teacherFilter },
      orderBy: [{ level: { order: "asc" } }, { name: "asc" }],
      take: 6,
      select: {
        id: true,
        name: true,
        weekdays: true,
        startTime: true,
        room: true,
        level: { select: { name: true, kind: true } },
        teacher: { select: { name: true } },
        _count: { select: { enrollments: { where: { status: EnrollmentStatus.ACTIVE } } } },
      },
    }),
    prisma.group.count({ where: { year, ...teacherFilter } }),
    prisma.student.count({
      where: { enrollments: { some: { status: EnrollmentStatus.ACTIVE, group: { year, ...teacherFilter } } } },
    }),
    prisma.level.count(),
    prisma.class.count(),
    prisma.user.count({ where: { role: "STUDENT", student: null } }),
    admin ? prisma.group.count({ where: { year, teacherId: null } }) : Promise.resolve(0),
  ]);

  const firstName = user.firstName ?? user.name.split(" ")[0];
  const myGroups = user.role === "TEACHER";

  return (
    <>
      <Hero
        greeting={`Hola, ${firstName}`}
        title={admin ? "Panel de administración" : "Tu panel de profesor/a"}
        description={
          admin
            ? "Gestioná grupos, alumnos, profesores y todo lo que pasa en el instituto."
            : "Tus grupos, tus alumnos y el contenido de tus clases, en un solo lugar."
        }
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/lobby/grupos/nuevo"
            className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-accent-strong transition hover:bg-brand-50"
          >
            <Icon name="plus" className="h-4 w-4" />
            Crear grupo
          </Link>
          <Link
            href="/lobby/alumnos"
            className="inline-flex items-center rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
          >
            Ver alumnos
          </Link>
        </div>
      </Hero>

      {setupSteps && setupPending(setupSteps) && <SetupChecklist year={year} steps={setupSteps} />}

      <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="users" label={myGroups && !admin ? "Mis grupos" : "Grupos"} value={groupCount} tone="sky" />
        <StatCard icon="user" label="Alumnos activos" value={activeStudents} tone="emerald" />
        <StatCard icon="layers" label="Niveles" value={levels} tone="indigo" />
        <StatCard icon="book" label="Clases cargadas" value={classes} tone="amber" />
      </div>

      {(unlinkedAccounts > 0 || unassignedGroups > 0 || hasJobProblem) && (
        <Card className="mb-10 border-amber-200 bg-amber-50/60">
          <div className="flex items-start gap-3">
            <Icon name="alert" className="mt-0.5 h-5 w-5 text-amber-600" />
            <div className="text-sm text-amber-900">
              <p className="font-semibold">Pendientes</p>
              <ul className="mt-1 list-disc pl-5">
                {unlinkedAccounts > 0 && (
                  <li>
                    {unlinkedAccounts} cuenta{unlinkedAccounts === 1 ? "" : "s"} de alumnos sin vincular a una lista.{" "}
                    <Link href="/lobby/alumnos" className="font-semibold underline">
                      Revisar
                    </Link>
                  </li>
                )}
                {hasJobProblem && (
                  <li>
                    {jobProblem === "failed"
                      ? "La última tarea automática tuvo errores: algunos avisos pueden no haberse enviado."
                      : "La tarea automática no corre desde hace más de un día y medio: los avisos pueden no estar saliendo."}{" "}
                    <Link href="/lobby/administracion/tareas" className="font-semibold underline">
                      Ver detalle
                    </Link>
                  </li>
                )}
                {unassignedGroups > 0 && (
                  <li>
                    {unassignedGroups} grupo{unassignedGroups === 1 ? "" : "s"} sin profesor asignado.{" "}
                    <Link href="/lobby/grupos" className="font-semibold underline">
                      Revisar
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </Card>
      )}

      <UpcomingEvents user={user} />

      <section>
        <SectionTitle
          action={
            <Link href="/lobby/grupos" className="text-sm font-medium text-accent hover:underline">
              Ver todos
            </Link>
          }
        >
          {myGroups ? "Mis grupos" : "Grupos"}
        </SectionTitle>
        {groups.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {groups.map((g) => (
              <GroupCard
                key={g.id}
                group={{
                  id: g.id,
                  name: g.name,
                  weekdays: g.weekdays,
                  startTime: g.startTime,
                  room: g.room,
                  levelName: g.level.name,
                  levelKind: g.level.kind,
                  teacherName: g.teacher?.name ?? null,
                  activeStudents: g._count.enrollments,
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="users"
            title="Todavía no hay grupos"
            description="Creá un grupo con su nivel, días y horario, y después cargá la lista de alumnos."
            action={
              <Link href="/lobby/grupos/nuevo" className={buttonClass()}>
                Crear grupo
              </Link>
            }
          />
        )}
      </section>
    </>
  );
}

export default async function LobbyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return isStaff(user) ? <StaffHome user={user} /> : <StudentHome user={user} />;
}
