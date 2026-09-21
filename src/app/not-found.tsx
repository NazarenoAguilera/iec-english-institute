import Link from "next/link";
import { Logo } from "@/components/Logo";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 text-center">
      <Logo size={56} />
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-sky-600">Error 404</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Página no encontrada</h1>
        <p className="mt-2 text-slate-500">El contenido que buscás no existe o fue movido.</p>
      </div>
      <Link href="/lobby" className={buttonClass()}>
        Volver al inicio
      </Link>
    </main>
  );
}
