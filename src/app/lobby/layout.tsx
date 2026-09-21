import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { buildNav } from "@/lib/nav";
import { roleLabel } from "@/lib/permissions";
import { AppShell } from "@/components/AppShell";
import { InstituteFooter } from "@/components/InstituteFooter";

export default async function LobbyLayout({ children }: LayoutProps<"/lobby">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = new Date();
  const visible = { userId: user.id, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: visible,
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, message: true, link: true, read: true },
    }),
    prisma.notification.count({ where: { ...visible, read: false } }),
  ]);

  return (
    <AppShell
      user={{ name: user.name, roleLabel: roleLabel(user) }}
      sections={buildNav(user)}
      notifications={notifications}
      unreadCount={unreadCount}
      footer={<InstituteFooter />}
    >
      {children}
    </AppShell>
  );
}
