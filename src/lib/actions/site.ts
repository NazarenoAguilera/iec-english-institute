"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin } from "@/lib/authz";
import { CONTACT_FIELDS, parseContact, type ContactField } from "@/lib/contact";

/** Guarda los datos de contacto del pie de página. Un campo vacío se borra. */
export async function saveContactInfo(input: Partial<Record<ContactField, string>>) {
  await requireAdmin();

  const parsed = parseContact(input);
  if (!parsed.ok) throw new Error(parsed.error);

  try {
    await prisma.$transaction(
      CONTACT_FIELDS.map((field) => {
        const value = parsed.values[field.name];
        return value
          ? prisma.siteSetting.upsert({
              where: { key: field.key },
              update: { value },
              create: { key: field.key, value },
            })
          : prisma.siteSetting.deleteMany({ where: { key: field.key } });
      }),
    );
  } catch (err) {
    throw toActionError(err, "saveContactInfo");
  }

  revalidatePath("/", "layout");
}
