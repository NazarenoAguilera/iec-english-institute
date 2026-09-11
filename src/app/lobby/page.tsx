import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { InstituteFooter } from "@/components/InstituteFooter";

const LEVEL_ACCENTS = [
  "from-sky-400 to-sky-600",
  "from-blue-400 to-blue-600",
  "from-cyan-400 to-cyan-600",
  "from-indigo-400 to-indigo-600",
];

export default async function LobbyPage() {
  const levels = await prisma.level.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-10">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Elegi un nivel</h1>
          <p className="mt-1 text-slate-500">
            Segui progresando: entra a un nivel para ver sus cursos y clases.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {levels.map((level, i) => (
            <Link
              key={level.id}
              href={`/lobby/${level.id}`}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`h-2 w-full bg-gradient-to-r ${LEVEL_ACCENTS[i % LEVEL_ACCENTS.length]}`} />
              <div className="p-5">
                <p className="text-lg font-semibold text-slate-900">{level.name}</p>
                <p className="mt-1 text-sm text-slate-400 transition group-hover:text-sky-600">
                  Ver cursos &rarr;
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <InstituteFooter />
    </div>
  );
}
