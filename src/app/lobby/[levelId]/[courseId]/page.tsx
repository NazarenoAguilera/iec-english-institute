import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { CreateClassForm } from "@/components/CreateClassForm";
import { deleteClass } from "@/lib/actions/content";

export default async function CoursePage({
  params,
}: {
  params: Promise<{ levelId: string; courseId: string }>;
}) {
  const { levelId, courseId } = await params;
  const [session, course] = await Promise.all([
    auth(),
    prisma.course.findUnique({
      where: { id: courseId },
      include: {
        level: true,
        classes: { orderBy: { orderIndex: "asc" } },
      },
    }),
  ]);

  if (!course || course.levelId !== levelId) notFound();

  const isTeacher = session?.user.role === "TEACHER";

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href={`/lobby/${levelId}`} className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver a {course.level.name}
        </Link>
        <h1 className="mb-6 mt-2 text-2xl font-semibold text-slate-900">{course.title}</h1>

        <div className="flex flex-col gap-3">
          {course.classes.map((cls, i) => (
            <div
              key={cls.id}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-700">
                {i + 1}
              </span>
              <Link
                href={`/lobby/${levelId}/${courseId}/${cls.id}`}
                className="flex-1 font-medium text-slate-800 hover:text-sky-700"
              >
                {cls.title}
              </Link>
              {isTeacher && (
                <form action={deleteClass.bind(null, levelId, courseId, cls.id)}>
                  <button type="submit" className="text-xs font-medium text-red-500 hover:text-red-700 hover:underline">
                    Eliminar
                  </button>
                </form>
              )}
            </div>
          ))}
          {course.classes.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
              Todavia no hay clases en este curso.
            </p>
          )}
        </div>

        {isTeacher && (
          <div className="mt-8">
            <h2 className="mb-2 text-sm font-semibold text-slate-700">Crear clase nueva</h2>
            <CreateClassForm levelId={levelId} courseId={courseId} />
          </div>
        )}
      </main>
    </div>
  );
}
