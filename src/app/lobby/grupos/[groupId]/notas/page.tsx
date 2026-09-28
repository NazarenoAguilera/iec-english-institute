import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin, isStaff } from "@/lib/permissions";
import { compareByLastName, listName } from "@/lib/names";
import { formatGrade, periodForMonth } from "@/lib/grading";
import { GroupTabs } from "@/components/GroupTabs";
import { GradesGrid, type CellValue, type GradeRow } from "@/components/GradesGrid";
import { Icon } from "@/components/Icon";
import { PageHeader, buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Notas · IEC English Institute" };

export default async function GradesPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaff(user)) redirect(`/lobby/grupos/${groupId}`);

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      enrollments: {
        include: {
          student: { select: { firstName: true, lastName: true } },
          grades: true,
        },
      },
    },
  });
  if (!group) notFound();
  if (!isAdmin(user) && group.teacherId !== user.id) notFound();

  const year = group.year;
  const absences = await prisma.absence.findMany({
    where: {
      enrollment: { groupId },
      session: { held: true, date: { gte: new Date(Date.UTC(year, 0, 1)), lte: new Date(Date.UTC(year, 11, 31)) } },
    },
    select: { enrollmentId: true, session: { select: { date: true } } },
  });

  const monthlyAbsences: Record<string, number> = {};
  for (const absence of absences) {
    const period = periodForMonth(absence.session.date.getUTCMonth());
    if (!period) continue;
    const key = `${absence.enrollmentId}|${period.id}`;
    monthlyAbsences[key] = (monthlyAbsences[key] ?? 0) + 1;
  }

  const initial: Record<string, CellValue> = {};
  for (const enrollment of group.enrollments) {
    for (const grade of enrollment.grades) {
      initial[`${enrollment.id}|${grade.key}`] = { value: formatGrade(grade.value), retaken: grade.retaken };
    }
  }

  const rows: GradeRow[] = [...group.enrollments]
    .sort((a, b) => compareByLastName(a.student, b.student))
    .map((enrollment) => ({
      enrollmentId: enrollment.id,
      name: listName(enrollment.student.firstName, enrollment.student.lastName),
      dropped: enrollment.status === "DROPPED",
    }));

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/grupos", label: "Volver a grupos" }}
        eyebrow="Notas"
        title={group.name}
        description="Planilla del año: evaluación escrita, oral, audición y trabajo práctico de cada mes, el parcial, el final y las notas especiales."
        actions={
          <a href={`/lobby/grupos/${groupId}/exportar/notas`} className={buttonClass("secondary")}>
            <Icon name="download" className="h-4 w-4" />
            Descargar Excel
          </a>
        }
      />

      <GroupTabs groupId={groupId} active="notas" isStaff />

      {rows.length > 0 ? (
        <GradesGrid groupId={groupId} rows={rows} initial={initial} monthlyAbsences={monthlyAbsences} />
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-surface/60 p-6 text-sm text-slate-500">
          Este grupo todavía no tiene alumnos. Cargá la lista en la pestaña Alumnos.
        </p>
      )}
    </>
  );
}
