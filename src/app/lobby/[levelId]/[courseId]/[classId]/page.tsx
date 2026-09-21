import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canOpenLevel, getAllowedLevelIds } from "@/lib/access";
import { isStaff, isStudent } from "@/lib/permissions";
import { AddContentBlockForm } from "@/components/AddContentBlockForm";
import { AddAttachmentLinkForm } from "@/components/AddAttachmentLinkForm";
import { AddAttachmentFileForm } from "@/components/AddAttachmentFileForm";
import { AddCommentForm } from "@/components/AddCommentForm";
import { ContentBlockRow } from "@/components/ContentBlockRow";
import { ClassCompletionToggle } from "@/components/ClassCompletionToggle";
import { AttachmentCard } from "@/components/AttachmentCard";
import { CommentRow } from "@/components/CommentRow";
import { LockedLevel } from "@/components/LockedLevel";
import { Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ classId: string }>;
}): Promise<Metadata> {
  const { classId } = await params;
  const cls = await prisma.class.findUnique({ where: { id: classId }, select: { title: true } });
  return { title: cls ? `${cls.title} · IEC English Institute` : "Clase no encontrada" };
}

export default async function ClassPage({
  params,
}: {
  params: Promise<{ levelId: string; courseId: string; classId: string }>;
}) {
  const { levelId, courseId, classId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findUnique({
    where: { id: classId },
    include: {
      course: { include: { level: true } },
      contentBlocks: { orderBy: { order: "asc" } },
      attachments: { orderBy: { createdAt: "asc" } },
      comments: { orderBy: { createdAt: "asc" }, include: { author: true } },
      completions: { where: { userId: user.id }, select: { id: true } },
    },
  });

  if (!cls || cls.courseId !== courseId || cls.course.levelId !== levelId) notFound();

  const allowed = await getAllowedLevelIds(user);
  if (!canOpenLevel(allowed, levelId)) return <LockedLevel levelName={cls.course.level.name} />;

  const staff = isStaff(user);
  const student = isStudent(user);

  return (
    <>
      <PageHeader
        back={{ href: `/lobby/${levelId}/${courseId}`, label: `Volver a ${cls.course.title}` }}
        eyebrow={`${cls.course.level.name} · ${cls.course.title}`}
        title={cls.title}
        description={cls.description}
        actions={
          student && (
            <ClassCompletionToggle
              levelId={levelId}
              courseId={courseId}
              classId={classId}
              initialCompleted={cls.completions.length > 0}
            />
          )
        }
      />

      <div className="max-w-3xl">
        <section className="mb-10">
          <SectionTitle>Contenido</SectionTitle>
          <div className="flex flex-col gap-3">
            {cls.contentBlocks.map((block) => (
              <ContentBlockRow
                key={block.id}
                levelId={levelId}
                courseId={courseId}
                classId={classId}
                isTeacher={staff}
                block={{ id: block.id, body: block.body }}
              />
            ))}
            {cls.contentBlocks.length === 0 && (
              <EmptyState icon="book" title="Esta clase todavía no tiene contenido" />
            )}
          </div>
          {staff && (
            <div className="mt-3">
              <AddContentBlockForm levelId={levelId} courseId={courseId} classId={classId} />
            </div>
          )}
        </section>

        <section className="mb-10">
          <SectionTitle>Material adjunto</SectionTitle>
          <div className="flex flex-col gap-4">
            {cls.attachments.map((attachment) => (
              <AttachmentCard
                key={attachment.id}
                levelId={levelId}
                courseId={courseId}
                classId={classId}
                isTeacher={staff}
                attachment={attachment}
              />
            ))}
            {cls.attachments.length === 0 && (
              <EmptyState icon="download" title="No hay material adjunto todavía" />
            )}
          </div>
          {staff && (
            <Card className="mt-4 flex flex-col gap-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">
                  Subir archivo (PDF, video, audio, imagen — máx. 20 MB)
                </p>
                <AddAttachmentFileForm levelId={levelId} courseId={courseId} classId={classId} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">
                  O agregar un link externo (los links de YouTube o Vimeo se muestran con reproductor)
                </p>
                <AddAttachmentLinkForm levelId={levelId} courseId={courseId} classId={classId} />
              </div>
            </Card>
          )}
        </section>

        <section>
          <SectionTitle>Comentarios</SectionTitle>
          <div className="mb-4 flex flex-col gap-3">
            {cls.comments.map((comment) => (
              <CommentRow
                key={comment.id}
                levelId={levelId}
                courseId={courseId}
                classId={classId}
                isTeacher={staff}
                comment={comment}
              />
            ))}
            {cls.comments.length === 0 && (
              <EmptyState icon="clipboard" title="Todavía no hay comentarios" />
            )}
          </div>
          <AddCommentForm levelId={levelId} courseId={courseId} classId={classId} />
        </section>
      </div>
    </>
  );
}
