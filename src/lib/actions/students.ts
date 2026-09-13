"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";

async function requireTeacher() {
  const session = await auth();
  if (!session?.user || session.user.role !== Role.TEACHER) {
    throw new Error("Solo un profesor puede realizar esta accion");
  }
  return session.user;
}

export async function deleteStudent(userId: string) {
  await requireTeacher();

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

  revalidatePath("/lobby/progreso");
}
