"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function notifyRole(
  role: Role,
  type: NotificationType,
  message: string,
  link: string
) {
  const users = await prisma.user.findMany({ where: { role }, select: { id: true } });
  if (users.length === 0) return;

  await prisma.notification.createMany({
    data: users.map((u) => ({ userId: u.id, type, message, link })),
  });
}

export async function markAllNotificationsRead() {
  const session = await auth();
  if (!session?.user) return;

  await prisma.notification.updateMany({
    where: { userId: session.user.id, read: false },
    data: { read: true },
  });

  revalidatePath("/lobby");
}
