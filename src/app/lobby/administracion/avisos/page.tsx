import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { MAX_TEMPLATE_LENGTH, TEMPLATE_INFO, TEMPLATE_KEYS } from "@/lib/notices";
import { TemplateEditor } from "@/components/TemplateEditor";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Avisos de pago · IEC English Institute" };

export default async function NoticesPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const saved = await prisma.messageTemplate.findMany();
  const byKey = new Map(saved.map((t) => [t.key, t.body]));

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a administración" }}
        title="Avisos de pago"
        description="Recordatorios automáticos que reciben los alumnos dentro de la plataforma. Son solo avisos: la plataforma no cobra ni registra pagos. Los alumnos que dejaron todos sus cursos no los reciben."
      />

      <div className="flex max-w-3xl flex-col gap-5">
        {TEMPLATE_KEYS.map((key) => (
          <TemplateEditor
            key={key}
            templateKey={key}
            title={TEMPLATE_INFO[key].title}
            schedule={TEMPLATE_INFO[key].schedule}
            initialBody={byKey.get(key) ?? TEMPLATE_INFO[key].defaultBody}
            defaultBody={TEMPLATE_INFO[key].defaultBody}
            customized={byKey.has(key)}
            maxLength={MAX_TEMPLATE_LENGTH}
          />
        ))}
      </div>
    </>
  );
}
