import Link from "next/link";
import { Logo } from "@/components/Logo";

export function InstituteFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-slate-500 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="flex items-center gap-3">
          <Logo size={30} />
          <div>
            <p className="font-medium text-slate-700">IEC English Institute</p>
            <p className="text-xs text-slate-400">Plataforma de clases</p>
          </div>
        </div>
        <div>
          <p className="font-medium text-slate-700">Ubicación</p>
          <p>Av. Siempre Viva 123, Buenos Aires</p>
        </div>
        <div>
          <p className="font-medium text-slate-700">Contacto</p>
          <p>contacto@iecenglishinstitute.edu.ar</p>
          <p>+54 11 0000-0000</p>
        </div>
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
