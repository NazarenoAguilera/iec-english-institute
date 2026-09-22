"use server";

import { revalidatePath } from "next/cache";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin } from "@/lib/authz";
import { MATRICULA_PREFIX, generateMatriculaCode } from "@/lib/matriculaCode";

const PATH = "/lobby/administracion/matriculas";

type MatriculaRole = typeof Role.TEACHER | typeof Role.ADMIN;

export async function createMatricula(role: MatriculaRole = Role.TEACHER): Promise<string> {
  await requireAdmin();
  if (role !== Role.TEACHER && role !== Role.ADMIN) {
    throw new Error("Tipo de matricula invalido");
  }

  const prefix = role === Role.ADMIN ? MATRICULA_PREFIX.ADMIN : MATRICULA_PREFIX.TEACHER;
  let code = generateMatriculaCode(prefix);

  try {
    // Repetir un código al azar es practicamente imposible, pero si pasara se genera otro.
    for (let attempt = 0; ; attempt++) {
      try {
        await prisma.validMatricula.create({ data: { code, role } });
        break;
      } catch (err) {
        const isDuplicateCode =
          err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
        if (isDuplicateCode && attempt < 2) {
          code = generateMatriculaCode(prefix);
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
