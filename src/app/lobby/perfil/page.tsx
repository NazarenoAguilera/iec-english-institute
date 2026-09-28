import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { roleLabel } from "@/lib/permissions";
import { formatMonthEs } from "@/lib/dates";
import { listName } from "@/lib/names";
import { EmailForm, PasswordForm, PersonalDataForm } from "@/components/ProfileForms";
import { Avatar, Badge, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Mi perfil · IEC English Institute" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      createdAt: true,
      student: { select: { firstName: true, lastName: true } },
    },
  });

  const [fallbackFirst, ...fallbackRest] = user.name.split(" ");
  const firstName = user.firstName ?? fallbackFirst;
  const lastName = user.lastName ?? fallbackRest.join(" ");
  const memberSince = account ? formatMonthEs(account.createdAt.getUTCFullYear(), account.createdAt.getUTCMonth()) : null;
  const isStudent = user.role === "STUDENT";

  return (
    <>
      <PageHeader title="Mi perfil" description="Tus datos de acceso y tu contraseña." />

      <div className="flex max-w-3xl flex-col gap-6">
        <Card className="flex flex-wrap items-center gap-4">
          <Avatar name={user.name} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone="sky">{roleLabel(user)}</Badge>
              {memberSince && <span className="text-xs text-slate-400">En la plataforma desde {memberSince}</span>}
            </div>
          </div>
        </Card>

        {isStudent && (
          <Card className="border-brand-100 bg-brand-50/60">
            {account?.student ? (
              <p className="text-sm text-slate-700">
                En las listas del instituto figurás como{" "}
                <span className="font-semibold text-slate-900">{listName(account.student.firstName, account.student.lastName)}</span>.
                Ese dato lo maneja el instituto: si tiene algún error, avisale a tu profesor/a o a la administración.
              </p>
            ) : (
              <p className="text-sm text-slate-700">
                Tu cuenta todavía no está asociada a un lugar en las listas del instituto, por eso no ves tus cursos, asistencia ni notas.
                Avisale a tu profesor/a o a la administración.
              </p>
            )}
          </Card>
        )}

        <PersonalDataForm firstName={firstName} lastName={lastName} />
        <EmailForm email={user.email} />
        <PasswordForm />
      </div>
    </>
  );
}
