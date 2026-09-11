import Link from "next/link";
import { auth, signOut } from "@/auth";

export default async function Home() {
  const session = await auth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-sky-50 px-4 text-center">
      <h1 className="text-3xl font-bold text-slate-900">Instituto de Ingles</h1>

      {session?.user ? (
        <div className="flex flex-col items-center gap-3">
          <p className="text-slate-600">
            Hola, <span className="font-medium">{session.user.name}</span> (
            {session.user.role === "TEACHER" ? "profesor" : "alumno"})
          </p>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cerrar sesion
            </button>
          </form>
        </div>
      ) : (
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
      )}
    </main>
  );
}
