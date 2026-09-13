"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";

const baseFields = {
  name: z.string().min(1, "El nombre es obligatorio"),
  email: z.string().email("Email invalido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
};

const studentSchema = z.object({
  ...baseFields,
  role: z.literal("STUDENT"),
});

const teacherSchema = z.object({
  ...baseFields,
  role: z.literal("TEACHER"),
  matricula: z.string().min(1, "Ingresa tu numero de matricula"),
});

export type RegisterResult = { success: true } | { success: false; error: string };

export async function registerUser(formData: FormData): Promise<RegisterResult> {
  if (formData.get("acceptPrivacy") !== "on") {
    return { success: false, error: "Tenes que aceptar la politica de privacidad" };
  }

  const role = formData.get("role");
  const schema = role === "TEACHER" ? teacherSchema : studentSchema;

  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role,
    matricula: formData.get("matricula") ?? undefined,
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existingUser) {
    return { success: false, error: "Ya existe una cuenta con ese email" };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const input = parsed.data;

  if (input.role === "TEACHER") {
    const matricula = await prisma.validMatricula.findUnique({
      where: { code: input.matricula },
    });

    if (!matricula) {
      return { success: false, error: "Numero de matricula no reconocido" };
    }
    if (matricula.usedByUserId) {
      return { success: false, error: "Esa matricula ya fue utilizada para registrar una cuenta" };
    }

    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: input.name,
            email: input.email,
            passwordHash,
            role: Role.TEACHER,
            matriculaUsed: input.matricula,
          },
        });

        // Guards against a race where two signups redeem the same matricula
        // at once: only the update that actually claims it (usedByUserId
        // still null) succeeds, the other rolls back the whole transaction.
        const claimed = await tx.validMatricula.updateMany({
          where: { code: input.matricula, usedByUserId: null },
          data: { usedByUserId: user.id },
        });

        if (claimed.count === 0) {
          throw new Error("MATRICULA_ALREADY_USED");
        }
      });
    } catch (err) {
      if (err instanceof Error && err.message === "MATRICULA_ALREADY_USED") {
        return { success: false, error: "Esa matricula ya fue utilizada para registrar una cuenta" };
      }
      return { success: false, error: toActionError(err, "registerUser:teacher").message };
    }

    return { success: true };
  }

  try {
    await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: Role.STUDENT,
      },
    });
  } catch (err) {
    return { success: false, error: toActionError(err, "registerUser:student").message };
  }

  return { success: true };
}
