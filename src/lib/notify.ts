import type { NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type NotifyOptions = { expiresAt?: Date };

/** Modulo interno (no es una server action): solo lo llama codigo del servidor. */
export async function notifyUsers(
  userIds: string[],
  type: NotificationType,
  message: string,
  link: string,
  options: NotifyOptions = {}
) {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return;

  await prisma.notification.createMany({
    data: ids.map((userId) => ({
      userId,
      type,
      message,
      link,
      expiresAt: options.expiresAt ?? null,
    })),
  });
}

export async function notifyRole(
  role: Role,
  type: NotificationType,
  message: string,
  link: string,
  options: NotifyOptions = {}
) {
  const users = await prisma.user.findMany({ where: { role }, select: { id: true } });
  await notifyUsers(
    users.map((u) => u.id),
    type,
    message,
    link,
    options
  );
}

/** Administradores puros y profesores con permisos de administración. */
export async function notifyAdmins(
  type: NotificationType,
  message: string,
  link: string,
  options: NotifyOptions = {}
) {
  const users = await prisma.user.findMany({
    where: { OR: [{ role: "ADMIN" }, { isAdmin: true }] },
    select: { id: true },
  });
  await notifyUsers(
    users.map((u) => u.id),
    type,
    message,
    link,
    options
  );
}
