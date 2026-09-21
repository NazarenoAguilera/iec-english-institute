import { todayArgentina } from "@/lib/dates";
import { cleanUpNotifications } from "@/lib/jobs/cleanup";
import { sendAttendanceReminders } from "@/lib/jobs/attendanceReminders";
import { sendEventReminders } from "@/lib/jobs/eventReminders";
import { sendFeeReminders } from "@/lib/jobs/feeReminders";

type JobResult = { ok: true; count: number } | { ok: false; error: string };

async function run(name: string, job: () => Promise<number>): Promise<JobResult> {
  try {
    return { ok: true, count: await job() };
  } catch (err) {
    console.error(`[cron:${name}]`, err);
    return { ok: false, error: err instanceof Error ? err.message : "error" };
  }
}

/** Tarea diaria: cada trabajo es independiente, si uno falla los demás igual corren. */
export async function runDailyJobs(now: Date = new Date()) {
  const today = todayArgentina(now);

  return {
    date: today.toISOString().slice(0, 10),
    eventReminders: await run("eventReminders", () => sendEventReminders(today)),
    attendanceReminders: await run("attendanceReminders", () => sendAttendanceReminders(now)),
    feeReminders: await run("feeReminders", () => sendFeeReminders(now)),
    notificationCleanup: await run("notificationCleanup", () => cleanUpNotifications(now)),
  };
}
