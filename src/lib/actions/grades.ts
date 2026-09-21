"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireGroupManager } from "@/lib/authz";
import { isValidGradeKey, parseGrade } from "@/lib/grading";
import { gradeAuditEntries, gradeCellId, type GradeWrite } from "@/lib/audit";
import { listName } from "@/lib/names";

const MAX_CHANGES = 600;

const changeSchema = z.object({
  enrollmentId: z.string(),
  key: z.string(),
  /** Nota tal como se escribió ("8,5"). Vacío borra la nota. */
  value: z.string(),
  /** Marca la nota como recuperatorio (la nota final que reemplazó a la anterior). */
  retaken: z.boolean(),
});

export type GradeChange = z.input<typeof changeSchema>;

/** Guarda las celdas modificadas de la planilla de notas de un grupo. */
export async function saveGrades(groupId: string, changes: GradeChange[]) {
  const { user, group } = await requireGroupManager(groupId);

  const parsed = z.array(changeSchema).max(MAX_CHANGES, "Son demasiados cambios a la vez").safeParse(changes);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  if (parsed.data.length === 0) return { saved: 0 };

  const enrollments = await prisma.enrollment.findMany({
    where: { groupId },
    select: { id: true, student: { select: { id: true, firstName: true, lastName: true } } },
  });
  const valid = new Set(enrollments.map((e) => e.id));
  const students = new Map(
    enrollments.map((e) => [e.id, { studentId: e.student.id, name: listName(e.student.firstName, e.student.lastName) }])
  );

  const toDelete: { enrollmentId: string; key: string }[] = [];
  const toSave: { enrollmentId: string; key: string; value: number; retaken: boolean }[] = [];
  const writes: GradeWrite[] = [];

  for (const change of parsed.data) {
    if (!valid.has(change.enrollmentId)) throw new Error("Hay un alumno que no pertenece a este grupo");
    if (!isValidGradeKey(change.key)) throw new Error("Hay una nota que no existe en la planilla");

    const grade = parseGrade(change.value);
    if (!grade.ok) throw new Error(`${change.value}: ${grade.error}`);

    writes.push({ enrollmentId: change.enrollmentId, key: change.key, tenths: grade.tenths, retaken: change.retaken });
    if (grade.tenths === null) toDelete.push({ enrollmentId: change.enrollmentId, key: change.key });
    else toSave.push({ enrollmentId: change.enrollmentId, key: change.key, value: grade.tenths, retaken: change.retaken });
  }

  // Lo que había antes, para dejar en el historial solo lo que realmente cambió.
  const previous = await prisma.grade.findMany({
    where: { OR: writes.map(({ enrollmentId, key }) => ({ enrollmentId, key })) },
    select: { enrollmentId: true, key: true, value: true, retaken: true },
  });
  const entries = gradeAuditEntries({
    writes,
    students,
    before: new Map(previous.map((g) => [gradeCellId(g.enrollmentId, g.key), { value: g.value, retaken: g.retaken }])),
  });

  try {
    await prisma.$transaction([
      ...(toDelete.length > 0 ? [prisma.grade.deleteMany({ where: { OR: toDelete } })] : []),
      ...toSave.map((grade) =>
        prisma.grade.upsert({
          where: { enrollmentId_key: { enrollmentId: grade.enrollmentId, key: grade.key } },
          update: { value: grade.value, retaken: grade.retaken, updatedById: user.id },
          create: { ...grade, updatedById: user.id },
        })
      ),
      ...(entries.length > 0
        ? [
            prisma.auditLog.createMany({
              data: entries.map((entry) => ({
                ...entry,
                actorId: user.id,
                actorName: user.name,
                groupId: group.id,
                groupName: group.name,
              })),
            }),
          ]
        : []),
    ]);
  } catch (err) {
    throw toActionError(err, "saveGrades");
  }

  revalidatePath("/lobby", "layout");
  return { saved: toDelete.length + toSave.length };
}
