import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canOpenLevel, getAllowedLevelIds } from "@/lib/access";
import { isStaff, isStudent } from "@/lib/permissions";
import { CreateClassForm } from "@/components/CreateClassForm";
import { BulkCreateClassesForm } from "@/components/BulkCreateClassesForm";
import { ClassRow } from "@/components/ClassRow";
import { ProgressBar } from "@/components/ProgressBar";
import { LockedLevel } from "@/components/LockedLevel";
import { Card, EmptyState, PageHeader } from "@/components/ui";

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
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      level: true,
      classes: {
        orderBy: { orderIndex: "asc" },
        include: {
          completions: { where: { userId: user.id }, select: { id: true } },
        },
      },
    },
  });

  if (!course || course.levelId !== levelId) notFound();

  const allowed = await getAllowedLevelIds(user);
  if (!canOpenLevel(allowed, levelId)) return <LockedLevel levelName={course.level.name} />;

  const staff = isStaff(user);
  const student = isStudent(user);
  const completedCount = course.classes.filter((c) => c.completions.length > 0).length;

  return (
    <>
      <PageHeader
        back={{ href: `/lobby/${levelId}`, label: `Volver a ${course.level.name}` }}
        eyebrow={course.level.name}
        title={course.title}
      />

      {student && course.classes.length > 0 && (
        <Card className="mb-6 max-w-md">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Tu progreso</p>
          <ProgressBar completed={completedCount} total={course.classes.length} />
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {course.classes.map((cls, i) => (
          <ClassRow
            key={cls.id}
            levelId={levelId}
            courseId={courseId}
            index={i}
            isTeacher={staff}
            isCompleted={cls.completions.length > 0}
            cls={{ id: cls.id, title: cls.title, description: cls.description }}
          />
        ))}
        {course.classes.length === 0 && (
          <EmptyState icon="book" title="Todavía no hay clases en este curso" />
        )}
      </div>

      {staff && (
        <Card className="mt-8 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-slate-800">Crear clase nueva</h2>
          <CreateClassForm levelId={levelId} courseId={courseId} />
          <BulkCreateClassesForm levelId={levelId} courseId={courseId} />
        </Card>
      )}
    </>
  );
}
