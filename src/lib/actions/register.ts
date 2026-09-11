"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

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

      await tx.validMatricula.update({
        where: { code: input.matricula },
        data: { usedByUserId: user.id },
      });
    });

    return { success: true };
  }

  await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: Role.STUDENT,
    },
  });

  return { success: true };
}
