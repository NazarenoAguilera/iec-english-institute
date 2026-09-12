import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AddContentBlockForm } from "@/components/AddContentBlockForm";
import { AddAttachmentLinkForm } from "@/components/AddAttachmentLinkForm";
import { AddAttachmentFileForm } from "@/components/AddAttachmentFileForm";
import { AddCommentForm } from "@/components/AddCommentForm";
import { ContentBlockRow } from "@/components/ContentBlockRow";
import { ClassCompletionToggle } from "@/components/ClassCompletionToggle";
import { deleteAttachment } from "@/lib/actions/content";

const ATTACHMENT_TYPE_STYLES: Record<string, { label: string; className: string }> = {
  PDF: { label: "PDF", className: "bg-blue-100 text-blue-700" },
  VIDEO: { label: "Video", className: "bg-indigo-100 text-indigo-700" },
  AUDIO: { label: "Audio", className: "bg-cyan-100 text-cyan-700" },
  IMAGE: { label: "Imagen", className: "bg-sky-100 text-sky-700" },
  LINK: { label: "Link", className: "bg-slate-100 text-slate-600" },
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function ClassPage({
  params,
}: {
  params: Promise<{ levelId: string; courseId: string; classId: string }>;
}) {
  const { levelId, courseId, classId } = await params;
  const session = await auth();
  const currentUserId = session?.user?.id ?? "";

  const cls = await prisma.class.findUnique({
    where: { id: classId },
    include: {
      course: true,
      contentBlocks: { orderBy: { order: "asc" } },
      attachments: { orderBy: { createdAt: "asc" } },
      comments: { orderBy: { createdAt: "asc" }, include: { author: true } },
      completions: { where: { userId: currentUserId }, select: { id: true } },
    },
  });

  if (!cls || cls.courseId !== courseId || cls.course.levelId !== levelId) notFound();

  const isTeacher = session?.user.role === "TEACHER";
  const isStudent = session?.user.role === "STUDENT";

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href={`/lobby/${levelId}/${courseId}`} className="text-sm font-medium text-sky-600 hover:underline">
          &larr; Volver a {cls.course.title}
        </Link>
        <div className="mb-8 mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="mb-1 text-2xl font-semibold text-slate-900">{cls.title}</h1>
            {cls.description && <p className="text-slate-500">{cls.description}</p>}
          </div>
          {isStudent && (
            <ClassCompletionToggle
              levelId={levelId}
              courseId={courseId}
              classId={classId}
              initialCompleted={cls.completions.length > 0}
            />
          )}
        </div>

        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Contenido
          </h2>
          <div className="flex flex-col gap-3">
            {cls.contentBlocks.map((block) => (
              <ContentBlockRow
                key={block.id}
                levelId={levelId}
                courseId={courseId}
                classId={classId}
                isTeacher={isTeacher}
                block={{ id: block.id, body: block.body }}
              />
            ))}
            {cls.contentBlocks.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
                Esta clase todavia no tiene contenido.
              </p>
            )}
          </div>
          {isTeacher && (
            <div className="mt-3">
              <AddContentBlockForm levelId={levelId} courseId={courseId} classId={classId} />
            </div>
          )}
        </section>

        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Material adjunto
          </h2>
          <div className="flex flex-col gap-2">
            {cls.attachments.map((attachment) => {
              const style = ATTACHMENT_TYPE_STYLES[attachment.type];
              return (
                <div
                  key={attachment.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                >
                  <a
                    href={attachment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-slate-700 hover:text-sky-700"
                  >
                    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${style.className}`}>
                      {style.label}
                    </span>
                    <span className="underline-offset-2 hover:underline">
                      {attachment.filename || attachment.url}
                    </span>
                  </a>
                  {isTeacher && (
                    <form action={deleteAttachment.bind(null, levelId, courseId, classId, attachment.id)}>
                      <button type="submit" className="text-xs font-medium text-red-500 hover:text-red-700 hover:underline">
                        Eliminar
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
            {cls.attachments.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
                No hay material adjunto todavia.
              </p>
            )}
          </div>
          {isTeacher && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-sky-100 bg-white p-4">
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500">
                  Subir archivo (PDF, video, audio, imagen &mdash; max 20MB)
                </p>
                <AddAttachmentFileForm levelId={levelId} courseId={courseId} classId={classId} />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500">O agregar un link externo</p>
                <AddAttachmentLinkForm levelId={levelId} courseId={courseId} classId={classId} />
              </div>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Comentarios
          </h2>
          <div className="mb-4 flex flex-col gap-3">
            {cls.comments.map((comment) => (
              <div key={comment.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">
                  {initials(comment.author.name)}
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {comment.author.name}{" "}
                    <span className="font-normal text-slate-400">
                      ({comment.author.role === "TEACHER" ? "profesor" : "alumno"})
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-slate-700">{comment.body}</p>
                </div>
              </div>
            ))}
            {cls.comments.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-500">
                Todavia no hay comentarios.
              </p>
            )}
          </div>
          <AddCommentForm levelId={levelId} courseId={courseId} classId={classId} />
        </section>
      </main>
    </div>
  );
}
