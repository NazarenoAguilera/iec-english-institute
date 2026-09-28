import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { currentYear } from "@/lib/access";
import { isAdmin } from "@/lib/permissions";
import { Icon } from "@/components/Icon";
import { Card, PageHeader, buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Exportar datos · IEC English Institute" };

export default async function ExportPage({ searchParams }: { searchParams: Promise<{ anio?: string }> }) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const groupYears = await prisma.group.findMany({ distinct: ["year"], select: { year: true }, orderBy: { year: "desc" } });
  const years = [...new Set([currentYear(), ...groupYears.map((g) => g.year)])].sort((a, b) => b - a);

  const { anio } = await searchParams;
  const requested = Number(anio);
  const year = years.includes(requested) ? requested : years[0];
  const groupCount = await prisma.group.count({ where: { year } });

  const downloads = [
    {
      tipo: "asistencia",
      title: "Asistencia",
      description: "Cada clase dada y las faltas de cada alumno, con el total de faltas justificadas e injustificadas.",
    },
    {
      tipo: "notas",
      title: "Notas",
      description: "La planilla anual completa: notas de cada mes, parcial, final y notas especiales, con las inasistencias.",
    },
  ];

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a Administración" }}
        title="Exportar datos"
        description="Descargá una copia en Excel de toda la asistencia y las notas de un año, con una hoja por grupo. Sirve como respaldo fuera de la plataforma."
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-medium text-slate-600">Año:</span>
        {years.map((y) => (
          <a
            key={y}
            href={`/lobby/administracion/exportar?anio=${y}`}
            className={buttonClass(y === year ? "primary" : "secondary", "sm")}
            aria-current={y === year ? "true" : undefined}
          >
            {y}
          </a>
        ))}
      </div>

      {groupCount === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-surface/60 p-6 text-sm text-slate-500">
          No hay grupos en {year}, así que no hay nada para exportar.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {downloads.map((item) => (
            <Card key={item.tipo} className="flex flex-col gap-4">
              <div>
                <p className="font-semibold text-slate-900">
                  {item.title} {year}
                </p>
                <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {groupCount} grupo{groupCount === 1 ? "" : "s"}, una hoja por grupo.
                </p>
              </div>
              <a
                href={`/lobby/administracion/exportar/${item.tipo}?anio=${year}`}
                className={`${buttonClass()} self-start`}
              >
                <Icon name="download" className="h-4 w-4" />
                Descargar Excel
              </a>
            </Card>
          ))}
        </div>
      )}

      <p className="mt-6 max-w-2xl text-xs text-slate-400">
        Los archivos incluyen nombres de alumnos: guardalos en un lugar de acceso restringido. Cada profesor también puede
        descargar la planilla de sus grupos desde las pestañas Asistencia y Notas.
      </p>
    </>
  );
}
