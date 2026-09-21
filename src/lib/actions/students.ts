"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin } from "@/lib/authz";

/** Elimina por completo la cuenta de un alumno (no confundir con darlo de baja de un curso). */
export async function deleteStudent(userId: string) {
  await requireAdmin();

  try {
    const student = await prisma.user.findUnique({ where: { id: userId } });
    if (!student || student.role !== Role.STUDENT) {
      throw new Error("El alumno no existe");
    }

    await prisma.$transaction([
      prisma.comment.deleteMany({ where: { authorId: userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
  } catch (err) {
    if (err instanceof Error && err.message === "El alumno no existe") {
      throw err;
    }
    throw toActionError(err, "deleteStudent");
  }

  revalidatePath("/lobby/administracion/cuentas");
  revalidatePath("/lobby/alumnos");
}

/**
 * Elimina definitivamente a un alumno de la lista del instituto, con sus
 * inscripciones, asistencia y notas. Su cuenta (si tiene) no se toca: solo queda
 * desvinculada.
 */
export async function deleteRosterStudent(studentId: string) {
  await requireAdmin();

  try {
    await prisma.student.delete({ where: { id: studentId } });
  } catch (err) {
    throw toActionError(err, "deleteRosterStudent");
  }

  revalidatePath("/lobby", "layout");
}

/** Limpia de una vez a los alumnos que ya no están en ningún grupo. Devuelve cuántos eliminó. */
export async function deleteStudentsWithoutGroup(): Promise<number> {
  await requireAdmin();

  try {
    const { count } = await prisma.student.deleteMany({ where: { enrollments: { none: {} } } });
    revalidatePath("/lobby", "layout");
    return count;
  } catch (err) {
    throw toActionError(err, "deleteStudentsWithoutGroup");
  }
}
