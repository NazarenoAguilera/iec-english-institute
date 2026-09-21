"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { toActionError } from "@/lib/actionError";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const RESET_REQUEST_COOLDOWN_MS = 5 * 60 * 1000;

const emailSchema = z.string().trim().email("Email invalido");
const passwordSchema = z.string().min(8, "La contraseña debe tener al menos 8 caracteres");

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function currentOrigin() {
  const h = await headers();
  const host = h.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export type PasswordResetResult = { success: true } | { success: false; error: string };

export async function requestPasswordReset(email: string): Promise<PasswordResetResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const user = await prisma.user.findUnique({ where: { email: parsed.data } });

    // Always report success so this can't be used to enumerate registered emails.
    if (!user || !user.passwordHash) {
      return { success: true };
    }

    const lastToken = await prisma.passwordResetToken.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    // Silently no-op within the cooldown so a script can't spam this account's
    // inbox or burn through the daily email quota.
    if (lastToken && Date.now() - lastToken.createdAt.getTime() < RESET_REQUEST_COOLDOWN_MS) {
      return { success: true };
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt },
      }),
    ]);

    const origin = await currentOrigin();
    const resetUrl = `${origin}/reset-password?token=${token}`;
    await sendPasswordResetEmail(user.email, resetUrl);
  } catch (err) {
    throw toActionError(err, "requestPasswordReset");
  }

  return { success: true };
}

export async function resetPassword(token: string, password: string): Promise<PasswordResetResult> {
  if (!token) {
    return { success: false, error: "El link de recuperacion no es valido" };
  }

  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedPassword.success) {
    return { success: false, error: parsedPassword.error.issues[0].message };
  }

  const tokenHash = hashToken(token);

  try {
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      return { success: false, error: "El link de recuperacion es invalido o vencio" };
    }

    const passwordHash = await bcrypt.hash(parsedPassword.data, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      }),
      prisma.passwordResetToken.deleteMany({ where: { userId: resetToken.userId } }),
    ]);
  } catch (err) {
    throw toActionError(err, "resetPassword");
  }

  return { success: true };
}
