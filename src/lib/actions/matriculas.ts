"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";

async function requireTeacher() {
  const session = await auth();
  if (!session?.user || session.user.role !== "TEACHER") {
    throw new Error("Solo un profesor puede realizar esta accion");
  }
  return session.user;
}

async function nextMatriculaCode(): Promise<string> {
  const codes = await prisma.validMatricula.findMany({
    where: { code: { startsWith: "PROF-" } },
    select: { code: true },
  });

  const numbers = codes
    .map((m) => parseInt(m.code.replace("PROF-", ""), 10))
    .filter((n) => !Number.isNaN(n));

  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `PROF-${String(next).padStart(4, "0")}`;
}

export async function createMatricula(): Promise<string> {
  await requireTeacher();

  let code = await nextMatriculaCode();

  try {
    for (let attempt = 0; ; attempt++) {
      try {
        await prisma.validMatricula.create({ data: { code } });
        break;
      } catch (err) {
        const isDuplicateCode =
          err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
        if (isDuplicateCode && attempt < 2) {
          code = await nextMatriculaCode();
          continue;
        }
        throw err;
      }
    }
  } catch (err) {
    throw toActionError(err, "createMatricula");
  }

  revalidatePath("/lobby/matriculas");
  return code;
}

export async function deleteMatricula(id: string) {
  await requireTeacher();

  try {
    const matricula = await prisma.validMatricula.findUnique({ where: { id } });
    if (!matricula) {
      throw new Error("La matricula no existe");
    }
    if (matricula.usedByUserId) {
      throw new Error("No se puede eliminar una matricula ya utilizada");
    }
    await prisma.validMatricula.delete({ where: { id } });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message === "La matricula no existe" ||
        err.message === "No se puede eliminar una matricula ya utilizada")
    ) {
      throw err;
    }
    throw toActionError(err, "deleteMatricula");
  }

  revalidatePath("/lobby/matriculas");
}
