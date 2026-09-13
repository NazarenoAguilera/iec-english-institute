import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { CreateClassForm } from "@/components/CreateClassForm";
import { BulkCreateClassesForm } from "@/components/BulkCreateClassesForm";
import { ClassRow } from "@/components/ClassRow";
import { ProgressBar } from "@/components/ProgressBar";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string }>;
}): Promise<Metadata> {
  const { courseId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { title: true } });
  return { title: course ? `${course.title} · IEC English Institute` : "Curso no encontrado" };
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ levelId: string; courseId: string }>;
}) {
  const { levelId, courseId } = await params;
  const session = await auth();
  const currentUserId = session?.user?.id ?? "";

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      level: true,
      classes: {
        orderBy: { orderIndex: "asc" },
        include: {
          completions: { where: { userId: currentUserId }, select: { id: true } },
        },
      },
    },
  });

  if (!course || course.levelId !== levelId) notFound();

  const isTeacher = session?.user.role === "TEACHER";
  const isStudent = session?.user.role === "STUDENT";
  const completedCount = course.classes.filter((c) => c.completions.length > 0).length;

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href={`/lobby/${levelId}`} className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver a {course.level.name}
        </Link>
        <h1 className="mb-2 mt-2 text-2xl font-semibold text-slate-900">{course.title}</h1>

        {isStudent && course.classes.length > 0 && (
          <div className="mb-6 max-w-sm">
            <ProgressBar completed={completedCount} total={course.classes.length} />
          </div>
        )}
        {!isStudent && <div className="mb-4" />}

        <div className="flex flex-col gap-3">
          {course.classes.map((cls, i) => (
            <ClassRow
              key={cls.id}
              levelId={levelId}
              courseId={courseId}
              index={i}
              isTeacher={isTeacher}
              isCompleted={cls.completions.length > 0}
              cls={{ id: cls.id, title: cls.title, description: cls.description }}
            />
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
            <BulkCreateClassesForm levelId={levelId} courseId={courseId} />
          </div>
        )}
      </main>
    </div>
  );
}
