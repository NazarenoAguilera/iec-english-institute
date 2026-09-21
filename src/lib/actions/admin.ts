"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin } from "@/lib/authz";

/** Da o quita el permiso de administracion a una cuenta de profesor. */
export async function setUserAdmin(userId: string, makeAdmin: boolean) {
  await requireAdmin();

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isAdmin: true },
  });
  if (!target || target.role !== Role.TEACHER) {
    throw new Error("Solo se puede cambiar el permiso de cuentas de profesor");
  }

  if (!makeAdmin) {
    const otherAdmins = await prisma.user.count({
      where: { id: { not: userId }, OR: [{ role: Role.ADMIN }, { isAdmin: true }] },
    });
    if (otherAdmins === 0) {
      throw new Error("Tiene que quedar al menos un administrador");
    }
  }

  try {
    await prisma.user.update({ where: { id: userId }, data: { isAdmin: makeAdmin } });
  } catch (err) {
    throw toActionError(err, "setUserAdmin");
  }

  revalidatePath("/lobby", "layout");
}
