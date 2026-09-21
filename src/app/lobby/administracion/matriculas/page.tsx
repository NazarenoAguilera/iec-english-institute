import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { MatriculaRow } from "@/components/MatriculaRow";
import { CreateMatriculaButton } from "@/components/CreateMatriculaButton";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Matrículas · IEC English Institute" };

export default async function MatriculasPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const matriculas = await prisma.validMatricula.findMany({ orderBy: [{ role: "asc" }, { code: "asc" }] });

  const usedByIds = matriculas.map((m) => m.usedByUserId).filter((id): id is string => id !== null);
  const users = usedByIds.length
    ? await prisma.user.findMany({
        where: { id: { in: usedByIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));
  const unusedCount = matriculas.filter((m) => !m.usedByUserId).length;

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a administración" }}
        title="Matrículas del equipo"
        description={`${unusedCount} disponible${
          unusedCount === 1 ? "" : "s"
        }. Compartí el código con la persona para que se registre en /register desde la opción "Soy profesor/a o administrador/a".`}
        actions={<CreateMatriculaButton />}
      />

      <div className="flex flex-col gap-2">
        {matriculas.map((m) => (
          <MatriculaRow
            key={m.id}
            matricula={m}
            usedBy={m.usedByUserId ? userMap.get(m.usedByUserId) : undefined}
          />
        ))}
        {matriculas.length === 0 && (
          <EmptyState icon="key" title="Todavía no hay matrículas generadas" />
        )}
      </div>
    </>
  );
}
