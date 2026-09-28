import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { formatDateTimeArgentina } from "@/lib/dates";
import { Badge, EmptyState, PageHeader, buttonClass, inputClass } from "@/components/ui";

export const metadata: Metadata = { title: "Historial de cambios · IEC English Institute" };

const PAGE_SIZE = 40;

type SearchParams = { grupo?: string; tipo?: string; q?: string; pagina?: string };

export default async function HistoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const { grupo = "", tipo = "", q = "", pagina } = await searchParams;
  const text = q.trim();
  const page = Math.max(1, Number.parseInt(pagina ?? "1", 10) || 1);

  const where: Prisma.AuditLogWhereInput = {
    ...(grupo ? { groupId: grupo } : {}),
    ...(tipo === "GRADE" || tipo === "ATTENDANCE" ? { kind: tipo } : {}),
    ...(text
      ? {
          OR: [
            { studentName: { contains: text, mode: "insensitive" } },
            { actorName: { contains: text, mode: "insensitive" } },
            { groupName: { contains: text, mode: "insensitive" } },
            { summary: { contains: text, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [entries, total, groups] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.auditLog.count({ where }),
    prisma.group.findMany({ orderBy: [{ year: "desc" }, { name: "asc" }], select: { id: true, name: true, year: true } }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (target: number) => {
    const params = new URLSearchParams();
    if (grupo) params.set("grupo", grupo);
    if (tipo) params.set("tipo", tipo);
    if (text) params.set("q", text);
    if (target > 1) params.set("pagina", String(target));
    const query = params.toString();
    return `/lobby/administracion/historial${query ? `?${query}` : ""}`;
  };
  const filtered = Boolean(grupo || tipo || text);

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a Administración" }}
        title="Historial de cambios"
        description="Quién cargó o modificó notas y asistencia, y cuándo. Solo lo ve la administración. Se registra cada cambio real: guardar de nuevo lo mismo no deja nada."
      />

      <form className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_1fr_auto]">
        <select name="grupo" defaultValue={grupo} aria-label="Grupo" className={inputClass}>
          <option value="">Todos los grupos</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} ({g.year})
            </option>
          ))}
        </select>
        <select name="tipo" defaultValue={tipo} aria-label="Tipo de cambio" className={inputClass}>
          <option value="">Notas y asistencia</option>
          <option value="GRADE">Solo notas</option>
          <option value="ATTENDANCE">Solo asistencia</option>
        </select>
        <input name="q" defaultValue={text} placeholder="Buscar alumno, profesor o texto" aria-label="Buscar" className={inputClass} />
        <div className="flex gap-2">
          <button className={buttonClass()}>Filtrar</button>
          {filtered && (
            <Link href="/lobby/administracion/historial" className={buttonClass("secondary")}>
              Limpiar
            </Link>
          )}
        </div>
      </form>

      {entries.length > 0 ? (
        <>
          <p className="mb-3 text-sm text-slate-500">
            {total} cambio{total === 1 ? "" : "s"}
            {filtered ? " con estos filtros" : " registrados"}.
          </p>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-surface shadow-sm">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Cuándo</th>
                  <th className="px-4 py-3 font-semibold">Quién</th>
                  <th className="px-4 py-3 font-semibold">Grupo</th>
                  <th className="px-4 py-3 font-semibold">Alumno</th>
                  <th className="px-4 py-3 font-semibold">Cambio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTimeArgentina(entry.createdAt)}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.actorName}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.groupName}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.studentName ?? <span className="text-slate-300">—</span>}</td>
                    <td className="px-4 py-3">
                      <Badge tone={entry.kind === "GRADE" ? "indigo" : "sky"}>{entry.kind === "GRADE" ? "Nota" : "Asistencia"}</Badge>
                      <p className="mt-1 text-slate-700">{entry.summary}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3 text-sm">
              {page > 1 ? (
                <Link href={link(page - 1)} className={buttonClass("secondary", "sm")}>
                  Anterior
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate-500">
                Página {page} de {pages}
              </span>
              {page < pages ? (
                <Link href={link(page + 1)} className={buttonClass("secondary", "sm")}>
                  Siguiente
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          icon="clipboard"
          title={filtered ? "No hay cambios con esos filtros" : "Todavía no hay cambios registrados"}
          description={
            filtered
              ? undefined
              : "A partir de ahora, cada vez que un profesor cargue o modifique notas y asistencia, va a quedar acá."
          }
        />
      )}
    </>
  );
}
