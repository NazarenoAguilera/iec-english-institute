import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canOpenLevel, getAllowedLevelIds } from "@/lib/access";
import { isStaff, isStudent } from "@/lib/permissions";
import { CreateCourseForm } from "@/components/CreateCourseForm";
import { CourseRow } from "@/components/CourseRow";
import { LockedLevel } from "@/components/LockedLevel";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ levelId: string }>;
}): Promise<Metadata> {
  const { levelId } = await params;
  const level = await prisma.level.findUnique({ where: { id: levelId }, select: { name: true } });
  return { title: level ? `${level.name} · IEC English Institute` : "Nivel no encontrado" };
}

export default async function LevelPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const { levelId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const level = await prisma.level.findUnique({
    where: { id: levelId },
    include: {
      courses: {
        orderBy: { order: "asc" },
        include: {
          _count: { select: { classes: true } },
          classes: {
            select: {
              completions: { where: { userId: user.id }, select: { id: true } },
            },
          },
        },
      },
    },
  });

  if (!level) notFound();

  const allowed = await getAllowedLevelIds(user);
  if (!canOpenLevel(allowed, levelId)) return <LockedLevel levelName={level.name} />;

  const staff = isStaff(user);
  const student = isStudent(user);

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/contenido", label: "Volver a contenido" }}
        eyebrow="Nivel"
        title={level.name}
        description={level.description}
      />

      <div className="flex flex-col gap-3">
        {level.courses.map((course) => (
          <CourseRow
            key={course.id}
            levelId={level.id}
            isTeacher={staff}
            course={{ id: course.id, title: course.title, classCount: course._count.classes }}
            progress={
              student
                ? {
                    completed: course.classes.filter((c) => c.completions.length > 0).length,
                    total: course.classes.length,
                  }
                : undefined
            }
          />
        ))}
        {level.courses.length === 0 && (
          <EmptyState icon="book" title="Todavía no hay cursos en este nivel" />
        )}
      </div>

      {staff && (
        <Card className="mt-8">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Crear curso nuevo</h2>
          <CreateCourseForm levelId={level.id} />
        </Card>
      )}
    </>
  );
}
