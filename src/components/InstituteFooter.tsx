import Link from "next/link";
import { Logo } from "@/components/Logo";

export function InstituteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Logo size={32} />
          <div>
            <p className="font-medium text-slate-700">IEC English Institute</p>
            <p className="text-xs text-slate-400">Plataforma de clases</p>
          </div>
        </div>
        <div>
          <p className="font-medium text-slate-700">Ubicacion</p>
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
            Politica de privacidad
          </Link>
        </div>
      </div>
    </footer>
  );
}
