import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();

  if (session?.user) {
    redirect("/lobby");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-sky-50 px-4 text-center">
      <h1 className="text-3xl font-bold text-slate-900">Instituto de Ingles</h1>
      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
        >
          Iniciar sesion
        </Link>
        <Link
          href="/register"
          className="rounded-md border border-sky-600 px-4 py-2 text-sm font-semibold text-sky-600 hover:bg-sky-100"
        >
          Crear cuenta
        </Link>
      </div>
    </main>
  );
}
