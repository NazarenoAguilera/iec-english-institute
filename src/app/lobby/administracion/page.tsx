import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { Icon, type IconName } from "@/components/Icon";
import { Card, PageHeader, StatCard } from "@/components/ui";

export const metadata: Metadata = { title: "Administración · IEC English Institute" };

const SECTIONS: { href: string; title: string; description: string; icon: IconName }[] = [
  {
    href: "/lobby/administracion/calendario",
    title: "Calendario lectivo",
    description: "Inicio y fin de clases, feriados y receso invernal.",
    icon: "clock",
  },
  {
    href: "/lobby/administracion/avisos",
    title: "Avisos de pago",
    description: "Editá los recordatorios de cuota y de derecho de examen que reciben los alumnos.",
    icon: "card",
  },
  {
    href: "/lobby/administracion/historial",
    title: "Historial de cambios",
    description: "Quién cargó o modificó notas y asistencia, y cuándo.",
    icon: "clipboard",
  },
  {
    href: "/lobby/administracion/tareas",
    title: "Tareas automáticas",
    description: "Si los avisos diarios (fechas, cuota, asistencia) se están enviando bien.",
    icon: "clock",
  },
  {
    href: "/lobby/administracion/contacto",
    title: "Datos de contacto",
    description: "Dirección, teléfono y email que se muestran en el pie de página.",
    icon: "mapPin",
  },
  {
    href: "/lobby/administracion/exportar",
    title: "Exportar datos",
    description: "Descargá en Excel la asistencia y las notas de todos los grupos, como copia de respaldo.",
    icon: "download",
  },
  {
    href: "/lobby/administracion/matriculas",
    title: "Matrículas del equipo",
    description: "Generá los códigos con los que se registran nuevos profesores y administradores.",
    icon: "key",
  },
  {
    href: "/lobby/administracion/cuentas",
    title: "Cuentas",
    description: "Permisos de administración, y eliminación de cuentas de alumnos.",
    icon: "users",
  },
];

export default async function AdministrationPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const [teachers, admins, students] = await Promise.all([
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.user.count({ where: { OR: [{ role: "ADMIN" }, { isAdmin: true }] } }),
    prisma.user.count({ where: { role: "STUDENT" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Administración"
        description="Todo lo que gestiona el instituto: accesos, permisos y configuración de la plataforma."
      />

      <div className="mb-10 grid gap-4 sm:grid-cols-3">
        <StatCard icon="user" label="Profesores" value={teachers} tone="sky" />
        <StatCard icon="shield" label="Administradores" value={admins} tone="indigo" />
        <StatCard icon="users" label="Cuentas de alumnos" value={students} tone="emerald" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((section) => (
          <Link key={section.href} href={section.href} className="group">
            <Card className="flex h-full items-start gap-4 transition group-hover:-translate-y-0.5 group-hover:shadow-md">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon name={section.icon} className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">{section.title}</p>
                <p className="mt-1 text-sm text-slate-500">{section.description}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
