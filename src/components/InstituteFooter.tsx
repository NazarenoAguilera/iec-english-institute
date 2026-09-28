import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ContactDetails } from "@/components/ContactDetails";
import { hasContact } from "@/lib/contact";
import { getContactInfo } from "@/lib/siteSettings";

export async function InstituteFooter() {
  const contact = await getContactInfo();

  return (
    <footer className="mt-12 border-t border-slate-200 bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-6 px-4 py-8 text-sm text-slate-500 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Logo size={30} />
          <div>
            <p className="font-medium text-slate-700">IEC English Institute</p>
            <p className="text-xs text-slate-400">Plataforma de clases</p>
          </div>
        </div>
        {hasContact(contact) && (
          <div>
            <p className="font-medium text-slate-700">Contacto</p>
            <ContactDetails info={contact} />
          </div>
        )}
        <div>
          <p className="font-medium text-slate-700">Legal</p>
          <Link href="/privacidad" className="hover:underline">
            Política de privacidad
          </Link>
        </div>
      </div>
    </footer>
  );
}
