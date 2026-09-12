import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { MatriculaRow } from "@/components/MatriculaRow";
import { CreateMatriculaButton } from "@/components/CreateMatriculaButton";

export const metadata: Metadata = {
  title: "Matriculas · IEC English Institute",
};

export default async function MatriculasPage() {
  const session = await auth();
  if (session?.user.role !== "TEACHER") {
    redirect("/lobby");
  }

  const matriculas = await prisma.validMatricula.findMany({ orderBy: { code: "asc" } });

  const usedByIds = matriculas
    .map((m) => m.usedByUserId)
    .filter((id): id is string => id !== null);

  const users = usedByIds.length
    ? await prisma.user.findMany({
        where: { id: { in: usedByIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  const unusedCount = matriculas.filter((m) => !m.usedByUserId).length;

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href="/lobby" className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver al lobby
        </Link>

        <div className="mb-6 mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Matriculas de profesor</h1>
            <p className="mt-1 text-sm text-slate-500">
              {unusedCount} disponible{unusedCount === 1 ? "" : "s"} para entregar a nuevos
              profesores. Compartile el codigo a la persona para que se registre en{" "}
              <span className="font-medium">/register</span> como profesor.
            </p>
          </div>
          <CreateMatriculaButton />
        </div>

        <div className="flex flex-col gap-2">
          {matriculas.map((m) => (
            <MatriculaRow
              key={m.id}
              matricula={m}
              usedBy={m.usedByUserId ? userMap.get(m.usedByUserId) : undefined}
            />
          ))}
          {matriculas.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
              Todavia no hay matriculas generadas.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
