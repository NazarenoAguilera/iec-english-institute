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
    <div className="min-h-screen bg-sky-50">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Link href="/lobby" className="text-sm text-sky-600 hover:underline">
          &larr; Volver a niveles
        </Link>
        <h1 className="mb-6 mt-2 text-2xl font-semibold text-slate-900">Nivel {level.name}</h1>

        <div className="flex flex-col gap-3">
          {level.courses.map((course) => (
            <div
              key={course.id}
              className="flex items-center justify-between rounded-lg border border-sky-200 bg-white p-4"
            >
              <Link
                href={`/lobby/${level.id}/${course.id}`}
                className="font-medium text-sky-700 hover:underline"
              >
                {course.title}{" "}
                <span className="font-normal text-slate-400">
                  ({course._count.classes} clase{course._count.classes === 1 ? "" : "s"})
                </span>
              </Link>
              {isTeacher && (
                <form action={deleteCourse.bind(null, level.id, course.id)}>
                  <button type="submit" className="text-xs text-red-600 hover:underline">
                    Eliminar
                  </button>
                </form>
              )}
            </div>
          ))}
          {level.courses.length === 0 && (
            <p className="text-sm text-slate-500">Todavia no hay cursos en este nivel.</p>
          )}
        </div>

        {isTeacher && (
          <div className="mt-8">
            <h2 className="mb-2 text-sm font-semibold text-slate-700">Crear curso nuevo</h2>
            <CreateCourseForm levelId={level.id} />
          </div>
        )}
      </main>
    </div>
  );
}
