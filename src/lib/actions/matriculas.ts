"use server";

import { revalidatePath } from "next/cache";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin } from "@/lib/authz";

const PATH = "/lobby/administracion/matriculas";

type MatriculaRole = typeof Role.TEACHER | typeof Role.ADMIN;

const PREFIX: Record<MatriculaRole, string> = {
  TEACHER: "PROF-",
  ADMIN: "ADM-",
};

async function nextMatriculaCode(role: MatriculaRole): Promise<string> {
  const prefix = PREFIX[role];
  const codes = await prisma.validMatricula.findMany({
    where: { code: { startsWith: prefix } },
    select: { code: true },
  });

  const numbers = codes
    .map((m) => parseInt(m.code.replace(prefix, ""), 10))
    .filter((n) => !Number.isNaN(n));

  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}${String(next).padStart(4, "0")}`;
}

export async function createMatricula(role: MatriculaRole = Role.TEACHER): Promise<string> {
  await requireAdmin();
  if (role !== Role.TEACHER && role !== Role.ADMIN) {
    throw new Error("Tipo de matricula invalido");
  }

  let code = await nextMatriculaCode(role);

  try {
    for (let attempt = 0; ; attempt++) {
      try {
        await prisma.validMatricula.create({ data: { code, role } });
        break;
      } catch (err) {
        const isDuplicateCode =
          err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
        if (isDuplicateCode && attempt < 2) {
          code = await nextMatriculaCode(role);
          continue;
        }
        throw err;
      }
    }
  } catch (err) {
    throw toActionError(err, "createMatricula");
  }

  revalidatePath(PATH);
  return code;
}

export async function deleteMatricula(id: string) {
  await requireAdmin();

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

  revalidatePath(PATH);
}
