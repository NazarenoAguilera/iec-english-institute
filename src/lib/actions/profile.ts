"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireUser } from "@/lib/authz";
import { fullName } from "@/lib/names";
import { afterFailedAttempt, isLocked } from "@/lib/loginLockout";

const nameSchema = z.object({
  firstName: z.string().trim().min(1, "El nombre es obligatorio").max(100, "El nombre es demasiado largo"),
  lastName: z.string().trim().min(1, "El apellido es obligatorio").max(100, "El apellido es demasiado largo"),
});

const emailSchema = z.string().trim().max(200, "El email es demasiado largo").email("El email no parece válido");

const MIN_PASSWORD_LENGTH = 8;
// bcrypt solo mira los primeros 72 caracteres: más allá no aporta seguridad.
const MAX_PASSWORD_LENGTH = 72;

const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `La contraseña nueva debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`)
  .max(MAX_PASSWORD_LENGTH, `La contraseña nueva puede tener hasta ${MAX_PASSWORD_LENGTH} caracteres`);

async function currentAccount() {
  const session = await requireUser();
  const account = await prisma.user.findUnique({ where: { id: session.id } });
  if (!account) throw new Error("Necesitás iniciar sesión");
  return account;
}

/**
 * Pide la contraseña actual para los cambios delicados. Comparte con el ingreso
 * el límite de intentos fallidos, así no se puede usar esta pantalla para probar
 * contraseñas sin freno.
 */
async function confirmPassword(
  account: { id: string; passwordHash: string | null; failedLoginAttempts: number; lockedUntil: Date | null },
  password: string
) {
  if (!account.passwordHash) {
    throw new Error("Tu cuenta no tiene contraseña. Usá «¿Olvidaste tu contraseña?» en la pantalla de ingreso.");
  }

  const now = new Date();
  if (isLocked(account, now)) {
    throw new Error("Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo.");
  }

  if (!(await bcrypt.compare(password, account.passwordHash))) {
    const { locked, ...state } = afterFailedAttempt(account, now);
    await prisma.user.update({ where: { id: account.id }, data: state });
    throw new Error(
      locked
        ? "Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo."
        : "La contraseña actual no es correcta"
    );
  }

  if (account.failedLoginAttempts > 0 || account.lockedUntil) {
    await prisma.user.update({ where: { id: account.id }, data: { failedLoginAttempts: 0, lockedUntil: null } });
  }
}

/** Cambia el nombre y el apellido con los que se ve la cuenta. No toca las listas del instituto. */
export async function updateProfile(input: { firstName: string; lastName: string }) {
  const account = await currentAccount();

  const parsed = nameSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const { firstName, lastName } = parsed.data;

  try {
    await prisma.user.update({
      where: { id: account.id },
      data: { firstName, lastName, name: fullName(firstName, lastName) },
    });
  } catch (err) {
    throw toActionError(err, "updateProfile");
  }

  revalidatePath("/lobby", "layout");
}

/** Cambia el email de acceso. Pide la contraseña actual. */
export async function changeEmail(input: { email: string; currentPassword: string }) {
  const account = await currentAccount();

  const parsed = emailSchema.safeParse(input.email);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const email = parsed.data;

  if (email.toLowerCase() === account.email.toLowerCase()) {
    throw new Error("Ese ya es tu email actual");
  }

  await confirmPassword(account, input.currentPassword);

  const taken = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, NOT: { id: account.id } },
    select: { id: true },
  });
  if (taken) throw new Error("Ya existe una cuenta con ese email");

  try {
    await prisma.user.update({ where: { id: account.id }, data: { email } });
  } catch (err) {
    throw toActionError(err, "changeEmail");
  }

  revalidatePath("/lobby", "layout");
}

/** Cambia la contraseña y cierra todas las sesiones abiertas. Pide la actual y que la nueva sea distinta. */
export async function changePassword(input: { currentPassword: string; newPassword: string }) {
  const account = await currentAccount();

  const parsed = newPasswordSchema.safeParse(input.newPassword);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const newPassword = parsed.data;

  await confirmPassword(account, input.currentPassword);

  if (newPassword === input.currentPassword) {
    throw new Error("La contraseña nueva tiene que ser distinta de la actual");
  }

  try {
    // También se anulan los enlaces de recuperación que hubieran quedado pendientes.
    await prisma.$transaction([
      prisma.user.update({
        where: { id: account.id },
        data: { passwordHash: await bcrypt.hash(newPassword, 10), sessionVersion: { increment: 1 } },
      }),
      prisma.passwordResetToken.deleteMany({ where: { userId: account.id } }),
    ]);
  } catch (err) {
    throw toActionError(err, "changePassword");
  }

  // Por seguridad se cierran todas las sesiones, también esta: hay que ingresar con la contraseña nueva.
  await signOut({ redirectTo: "/login?reset=1" });
}
