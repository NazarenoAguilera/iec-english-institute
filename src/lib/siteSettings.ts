import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { CONTACT_FIELDS, EMPTY_CONTACT, type ContactInfo } from "@/lib/contact";

/**
 * Datos de contacto cargados por la administración. Si la base no responde
 * devuelve vacío: el pie de página no debe romper páginas públicas.
 */
export const getContactInfo = cache(async (): Promise<ContactInfo> => {
  try {
    const rows = await prisma.siteSetting.findMany({
      where: { key: { in: CONTACT_FIELDS.map((field) => field.key) } },
    });
    const info = { ...EMPTY_CONTACT };
    for (const field of CONTACT_FIELDS) {
      info[field.name] = rows.find((row) => row.key === field.key)?.value ?? "";
    }
    return info;
  } catch (err) {
    console.error("[getContactInfo]", err);
    return { ...EMPTY_CONTACT };
  }
});
