import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin, isStaff } from "@/lib/permissions";
import { formatSchedule } from "@/lib/schedule";
import { compareByLastName } from "@/lib/names";
import { GroupTabs } from "@/components/GroupTabs";
import { GroupActions } from "@/components/GroupActions";
import { RosterTable, type RosterRow } from "@/components/RosterTable";
import { AddStudentPanel } from "@/components/AddStudentPanel";
import { MyAttendance } from "@/components/MyAttendance";
import { MyGrades } from "@/components/MyGrades";
import { LEVEL_KIND_LABEL } from "@/components/GroupCard";
import { Badge, Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";
import { Icon } from "@/components/Icon";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ groupId: string }>;
}): Promise<Metadata> {
  const { groupId } = await params;
  const group = await prisma.group.findUnique({ where: { id: groupId }, select: { name: true } });
  return { title: group ? `${group.name} · IEC English Institute` : "Grupo no encontrado" };
}

export default async function GroupPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const staff = isStaff(user);
  const admin = isAdmin(user);

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      level: true,
      teacher: { select: { id: true, name: true } },
      enrollments: {
        include: { student: { include: { user: { select: { id: true, email: true } } } } },
      },
    },
  });
  if (!group) notFound();

  const canManage = admin || (staff && group.teacherId === user.id);
  const ownEnrollment = group.enrollments.find((e) => e.student.userId === user.id);

  // Los profesores solo ven sus grupos y los alumnos solo los suyos.
  if (staff && !canManage) notFound();
  if (!staff && !ownEnrollment) notFound();

  const rows: RosterRow[] = group.enrollments
    .map((e) => ({
      enrollmentId: e.id,
      studentId: e.studentId,
      firstName: e.student.firstName,
      lastName: e.student.lastName,
      status: e.status,
      account: e.student.user,
    }))
    .sort(compareByLastName);
  const activeCount = rows.filter((r) => r.status === "ACTIVE").length;

  const [levels, teachers, candidateStudents, candidateAccounts] = canManage
    ? await Promise.all([
        prisma.level.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
        admin
          ? prisma.user.findMany({
              where: { role: "TEACHER" },
              orderBy: { name: "asc" },
              select: { id: true, name: true },
            })
          : Promise.resolve(null),
        prisma.student.findMany({
          where: { enrollments: { none: { groupId } } },
          orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
          take: 500,
          select: { id: true, firstName: true, lastName: true },
        }),
        prisma.user.findMany({
          where: { role: "STUDENT", student: null },
          orderBy: { name: "asc" },
          take: 500,
          select: { id: true, name: true, email: true },
        }),
      ])
    : [[], null, [], []];

  const description = `${group.level.name} · ${formatSchedule(group.weekdays, group.startTime)}${
    group.room ? ` · ${group.room}` : ""
  }`;

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/grupos", label: staff ? "Volver a grupos" : "Volver a mis cursos" }}
        eyebrow={<Badge tone={group.level.kind === "REGULAR" ? "sky" : "indigo"}>{LEVEL_KIND_LABEL[group.level.kind]}</Badge>}
        title={group.name}
        description={description}
      />

      <div className="-mt-4 mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
        <span className="inline-flex items-center gap-2">
          <Icon name="user" className="h-4 w-4 text-slate-400" />
          {group.teacher ? `Profesor/a: ${group.teacher.name}` : "Sin profesor asignado"}
        </span>
        {staff && (
          <span className="inline-flex items-center gap-2">
            <Icon name="users" className="h-4 w-4 text-slate-400" />
            {activeCount} alumno{activeCount === 1 ? "" : "s"} activo{activeCount === 1 ? "" : "s"}
            {rows.length > activeCount && ` · ${rows.length - activeCount} de baja`}
          </span>
        )}
      </div>

      {canManage && (
        <div className="mb-6">
          <GroupActions
            groupId={group.id}
            groupName={group.name}
            levels={levels}
            teachers={teachers}
            canDelete={admin}
            initial={{
              name: group.name,
              levelId: group.levelId,
              weekdays: group.weekdays,
              startTime: group.startTime ?? "",
              room: group.room ?? "",
              teacherId: group.teacherId ?? "",
            }}
          />
        </div>
      )}

      <GroupTabs groupId={group.id} active="alumnos" isStaff={staff} />

      {staff ? (
        <div className="flex flex-col gap-8">
          <section>
            <SectionTitle>Lista de alumnos</SectionTitle>
            {rows.length > 0 ? (
              <RosterTable
                rows={rows}
                accounts={candidateAccounts}
                canManage={canManage}
                isAdmin={admin}
              />
            ) : (
              <EmptyState
                icon="users"
                title="Este grupo todavía no tiene alumnos"
                description="Sumalos uno por uno o pegá la lista completa desde tu planilla."
              />
            )}
          </section>

          {canManage && (
            <section>
              <SectionTitle>Agregar alumnos</SectionTitle>
              <AddStudentPanel
                groupId={group.id}
                existingStudents={candidateStudents.map((s) => ({
                  id: s.id,
                  name: `${s.lastName}, ${s.firstName}`,
                }))}
                accounts={candidateAccounts}
              />
            </section>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {ownEnrollment?.status === EnrollmentStatus.DROPPED && (
            <Card>
              <p className="text-sm text-slate-600">Tu inscripción a este curso figura como baja.</p>
            </Card>
          )}
          {ownEnrollment && <MyGrades enrollmentId={ownEnrollment.id} />}
          {ownEnrollment && <MyAttendance enrollmentId={ownEnrollment.id} />}
        </div>
      )}
    </>
  );
}
