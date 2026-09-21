"use server";

import { revalidatePath } from "next/cache";
import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin } from "@/lib/authz";
import { todayArgentina } from "@/lib/dates";
import { notifyUsers } from "@/lib/notify";
import { MAX_TEMPLATE_LENGTH, renderTemplate, TEMPLATE_INFO, TEMPLATE_KEYS, type TemplateKey } from "@/lib/notices";

function assertKey(key: string): asserts key is TemplateKey {
  if (!TEMPLATE_KEYS.includes(key as TemplateKey)) throw new Error("Ese aviso no existe");
}

export async function saveTemplate(key: string, body: string) {
  await requireAdmin();
  assertKey(key);

  const text = body.trim();
  if (text.length === 0) throw new Error("El texto del aviso no puede estar vacío");
  if (text.length > MAX_TEMPLATE_LENGTH) throw new Error(`El texto puede tener hasta ${MAX_TEMPLATE_LENGTH} caracteres`);

  try {
    await prisma.messageTemplate.upsert({ where: { key }, update: { body: text }, create: { key, body: text } });
  } catch (err) {
    throw toActionError(err, "saveTemplate");
  }

  revalidatePath("/lobby/administracion/avisos");
}

export async function resetTemplate(key: string) {
  await requireAdmin();
  assertKey(key);

  try {
    await prisma.messageTemplate.deleteMany({ where: { key } });
  } catch (err) {
    throw toActionError(err, "resetTemplate");
  }

  revalidatePath("/lobby/administracion/avisos");
}

/** Le manda el aviso, tal como quedó escrito, solo a la persona que lo pide (para revisarlo sin molestar a los alumnos). */
export async function sendTestNotice(key: string, body: string) {
  const admin = await requireAdmin();
  assertKey(key);

  const type = key === "EXAM_FEE" ? NotificationType.EXAM_FEE_REMINDER : NotificationType.FEE_REMINDER;
  const month = todayArgentina().getUTCMonth();
  await notifyUsers([admin.id], type, `[Prueba] ${renderTemplate(body.trim() || TEMPLATE_INFO[key].defaultBody, month)}`, "/lobby");

  revalidatePath("/lobby", "layout");
}
