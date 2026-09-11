import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { CreateCourseForm } from "@/components/CreateCourseForm";
import { deleteCourse } from "@/lib/actions/content";

export default async function LevelPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const { levelId } = await params;
  const [session, level] = await Promise.all([
    auth(),
    prisma.level.findUnique({
      where: { id: levelId },
      include: {
        courses: {
          orderBy: { order: "asc" },
          include: { _count: { select: { classes: true } } },
        },
      },
    }),
  ]);

  if (!level) notFound();

  const isTeacher = session?.user.role === "TEACHER";

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href="/lobby" className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver a niveles
        </Link>
        <h1 className="mb-6 mt-2 text-2xl font-semibold text-slate-900">Nivel {level.name}</h1>

        <div className="flex flex-col gap-3">
          {level.courses.map((course) => (
            <div
              key={course.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <Link
                href={`/lobby/${level.id}/${course.id}`}
                className="flex-1 font-medium text-slate-800 hover:text-sky-700"
              >
                {course.title}{" "}
                <span className="font-normal text-slate-400">
                  ({course._count.classes} clase{course._count.classes === 1 ? "" : "s"})
                </span>
              </Link>
              {isTeacher && (
                <form action={deleteCourse.bind(null, level.id, course.id)}>
                  <button type="submit" className="text-xs font-medium text-red-500 hover:text-red-700 hover:underline">
                    Eliminar
                  </button>
                </form>
              )}
            </div>
          ))}
          {level.courses.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
              Todavia no hay cursos en este nivel.
            </p>
          )}
        </div>

        {isTeacher && (
          <div className="mt-8 rounded-xl border border-sky-100 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-700">Crear curso nuevo</h2>
            <CreateCourseForm levelId={level.id} />
          </div>
        )}
      </main>
    </div>
  );
}
