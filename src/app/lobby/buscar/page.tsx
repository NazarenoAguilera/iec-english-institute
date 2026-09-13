import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = { title: "Buscar · IEC English Institute" };

function excerpt(text: string, query: string, radius = 70) {
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return text.slice(0, radius * 2);
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + query.length + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const canSearch = query.length >= 2;

  const [courses, classes, contentBlocks] = canSearch
    ? await Promise.all([
        prisma.course.findMany({
          where: { title: { contains: query, mode: "insensitive" } },
          include: { level: true },
          take: 20,
        }),
        prisma.class.findMany({
          where: {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          },
          include: { course: { include: { level: true } } },
          take: 20,
        }),
        prisma.contentBlock.findMany({
          where: { body: { contains: query, mode: "insensitive" } },
          include: { class: { include: { course: { include: { level: true } } } } },
          take: 30,
        }),
      ])
    : [[], [], []];

  const matchedClassIds = new Set(classes.map((c) => c.id));
  const contentByClass = new Map<string, (typeof contentBlocks)[number]>();
  for (const block of contentBlocks) {
    if (matchedClassIds.has(block.classId)) continue;
    if (!contentByClass.has(block.classId)) {
      contentByClass.set(block.classId, block);
    }
  }
  const contentResults = [...contentByClass.values()];

  const totalResults = courses.length + classes.length + contentResults.length;

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href="/lobby" className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver al lobby
        </Link>

        <h1 className="mb-6 mt-2 text-2xl font-semibold text-slate-900">
          {query ? `Resultados para "${query}"` : "Buscar"}
        </h1>

        {!canSearch && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
            Escribi al menos 2 caracteres en el buscador de arriba para encontrar cursos,
            clases o contenido.
          </p>
        )}

        {canSearch && totalResults === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
            No encontramos nada que coincida con &quot;{query}&quot;.
          </p>
        )}

        {courses.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Cursos
            </h2>
            <div className="flex flex-col gap-2">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/lobby/${course.levelId}/${course.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <p className="font-medium text-slate-800 hover:text-sky-700">{course.title}</p>
                  <p className="text-xs text-slate-400">Nivel {course.level.name}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {classes.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Clases
            </h2>
            <div className="flex flex-col gap-2">
              {classes.map((cls) => (
                <Link
                  key={cls.id}
                  href={`/lobby/${cls.course.levelId}/${cls.courseId}/${cls.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <p className="font-medium text-slate-800 hover:text-sky-700">{cls.title}</p>
                  <p className="text-xs text-slate-400">
                    Nivel {cls.course.level.name} &middot; {cls.course.title}
                  </p>
                  {cls.description && (
                    <p className="mt-1 text-sm text-slate-500">{cls.description}</p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {contentResults.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Contenido dentro de clases
            </h2>
            <div className="flex flex-col gap-2">
              {contentResults.map((block) => (
                <Link
                  key={block.id}
                  href={`/lobby/${block.class.course.levelId}/${block.class.courseId}/${block.classId}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <p className="font-medium text-slate-800 hover:text-sky-700">
                    {block.class.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    Nivel {block.class.course.level.name} &middot; {block.class.course.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{excerpt(block.body, query)}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
