import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { currentYear } from "@/lib/access";
import { isAdmin, isStaff } from "@/lib/permissions";
import { GroupCard } from "@/components/GroupCard";
import { EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Grupos · IEC English Institute" };

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { ver } = await searchParams;
  const staff = isStaff(user);
  const admin = isAdmin(user);
  const onlyMine = user.role === "TEACHER" && (!admin || ver === "mios");
  const year = currentYear();

  const groupSelect = {
    id: true,
    name: true,
    weekdays: true,
    startTime: true,
    room: true,
    level: { select: { name: true, kind: true } },
    teacher: { select: { name: true } },
  } as const;

  let cards: {
    id: string;
    name: string;
    weekdays: number[];
    startTime: string | null;
    room: string | null;
    levelName: string;
    levelKind: "REGULAR" | "CONVERSATION" | "LANGUAGE";
    teacherName: string | null;
    activeStudents?: number;
  }[];

  if (staff) {
    const groups = await prisma.group.findMany({
      where: { year, ...(onlyMine ? { teacherId: user.id } : {}) },
      orderBy: [{ level: { order: "asc" } }, { name: "asc" }],
      select: {
        ...groupSelect,
        _count: { select: { enrollments: { where: { status: EnrollmentStatus.ACTIVE } } } },
      },
    });
    cards = groups.map((g) => ({
      id: g.id,
      name: g.name,
      weekdays: g.weekdays,
      startTime: g.startTime,
      room: g.room,
      levelName: g.level.name,
      levelKind: g.level.kind,
      teacherName: g.teacher?.name ?? null,
      activeStudents: g._count.enrollments,
    }));
  } else {
    const enrollments = await prisma.enrollment.findMany({
      where: { student: { userId: user.id }, status: EnrollmentStatus.ACTIVE, group: { year } },
      orderBy: { group: { name: "asc" } },
      select: { group: { select: groupSelect } },
    });
    cards = enrollments.map(({ group: g }) => ({
      id: g.id,
      name: g.name,
      weekdays: g.weekdays,
      startTime: g.startTime,
      room: g.room,
      levelName: g.level.name,
      levelKind: g.level.kind,
      teacherName: g.teacher?.name ?? null,
    }));
  }

  return (
    <>
      <PageHeader
        eyebrow={`Ciclo lectivo ${year}`}
        title={staff ? "Grupos" : "Mis cursos"}
        description={
          staff
            ? onlyMine
              ? "Los grupos que tenés a cargo. Desde cada uno cargás la lista de alumnos."
              : "Todos los grupos del instituto, con su profesor, días y horarios."
            : "Los cursos en los que estás inscripto/a este año."
        }
        actions={
          staff && (
            <Link href="/lobby/grupos/nuevo" className={buttonClass()}>
              <Icon name="plus" className="h-4 w-4" />
              Crear grupo
            </Link>
          )
        }
      />

      {staff && admin && user.role === "TEACHER" && (
        <div className="mb-6 inline-flex rounded-lg bg-slate-100 p-1 text-sm font-medium">
          <Link
            href="/lobby/grupos"
            className={`rounded-md px-3 py-1.5 transition ${!onlyMine ? "bg-surface text-accent-strong shadow-sm" : "text-slate-500"}`}
          >
            Todos
          </Link>
          <Link
            href="/lobby/grupos?ver=mios"
            className={`rounded-md px-3 py-1.5 transition ${onlyMine ? "bg-surface text-accent-strong shadow-sm" : "text-slate-500"}`}
          >
            Solo los míos
          </Link>
        </div>
      )}

      {cards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((group) => (
            <GroupCard key={group.id} group={group} />
          ))}
        </div>
      ) : staff ? (
        <EmptyState
          icon="users"
          title={onlyMine ? "Todavía no tenés grupos a cargo" : "Todavía no hay grupos cargados"}
          description="Creá un grupo con su nivel, días y horario. Después sumás a sus alumnos."
          action={
            <Link href="/lobby/grupos/nuevo" className={buttonClass()}>
              Crear el primer grupo
            </Link>
          }
        />
      ) : (
        <EmptyState
          icon="users"
          title="Todavía no estás inscripto/a en ningún curso"
          description="Cuando tu profesor/a te sume a la lista de un grupo, lo vas a ver acá. Mientras tanto podés explorar el contenido."
          action={
            <Link href="/lobby/contenido" className={buttonClass()}>
              Ver contenido
            </Link>
          }
        />
      )}
    </>
  );
}
