import { prisma } from "@/lib/prisma";
import { capitalizeFirst, dateKey, formatMonthEs } from "@/lib/dates";
import { Badge, Card, SectionTitle } from "@/components/ui";

/** Las inasistencias del propio alumno en un grupo, agrupadas por mes. */
export async function MyAttendance({ enrollmentId }: { enrollmentId: string }) {
  const absences = await prisma.absence.findMany({
    where: { enrollmentId, session: { held: true } },
    orderBy: { session: { date: "asc" } },
    select: { justified: true, session: { select: { date: true } } },
  });

  const byMonth = new Map<string, { label: string; days: { day: number; justified: boolean }[] }>();
  for (const absence of absences) {
    const date = absence.session.date;
    const key = dateKey(date).slice(0, 7);
    const entry = byMonth.get(key) ?? {
      label: capitalizeFirst(formatMonthEs(date.getUTCFullYear(), date.getUTCMonth())),
      days: [],
    };
    entry.days.push({ day: date.getUTCDate(), justified: absence.justified });
    byMonth.set(key, entry);
  }

  return (
    <section>
      <SectionTitle>Tu asistencia</SectionTitle>
      <Card>
        <div className="flex items-baseline gap-2">
          <p className="text-3xl font-semibold text-slate-900">{absences.length}</p>
          <p className="text-sm text-slate-500">falta{absences.length === 1 ? "" : "s"} en el año</p>
        </div>

        {byMonth.size > 0 ? (
          <ul className="mt-5 flex flex-col gap-3">
            {[...byMonth.entries()].map(([key, entry]) => (
              <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 first:border-0 first:pt-0">
                <span className="w-40 text-sm font-medium text-slate-700">{entry.label}</span>
                <div className="flex flex-wrap gap-1.5">
                  {entry.days.map((d) => (
                    <Badge key={d.day} tone={d.justified ? "amber" : "red"}>
                      {d.day}
                      {d.justified ? " · justificada" : ""}
                    </Badge>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-500">Todavía no tenés faltas registradas. ¡Seguí así!</p>
        )}
      </Card>
    </section>
  );
}
