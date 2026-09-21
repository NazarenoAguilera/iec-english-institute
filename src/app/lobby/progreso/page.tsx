import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isStaff } from "@/lib/permissions";
import { ProgressBar } from "@/components/ProgressBar";
import { Avatar, Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Progreso · IEC English Institute" };

export default async function ProgresoPage() {
  const user = await getCurrentUser();
  if (!user || !isStaff(user)) redirect("/lobby");

  const [students, totalClasses] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        completions: { select: { completedAt: true } },
      },
    }),
    prisma.class.count(),
  ]);

  const rows = students
    .map((student) => {
      const completed = student.completions.length;
      const lastActivity = student.completions.reduce<Date | null>((latest, c) => {
        return !latest || c.completedAt > latest ? c.completedAt : latest;
      }, null);
      return { id: student.id, name: student.name, email: student.email, completed, lastActivity };
    })
    .sort((a, b) => a.completed - b.completed);

  return (
    <>
      <PageHeader
        title="Progreso en el contenido"
        description={`${totalClasses} clase${totalClasses === 1 ? "" : "s"} disponible${
          totalClasses === 1 ? "" : "s"
        } en total. Ordenado de menor a mayor avance para identificar rápido quién necesita un empujón.`}
      />

      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <Card
            key={row.id}
            className="flex flex-col gap-3 !p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <Avatar name={row.name} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-800">{row.name}</p>
                <p className="truncate text-xs text-slate-400">{row.email}</p>
              </div>
            </div>
            <div className="flex flex-col gap-1 sm:w-72">
              <ProgressBar completed={row.completed} total={totalClasses} />
              <p className="text-right text-xs text-slate-400">
                {row.lastActivity
                  ? `Última actividad: ${row.lastActivity.toLocaleDateString("es-AR")}`
                  : "Sin actividad todavía"}
              </p>
            </div>
          </Card>
        ))}
        {rows.length === 0 && (
          <EmptyState icon="users" title="Todavía no hay alumnos registrados" />
        )}
      </div>
    </>
  );
}
