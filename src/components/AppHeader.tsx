import Link from "next/link";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/NotificationBell";

export async function AppHeader() {
  const session = await auth();

  const [notifications, unreadCount] = session?.user
    ? await Promise.all([
        prisma.notification.findMany({
          where: { userId: session.user.id },
          orderBy: { createdAt: "desc" },
          take: 15,
          select: { id: true, message: true, link: true, read: true },
        }),
        prisma.notification.count({ where: { userId: session.user.id, read: false } }),
      ])
    : [[], 0];

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/lobby" className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-base font-semibold tracking-tight text-slate-900">
            IEC English Institute
          </span>
        </Link>

        {session?.user && (
          <form action="/lobby/buscar" className="order-3 w-full sm:order-none sm:w-auto sm:max-w-xs sm:flex-1">
            <input
              name="q"
              type="search"
              placeholder="Buscar clases o contenido..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-sm text-slate-700 outline-none focus:border-sky-400 focus:bg-white focus:ring-1 focus:ring-sky-400"
            />
          </form>
        )}

        {session?.user && (
          <div className="flex items-center gap-3 text-sm">
            {session.user.role === "TEACHER" && (
              <>
                <Link
                  href="/lobby/progreso"
                  className="hidden font-medium text-sky-600 hover:underline sm:inline"
                >
                  Progreso
                </Link>
                <Link
                  href="/lobby/matriculas"
                  className="hidden font-medium text-sky-600 hover:underline sm:inline"
                >
                  Matriculas
                </Link>
              </>
            )}
            <div className="hidden text-right sm:block">
              <p className="font-medium text-slate-800">{session.user.name}</p>
              <p className="text-xs text-slate-500">
                {session.user.role === "TEACHER" ? "Profesor" : "Alumno"}
              </p>
            </div>
            <NotificationBell notifications={notifications} unreadCount={unreadCount} />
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
