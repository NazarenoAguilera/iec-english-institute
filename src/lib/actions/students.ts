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
