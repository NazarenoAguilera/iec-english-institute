import Link from "next/link";
import { auth, signOut } from "@/auth";

export async function AppHeader() {
  const session = await auth();

  return (
    <header className="flex items-center justify-between border-b border-sky-100 bg-white px-6 py-4">
      <Link href="/lobby" className="text-lg font-bold text-sky-700">
        Instituto de Ingles
      </Link>
      {session?.user && (
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <span>
            {session.user.name} ({session.user.role === "TEACHER" ? "profesor" : "alumno"})
          </span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cerrar sesion
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
