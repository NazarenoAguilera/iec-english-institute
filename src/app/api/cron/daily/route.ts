import { timingSafeEqual } from "node:crypto";
import { env } from "@/env";
import { runAndRecordDailyJobs } from "@/lib/jobs/recordRun";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = env.CRON_SECRET;
  if (!secret) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/** Vercel Cron llama a esta ruta una vez por día con `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  if (!env.CRON_SECRET) {
    return Response.json({ error: "CRON_SECRET no está configurada" }, { status: 503 });
  }
  if (!authorized(request)) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const result = await runAndRecordDailyJobs();
  // Un 500 hace que Vercel también marque la corrida como fallida.
  return Response.json(result, { status: result.ok ? 200 : 500 });
}
