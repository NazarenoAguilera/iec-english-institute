import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { DeleteButton } from "@/components/DeleteButton";
import { deleteStudent } from "@/lib/actions/students";

export const metadata: Metadata = {
  title: "Progreso de alumnos · IEC English Institute",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function ProgresoPage() {
  const session = await auth();
  if (session?.user.role !== "TEACHER") {
    redirect("/lobby");
  }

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
      const pct = totalClasses === 0 ? 0 : Math.round((completed / totalClasses) * 100);
      return { id: student.id, name: student.name, email: student.email, completed, pct, lastActivity };
    })
    .sort((a, b) => a.pct - b.pct);

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href="/lobby" className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver al lobby
        </Link>

        <div className="mb-6 mt-2">
          <h1 className="text-2xl font-semibold text-slate-900">Progreso de alumnos</h1>
          <p className="mt-1 text-sm text-slate-500">
            {totalClasses} clase{totalClasses === 1 ? "" : "s"} disponible
            {totalClasses === 1 ? "" : "s"} en total. Ordenado de menor a mayor avance para
            identificar rapido quien necesita un empujon.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">
                  {initials(row.name)}
                </span>
                <div>
                  <p className="font-medium text-slate-800">{row.name}</p>
                  <p className="text-xs text-slate-400">{row.email}</p>
                </div>
              </div>
              <div className="flex flex-col gap-1 sm:w-64">
                <ProgressBar completed={row.completed} total={totalClasses} />
                <p className="text-right text-xs text-slate-400">
                  {row.lastActivity
                    ? `Ultima actividad: ${row.lastActivity.toLocaleDateString("es-AR")}`
                    : "Sin actividad todavia"}
                </p>
              </div>
              <DeleteButton
                action={deleteStudent.bind(null, row.id)}
                label="Dar de baja"
                confirmMessage={`¿Dar de baja a ${row.name}? Se elimina su cuenta, progreso y comentarios. Esta accion no se puede deshacer.`}
              />
            </div>
          ))}
          {rows.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
              Todavia no hay alumnos registrados.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
