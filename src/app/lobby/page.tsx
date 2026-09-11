import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";

export default async function LobbyPage() {
  const levels = await prisma.level.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="min-h-screen bg-sky-50">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-semibold text-slate-900">Elegi un nivel</h1>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {levels.map((level) => (
            <Link
              key={level.id}
              href={`/lobby/${level.id}`}
              className="rounded-lg border border-sky-200 bg-white p-6 text-center font-medium text-sky-700 shadow-sm transition hover:border-sky-400 hover:shadow"
            >
              {level.name}
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
