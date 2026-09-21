import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { addDays } from "@/lib/dates";
import { notifyAdmins } from "@/lib/notify";
import { runDailyJobs } from "@/lib/jobs/runDaily";
import { failureMessage, summarizeJobs } from "@/lib/jobs/status";

const KEEP_RUNS_DAYS = 90;
const ALERT_LIFETIME_DAYS = 7;

/**
 * Corre la tarea diaria y deja constancia: guarda el resultado de cada trabajo
 * (para mostrarlo en Administración) y, si alguno falló, avisa a la administración
 * con una notificación dentro de la plataforma. Guardar el registro o avisar nunca
 * puede romper la tarea en sí.
 */
export async function runAndRecordDailyJobs(now: Date = new Date()) {
  const startedAt = new Date();
  const summary = await runDailyJobs(now);
  const jobs = summarizeJobs(summary);
  const ok = jobs.every((job) => job.ok);

  try {
    await prisma.jobRun.create({
      data: {
        startedAt,
        finishedAt: new Date(),
        ok,
        results: { date: summary.date, jobs } as unknown as Prisma.InputJsonValue,
      },
    });
    await prisma.jobRun.deleteMany({ where: { startedAt: { lt: addDays(now, -KEEP_RUNS_DAYS) } } });
  } catch (err) {
    console.error("[cron:recordRun]", err);
  }

  if (!ok) {
    try {
      await notifyAdmins(NotificationType.SYSTEM_ALERT, failureMessage(jobs), "/lobby/administracion/tareas", {
        expiresAt: addDays(now, ALERT_LIFETIME_DAYS),
      });
    } catch (err) {
      console.error("[cron:notifyAdmins]", err);
    }
  }

  return { ...summary, ok };
}
