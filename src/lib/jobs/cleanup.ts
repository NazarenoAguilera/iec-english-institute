import { prisma } from "@/lib/prisma";

const OLD_NOTIFICATION_DAYS = 180;

/** Borra los avisos vencidos y los muy viejos para que la tabla no crezca sin control. */
export async function cleanUpNotifications(now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - OLD_NOTIFICATION_DAYS * 86_400_000);

  const { count } = await prisma.notification.deleteMany({
    where: { OR: [{ expiresAt: { lt: now } }, { createdAt: { lt: cutoff } }] },
  });
  return count;
}
