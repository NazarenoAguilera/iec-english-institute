import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { formatDateTimeArgentina } from "@/lib/dates";
import { jobHealth, parseRunResults, timeAgoEs, STALE_AFTER_HOURS, type JobHealth } from "@/lib/jobs/status";
import { Icon } from "@/components/Icon";
import { Badge, Card, PageHeader, SectionTitle, type BadgeTone } from "@/components/ui";

export const metadata: Metadata = { title: "Tareas automáticas · IEC English Institute" };

const HEALTH: Record<JobHealth, { tone: BadgeTone; label: string; box: string; text: (ago: string) => string }> = {
  ok: {
    tone: "emerald",
    label: "Funcionando",
    box: "border-emerald-200 bg-emerald-50/60",
    text: (ago) => `La última corrida fue ${ago} y salió todo bien.`,
  },
  failed: {
    tone: "red",
    label: "Con errores",
    box: "border-red-200 bg-red-50/60",
    text: (ago) =>
      `La última corrida fue ${ago} y algún trabajo falló. Algunos avisos pueden no haberse enviado: avisá a soporte técnico.`,
  },
  stale: {
    tone: "amber",
    label: "Sin ejecutarse",
    box: "border-amber-200 bg-amber-50/70",
    text: (ago) =>
      `La última corrida fue ${ago}. La tarea debería correr una vez por día, así que los avisos pueden no estar saliendo: avisá a soporte técnico.`,
  },
  never: {
    tone: "slate",
    label: "Sin datos todavía",
    box: "border-slate-200 bg-surface",
    text: () => "Todavía no hay ninguna corrida registrada. La primera aparece después de la próxima ejecución diaria.",
  },
};

export default async function JobsPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const runs = await prisma.jobRun.findMany({ orderBy: { startedAt: "desc" }, take: 14 });
  const now = new Date();
  const last = runs[0] ?? null;
  const health = jobHealth(last, now);
  const style = HEALTH[health];
  const lastResults = last ? parseRunResults(last.results) : null;

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a Administración" }}
        title="Tareas automáticas"
        description="Una vez por día, alrededor del mediodía, la plataforma envía sola los avisos de fechas, de cuota y los recordatorios de asistencia. Acá ves si salió bien."
      />

      <Card className={`mb-8 max-w-3xl ${style.box}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={style.tone}>{style.label}</Badge>
          {last && <span className="text-sm text-slate-500">{formatDateTimeArgentina(last.startedAt)} hs</span>}
        </div>
        <p className="mt-3 text-sm text-slate-700">{style.text(last ? timeAgoEs(last.startedAt, now) : "")}</p>
        {health === "failed" && (
          <p className="mt-2 text-xs text-slate-500">
            Cuando una corrida falla, los administradores reciben una notificación en la campanita.
          </p>
        )}
        {health === "stale" && (
          <p className="mt-2 text-xs text-slate-500">Se considera que algo anda mal si pasan más de {STALE_AFTER_HOURS} horas sin corridas.</p>
        )}
      </Card>

      {lastResults && (
        <section className="mb-10">
          <SectionTitle>Última corrida</SectionTitle>
          <div className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-sm">
            <ul className="divide-y divide-slate-100">
              {lastResults.jobs.map((job) => (
                <li key={job.key} className="flex items-start gap-3 px-4 py-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      job.ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    <Icon name={job.ok ? "check" : "x"} className="h-3 w-3" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">{job.label}</p>
                    <p className={`text-sm ${job.ok ? "text-slate-500" : "text-red-700"}`}>
                      {job.ok ? `${job.count ?? 0} ${job.unit}` : `Falló: ${job.error ?? "error desconocido"}`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {runs.length > 0 && (
        <section>
          <SectionTitle>Últimas corridas</SectionTitle>
          <div className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-sm">
            <ul className="divide-y divide-slate-100">
              {runs.map((run) => {
                const failedJobs = (parseRunResults(run.results)?.jobs ?? []).filter((job) => !job.ok);
                return (
                  <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <span className="text-slate-700">{formatDateTimeArgentina(run.startedAt)} hs</span>
                    {run.ok ? (
                      <Badge tone="emerald">Sin errores</Badge>
                    ) : (
                      <Badge tone="red">
                        {failedJobs.length} trabajo{failedJobs.length === 1 ? "" : "s"} con error
                      </Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-3 max-w-3xl text-xs text-slate-400">Se guardan las corridas de los últimos 90 días.</p>
        </section>
      )}
    </>
  );
}
