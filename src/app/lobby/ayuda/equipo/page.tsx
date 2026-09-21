import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isStaff } from "@/lib/permissions";
import { staffGuide } from "@/content/guides/staff";
import { GuideView } from "@/components/guide/GuideView";
import { Icon } from "@/components/Icon";
import { PageHeader, buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Guía para profesores y administración · IEC English Institute" };

const PDF_URL = "/guias/guia-equipo-iec.pdf";

export default async function StaffGuidePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaff(user)) redirect("/lobby/ayuda/alumnos");

  const download = (
    <a href={PDF_URL} download className={`${buttonClass()} w-full`}>
      <Icon name="download" className="h-4 w-4" />
      Descargar en PDF
    </a>
  );

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/ayuda", label: "Volver a Ayuda" }}
        eyebrow={`Versión ${staffGuide.version}`}
        title={staffGuide.title}
        description={staffGuide.subtitle}
        actions={<div className="lg:hidden">{download}</div>}
      />
      <GuideView guide={staffGuide} variant="pro" actions={download} />
    </>
  );
}
