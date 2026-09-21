import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin, isStaff } from "@/lib/permissions";
import { GroupForm } from "@/components/GroupForm";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Crear grupo · IEC English Institute" };

export default async function NewGroupPage() {
  const user = await getCurrentUser();
  if (!user || !isStaff(user)) redirect("/lobby");

  const [levels, teachers] = await Promise.all([
    prisma.level.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    isAdmin(user)
      ? prisma.user.findMany({
          where: { role: "TEACHER" },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : Promise.resolve(null),
  ]);

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/grupos", label: "Volver a grupos" }}
        title="Crear grupo"
        description="Definí el nivel, los días y el horario. Después vas a poder cargar la lista de alumnos."
      />
      <Card className="max-w-2xl">
        <GroupForm levels={levels} teachers={teachers} />
      </Card>
    </>
  );
}
