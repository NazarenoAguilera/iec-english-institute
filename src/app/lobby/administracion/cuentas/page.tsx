import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin, roleLabel } from "@/lib/permissions";
import { deleteStudent } from "@/lib/actions/students";
import { AdminToggle } from "@/components/AdminToggle";
import { DeleteButton } from "@/components/DeleteButton";
import { Avatar, Badge, Card, EmptyState, PageHeader, SectionTitle, buttonClass, inputClass } from "@/components/ui";

export const metadata: Metadata = { title: "Cuentas · IEC English Institute" };

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const [staff, students] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["TEACHER", "ADMIN"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true, isAdmin: true },
    }),
    prisma.user.findMany({
      where: {
        role: "STUDENT",
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true, email: true, student: { select: { id: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a administración" }}
        title="Cuentas"
        description="Quién tiene acceso a la plataforma. Acá das permisos de administración a profesores y eliminás cuentas de alumnos."
      />

      <section className="mb-10">
        <SectionTitle>Equipo ({staff.length})</SectionTitle>
        <div className="flex flex-col gap-2">
          {staff.map((member) => (
            <Card key={member.id} className="flex items-center justify-between gap-4 !p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={member.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{member.name}</p>
                  <p className="truncate text-xs text-slate-500">{member.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge tone={member.role === "ADMIN" || member.isAdmin ? "indigo" : "sky"}>{roleLabel(member)}</Badge>
                {member.role === "TEACHER" && (
                  <div className="flex items-center gap-2">
                    <span className="hidden text-xs text-slate-500 sm:inline">Administrador/a</span>
                    <AdminToggle userId={member.id} isAdmin={member.isAdmin} name={member.name} />
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle>Alumnos {query ? `(resultados para “${query}”)` : ""}</SectionTitle>
        <form className="mb-4 flex max-w-md gap-2">
          <input name="q" defaultValue={query} placeholder="Buscar por nombre o email" aria-label="Buscar alumno" className={inputClass} />
          <button className={buttonClass("secondary")}>Buscar</button>
        </form>
        <div className="flex flex-col gap-2">
          {students.map((student) => (
            <Card key={student.id} className="flex items-center justify-between gap-4 !p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={student.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{student.name}</p>
                  <p className="truncate text-xs text-slate-500">{student.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {!student.student && <Badge tone="amber">Sin vincular</Badge>}
                <DeleteButton
                  label="Eliminar cuenta"
                  action={deleteStudent.bind(null, student.id)}
                  confirmMessage={`¿Eliminar la cuenta de ${student.name}? Se borran su progreso y sus comentarios. Esta acción no se puede deshacer.`}
                />
              </div>
            </Card>
          ))}
          {students.length === 0 && (
            <EmptyState icon="users" title={query ? "Sin resultados" : "Todavía no hay alumnos registrados"} />
          )}
        </div>
      </section>
    </>
  );
}
