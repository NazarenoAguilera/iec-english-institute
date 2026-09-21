import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { getContactInfo } from "@/lib/siteSettings";
import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Datos de contacto · IEC English Institute" };

export default async function ContactPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const contact = await getContactInfo();

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a Administración" }}
        title="Datos de contacto"
        description="Es lo que ven los alumnos y sus familias en el pie de página y en la política de privacidad. Los campos que dejes vacíos no se muestran."
      />
      <div className="max-w-3xl">
        <ContactForm initial={contact} />
      </div>
    </>
  );
}
