import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 text-center">
      <Logo size={56} />
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Pagina no encontrada</h1>
        <p className="mt-2 text-slate-500">
          El contenido que buscas no existe o fue movido.
        </p>
      </div>
      <Link
        href="/lobby"
        className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
      >
        Volver al lobby
      </Link>
    </main>
  );
}
