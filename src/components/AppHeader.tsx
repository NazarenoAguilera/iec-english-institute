import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Logo } from "@/components/Logo";

export async function AppHeader() {
  const session = await auth();

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/lobby" className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-base font-semibold tracking-tight text-slate-900">
            IEC English Institute
          </span>
        </Link>

        {session?.user && (
          <div className="flex items-center gap-3 text-sm">
            {session.user.role === "TEACHER" && (
              <Link
                href="/lobby/matriculas"
                className="hidden font-medium text-sky-600 hover:underline sm:inline"
              >
                Matriculas
              </Link>
            )}
            <div className="hidden text-right sm:block">
              <p className="font-medium text-slate-800">{session.user.name}</p>
              <p className="text-xs text-slate-500">
                {session.user.role === "TEACHER" ? "Profesor" : "Alumno"}
              </p>
            </div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50">
                Cerrar sesion
              </button>
            </form>
          </div>
        )}
      </div>
    </header>
  );
}
