import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { currentYear } from "@/lib/access";
import { isAdmin, isStaff } from "@/lib/permissions";
import { compareByLastName, normalizeName } from "@/lib/names";
import { LinkSuggestionButton } from "@/components/LinkSuggestionButton";
import { DeleteButton } from "@/components/DeleteButton";
import { CleanOrphansButton } from "@/components/CleanOrphansButton";
import { deleteRosterStudent } from "@/lib/actions/students";
import { Avatar, Badge, Card, EmptyState, PageHeader, SectionTitle, inputClass, buttonClass } from "@/components/ui";
import Link from "next/link";

export const metadata: Metadata = { title: "Alumnos · IEC English Institute" };

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user)) redirect("/lobby");

  const { q } = await searchParams;
  const query = normalizeName(q ?? "");
  const admin = isAdmin(user);
  const year = currentYear();

  const students = await prisma.student.findMany({
    where: admin ? {} : { enrollments: { some: { group: { teacherId: user.id } } } },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      userId: true,
      user: { select: { email: true } },
      enrollments: {
        where: { group: { year } },
        select: { status: true, group: { select: { id: true, name: true } } },
      },
    },
  });

  const unlinkedAccounts = await prisma.user.findMany({
    where: { role: "STUDENT", student: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true },
  });

  const withoutGroup = admin ? await prisma.student.count({ where: { enrollments: { none: {} } } }) : 0;

  const linkable = students.filter((s) => !s.userId);
  const suggestions = unlinkedAccounts.map((account) => {
    const key = normalizeName(account.name);
    const match = linkable.find(
      (s) =>
        normalizeName(`${s.firstName} ${s.lastName}`) === key ||
        normalizeName(`${s.lastName} ${s.firstName}`) === key
    );
    return { account, match };
  });

  const rows = students
    .sort(compareByLastName)
    .filter((s) => !query || normalizeName(`${s.lastName} ${s.firstName} ${s.user?.email ?? ""}`).includes(query))
    .slice(0, 300);

  return (
    <>
      <PageHeader
        title="Alumnos"
        description={
          admin
            ? "Todos los alumnos cargados en las listas de los grupos y las cuentas que todavía no están vinculadas."
            : "Los alumnos de tus grupos y las cuentas que todavía no están vinculadas."
        }
      />

      {unlinkedAccounts.length > 0 && (
        <section className="mb-10">
          <SectionTitle>Cuentas sin vincular ({unlinkedAccounts.length})</SectionTitle>
          <p className="mb-3 max-w-2xl text-sm text-slate-500">
            Son alumnos que se registraron pero todavía no están asociados a un lugar en la lista de
            un grupo. Hasta entonces no ven sus cursos, asistencia ni notas.
          </p>
          <div className="flex flex-col gap-2">
            {suggestions.map(({ account, match }) => (
              <Card key={account.id} className="flex flex-col gap-3 !p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={account.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{account.name}</p>
                    <p className="truncate text-xs text-slate-500">{account.email}</p>
                  </div>
                </div>
                {match ? (
                  <LinkSuggestionButton
                    studentId={match.id}
                    userId={account.id}
                    label={`Vincular con ${match.lastName}, ${match.firstName}`}
                  />
                ) : (
                  <p className="text-xs text-slate-500">
                    Sin coincidencia. Sumala desde el grupo con &ldquo;Ya cargado o con cuenta&rdquo;.
                  </p>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle>Alumnos en listas ({students.length})</SectionTitle>
        {admin && withoutGroup > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-4 py-3">
            <p className="text-sm text-amber-900">
              {withoutGroup} alumno{withoutGroup === 1 ? "" : "s"} no {withoutGroup === 1 ? "está" : "están"} en ningún grupo.
            </p>
            <CleanOrphansButton count={withoutGroup} />
          </div>
        )}
        <form className="mb-4 flex max-w-md gap-2">
          <input name="q" defaultValue={q ?? ""} placeholder="Buscar por nombre o email" aria-label="Buscar alumno" className={inputClass} />
          <button className={buttonClass("secondary")}>Buscar</button>
        </form>

        {rows.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-surface shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Alumno</th>
                  <th className="px-4 py-3 font-semibold">Grupos</th>
                  <th className="px-4 py-3 font-semibold">Cuenta</th>
                  {admin && <th className="px-4 py-3 text-right font-semibold">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" />
                        <span className="font-medium text-slate-800">
                          {s.lastName}, {s.firstName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {s.enrollments.length === 0 && <span className="text-slate-400">Sin grupo este año</span>}
                        {s.enrollments.map((e) => (
                          <Link key={e.group.id} href={`/lobby/grupos/${e.group.id}`}>
                            <Badge tone={e.status === EnrollmentStatus.ACTIVE ? "sky" : "amber"}>
                              {e.group.name}
                              {e.status === EnrollmentStatus.DROPPED ? " · baja" : ""}
                            </Badge>
                          </Link>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {s.user ? (
                        <span className="text-slate-600">{s.user.email}</span>
                      ) : (
                        <Badge tone="slate">Sin cuenta</Badge>
                      )}
                    </td>
                    {admin && (
                      <td className="px-4 py-3 text-right">
                        <DeleteButton
                          label="Eliminar"
                          action={deleteRosterStudent.bind(null, s.id)}
                          confirmMessage={`¿Eliminar definitivamente a ${s.firstName} ${s.lastName} de la lista del instituto? Se borran también sus inscripciones, faltas y notas. Su cuenta, si tiene, no se elimina. Esta acción no se puede deshacer.`}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="users"
            title={query ? "No encontramos alumnos con esa búsqueda" : "Todavía no hay alumnos cargados"}
            description={query ? undefined : "Cargá la lista de cada grupo desde la sección Grupos."}
          />
        )}
      </section>
    </>
  );
}
