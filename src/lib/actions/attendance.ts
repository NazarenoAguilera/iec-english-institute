"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireGroupManager } from "@/lib/authz";
import { dateKey, monthKey, parseDateInput, todayArgentina } from "@/lib/dates";
import { attendanceAuditEntries } from "@/lib/audit";
import { listName } from "@/lib/names";
import { evaluateGroupAlerts } from "@/lib/attendance/evaluate";

const MAX_DAYS_PER_SAVE = 31;

const daySchema = z.object({
  date: z.string(),
  held: z.boolean(),
  absences: z.array(z.object({ enrollmentId: z.string(), justified: z.boolean() })),
});

const attendanceSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "El mes no es válido"),
  days: z.array(daySchema).max(MAX_DAYS_PER_SAVE),
});

export type AttendanceInput = z.input<typeof attendanceSchema>;

/**
 * Guarda la asistencia de un mes: cada fecha queda registrada como clase
 * dictada (o suspendida) con sus faltas. Reemplaza lo que hubiera para esas
 * fechas y despues revisa si algun alumno tiene que recibir un aviso.
 */
export async function saveAttendance(groupId: string, input: AttendanceInput) {
  const { user, group } = await requireGroupManager(groupId);

  const parsed = attendanceSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const { month, days } = parsed.data;

  const today = todayArgentina();
  const enrollments = await prisma.enrollment.findMany({
    where: { groupId },
    select: { id: true, student: { select: { id: true, firstName: true, lastName: true } } },
  });
  const validEnrollments = new Set(enrollments.map((e) => e.id));
  const students = new Map(
    enrollments.map((e) => [e.id, { studentId: e.student.id, name: listName(e.student.firstName, e.student.lastName) }])
  );

  const seen = new Set<string>();
  const normalized = days.map((day) => {
    const date = parseDateInput(day.date);
    if (!date) throw new Error("Hay una fecha que no es válida");
    if (monthKey(date) !== month) throw new Error("Hay fechas que no pertenecen al mes elegido");
    if (date.getTime() > today.getTime()) throw new Error("No se puede cargar asistencia de fechas futuras");
    if (seen.has(day.date)) throw new Error("Hay una fecha repetida");
    seen.add(day.date);

    for (const absence of day.absences) {
      if (!validEnrollments.has(absence.enrollmentId)) {
        throw new Error("Hay un alumno que no pertenece a este grupo");
      }
    }
    return { date, held: day.held, absences: day.held ? day.absences : [] };
  });

  if (normalized.length === 0) return { saved: 0, alerts: 0 };

  try {
    await prisma.$transaction(
      async (tx) => {
        const dates = normalized.map((d) => d.date);
        const existing = await tx.attendanceSession.findMany({
          where: { groupId, date: { in: dates } },
          select: { id: true, date: true, held: true },
        });
        // Lo que había antes, para dejar en el historial solo lo que realmente cambió.
        const previousAbsences =
          existing.length > 0
            ? await tx.absence.findMany({
                where: { sessionId: { in: existing.map((s) => s.id) } },
                select: { enrollmentId: true, justified: true, session: { select: { date: true } } },
              })
            : [];
        const existingKeys = new Set(existing.map((s) => s.date.getTime()));

        const missing = normalized.filter((d) => !existingKeys.has(d.date.getTime()));
        if (missing.length > 0) {
          await tx.attendanceSession.createMany({
            data: missing.map((d) => ({ groupId, date: d.date, held: d.held, recordedById: user.id })),
          });
        }

        for (const held of [true, false]) {
          const ids = existing
            .filter((s) => normalized.find((d) => d.date.getTime() === s.date.getTime())?.held === held)
            .map((s) => s.id);
          if (ids.length > 0) {
            await tx.attendanceSession.updateMany({
              where: { id: { in: ids } },
              data: { held, recordedById: user.id },
            });
          }
        }

        const sessions = await tx.attendanceSession.findMany({
          where: { groupId, date: { in: dates } },
          select: { id: true, date: true },
        });
        const sessionByTime = new Map(sessions.map((s) => [s.date.getTime(), s.id]));

        await tx.absence.deleteMany({ where: { sessionId: { in: sessions.map((s) => s.id) } } });

        const rows = normalized.flatMap((d) =>
          d.absences.map((a) => ({
            sessionId: sessionByTime.get(d.date.getTime()) as string,
            enrollmentId: a.enrollmentId,
            justified: a.justified,
          }))
        );
        if (rows.length > 0) await tx.absence.createMany({ data: rows });

        const entries = attendanceAuditEntries({
          days: normalized,
          students,
          beforeSessions: new Map(existing.map((s) => [dateKey(s.date), { held: s.held }])),
          beforeAbsences: new Map(previousAbsences.map((a) => [`${a.enrollmentId}|${dateKey(a.session.date)}`, a.justified])),
        });
        if (entries.length > 0) {
          await tx.auditLog.createMany({
            data: entries.map((entry) => ({
              ...entry,
              actorId: user.id,
              actorName: user.name,
              groupId: group.id,
              groupName: group.name,
            })),
          });
        }
      },
      { timeout: 20_000 }
    );
  } catch (err) {
    throw toActionError(err, "saveAttendance");
  }

  let alerts = 0;
  try {
    alerts = await evaluateGroupAlerts(groupId);
  } catch (err) {
    // Que falle un aviso no debe hacer perder la asistencia ya guardada.
    console.error("[saveAttendance:alerts]", err);
  }

  revalidatePath("/lobby", "layout");
  return { saved: normalized.length, alerts };
}
