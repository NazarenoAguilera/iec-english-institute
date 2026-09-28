import { prisma } from "@/lib/prisma";
import { KIND_LABEL, PERIODS, SPECIALS, formatGrade, gradeKey, isPassing } from "@/lib/grading";
import { Card, SectionTitle } from "@/components/ui";

/** Las notas del propio alumno (nunca las de otros): se llama con su inscripción. */
export async function MyGrades({ enrollmentId }: { enrollmentId: string }) {
  const grades = await prisma.grade.findMany({
    where: { enrollmentId },
    select: { key: true, value: true, retaken: true },
  });
  const byKey = new Map(grades.map((g) => [g.key, g]));

  function renderGrade(key: string) {
    const grade = byKey.get(key);
    if (!grade) return <span className="text-slate-300">—</span>;
    return (
      <span
        title={grade.retaken ? "Recuperatorio" : undefined}
        className={`inline-flex min-w-9 items-center justify-center rounded-md px-2 py-0.5 text-sm font-semibold ${
          grade.retaken
            ? "bg-orange-200 text-slate-900"
            : isPassing(grade.value)
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
        }`}
      >
        {formatGrade(grade.value)}
      </span>
    );
  }

  const periods = PERIODS.filter((period) => period.kinds.some((kind) => byKey.has(gradeKey(period.id, kind))));
  const specials = SPECIALS.filter((special) => byKey.has(special.key));

  return (
    <section>
      <SectionTitle>Tus notas</SectionTitle>
      {periods.length === 0 && specials.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">Todavía no tenés notas cargadas.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {periods.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-surface shadow-sm">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3 font-semibold">Período</th>
                    {(["E", "O", "A", "TP"] as const).map((kind) => (
                      <th key={kind} className="px-3 py-3 text-center font-semibold">
                        {KIND_LABEL[kind]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {periods.map((period) => (
                    <tr key={period.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{period.label}</p>
                        <p className="text-xs text-slate-400">{period.month}</p>
                      </td>
                      {(["E", "O", "A", "TP"] as const).map((kind) => (
                        <td key={kind} className="px-3 py-3 text-center">
                          {period.kinds.includes(kind) ? renderGrade(gradeKey(period.id, kind)) : null}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {specials.length > 0 && (
            <Card>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Notas especiales</p>
              <div className="flex flex-wrap gap-x-8 gap-y-3">
                {specials.map((special) => (
                  <div key={special.key} className="flex items-center gap-3">
                    <span className="text-sm text-slate-600">{special.label}</span>
                    {renderGrade(special.key)}
                  </div>
                ))}
              </div>
            </Card>
          )}

          <p className="text-xs text-slate-500">
            Se aprueba con 7 o más. Las notas en naranja son recuperatorios: reemplazan a la nota anterior.
          </p>
        </div>
      )}
    </section>
  );
}
