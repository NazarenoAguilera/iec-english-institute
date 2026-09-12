import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Logo } from "@/components/Logo";

export default async function Home() {
  const session = await auth();

  if (session?.user) {
    redirect("/lobby");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 text-center">
      <Logo size={64} />
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">IEC English Institute</h1>
        <p className="mt-2 text-slate-500">Plataforma de clases para profesores y alumnos</p>
      </div>
      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
        >
          Iniciar sesion
        </Link>
        <Link
          href="/register"
          className="rounded-lg border border-sky-200 bg-white px-5 py-2.5 text-sm font-semibold text-sky-700 shadow-sm transition hover:bg-sky-50"
        >
          Crear cuenta
        </Link>
      </div>
    </main>
  );
}
