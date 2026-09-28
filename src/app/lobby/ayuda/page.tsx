import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isStaff } from "@/lib/permissions";
import { Icon } from "@/components/Icon";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Ayuda · IEC English Institute" };

export default async function HelpPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaff(user)) redirect("/lobby/ayuda/alumnos");

  const guides = [
    {
      href: "/lobby/ayuda/equipo",
      icon: "shield" as const,
      title: "Guía para profesores y administración",
      description:
        "El manual completo: grupos, listas, asistencia, notas, calendario, avisos y administración. Se puede descargar en PDF.",
    },
    {
      href: "/lobby/ayuda/alumnos",
      icon: "user" as const,
      title: "Guía del alumno",
      description: "Lo que ven y hacen los alumnos. Sirve para explicarles cómo usar la plataforma o para ver la plataforma con sus ojos.",
    },
  ];

  return (
    <>
      <PageHeader title="Ayuda" description="Guías paso a paso para usar la plataforma." />
      <div className="grid gap-4 sm:grid-cols-2">
        {guides.map((guide) => (
          <Link key={guide.href} href={guide.href} className="group">
            <Card className="flex h-full items-start gap-4 transition group-hover:-translate-y-0.5 group-hover:shadow-md">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon name={guide.icon} className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">{guide.title}</p>
                <p className="mt-1 text-sm text-slate-500">{guide.description}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
