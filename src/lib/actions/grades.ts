"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireGroupManager } from "@/lib/authz";
import { isValidGradeKey, parseGrade } from "@/lib/grading";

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
  const { user } = await requireGroupManager(groupId);

  const parsed = z.array(changeSchema).max(MAX_CHANGES, "Son demasiados cambios a la vez").safeParse(changes);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  if (parsed.data.length === 0) return { saved: 0 };

  const enrollments = await prisma.enrollment.findMany({ where: { groupId }, select: { id: true } });
  const valid = new Set(enrollments.map((e) => e.id));

  const toDelete: { enrollmentId: string; key: string }[] = [];
  const toSave: { enrollmentId: string; key: string; value: number; retaken: boolean }[] = [];

  for (const change of parsed.data) {
    if (!valid.has(change.enrollmentId)) throw new Error("Hay un alumno que no pertenece a este grupo");
    if (!isValidGradeKey(change.key)) throw new Error("Hay una nota que no existe en la planilla");

    const grade = parseGrade(change.value);
    if (!grade.ok) throw new Error(`${change.value}: ${grade.error}`);

    if (grade.tenths === null) toDelete.push({ enrollmentId: change.enrollmentId, key: change.key });
    else toSave.push({ enrollmentId: change.enrollmentId, key: change.key, value: grade.tenths, retaken: change.retaken });
  }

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
    ]);
  } catch (err) {
    throw toActionError(err, "saveGrades");
  }

  revalidatePath("/lobby", "layout");
  return { saved: toDelete.length + toSave.length };
}
