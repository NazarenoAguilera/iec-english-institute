import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getAllowedLevelIds } from "@/lib/access";
import { Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Buscar · IEC English Institute" };

function excerpt(text: string, query: string, radius = 70) {
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return text.slice(0, radius * 2);
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + query.length + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

function ResultLink({
  href,
  title,
  meta,
  children,
}: {
  href: string;
  title: string;
  meta: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={href} className="group block">
      <Card className="!p-4 transition group-hover:shadow-md">
        <p className="font-medium text-slate-800 group-hover:text-accent-strong">{title}</p>
        <p className="text-xs text-slate-400">{meta}</p>
        {children}
      </Card>
    </Link>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const canSearch = query.length >= 2;

  // Los alumnos inscriptos solo buscan dentro del contenido de sus niveles.
  const allowed = await getAllowedLevelIds(user);
  const levelFilter = allowed ? { in: [...allowed] } : undefined;

  const [courses, classes, contentBlocks] = canSearch
    ? await Promise.all([
        prisma.course.findMany({
          where: { title: { contains: query, mode: "insensitive" }, ...(levelFilter && { levelId: levelFilter }) },
          include: { level: true },
          take: 20,
        }),
        prisma.class.findMany({
          where: {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
            ...(levelFilter && { course: { levelId: levelFilter } }),
          },
          include: { course: { include: { level: true } } },
          take: 20,
        }),
        prisma.contentBlock.findMany({
          where: {
            body: { contains: query, mode: "insensitive" },
            ...(levelFilter && { class: { course: { levelId: levelFilter } } }),
          },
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
    <>
      <PageHeader title={query ? `Resultados para “${query}”` : "Buscar"} />

      {!canSearch && (
        <EmptyState
          icon="search"
          title="Escribí al menos 2 caracteres"
          description="Usá el buscador de arriba para encontrar cursos, clases o contenido."
        />
      )}

      {canSearch && totalResults === 0 && (
        <EmptyState icon="search" title={`No encontramos nada que coincida con “${query}”`} />
      )}

      {courses.length > 0 && (
        <section className="mb-8">
          <SectionTitle>Cursos</SectionTitle>
          <div className="flex flex-col gap-2">
            {courses.map((course) => (
              <ResultLink
                key={course.id}
                href={`/lobby/${course.levelId}/${course.id}`}
                title={course.title}
                meta={course.level.name}
              />
            ))}
          </div>
        </section>
      )}

      {classes.length > 0 && (
        <section className="mb-8">
          <SectionTitle>Clases</SectionTitle>
          <div className="flex flex-col gap-2">
            {classes.map((cls) => (
              <ResultLink
                key={cls.id}
                href={`/lobby/${cls.course.levelId}/${cls.courseId}/${cls.id}`}
                title={cls.title}
                meta={`${cls.course.level.name} · ${cls.course.title}`}
              >
                {cls.description && <p className="mt-1 text-sm text-slate-500">{cls.description}</p>}
              </ResultLink>
            ))}
          </div>
        </section>
      )}

      {contentResults.length > 0 && (
        <section>
          <SectionTitle>Contenido dentro de clases</SectionTitle>
          <div className="flex flex-col gap-2">
            {contentResults.map((block) => (
              <ResultLink
                key={block.id}
                href={`/lobby/${block.class.course.levelId}/${block.class.courseId}/${block.classId}`}
                title={block.class.title}
                meta={`${block.class.course.level.name} · ${block.class.course.title}`}
              >
                <p className="mt-1 text-sm text-slate-500">{excerpt(block.body, query)}</p>
              </ResultLink>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
