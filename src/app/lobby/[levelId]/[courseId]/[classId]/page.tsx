import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AddContentBlockForm } from "@/components/AddContentBlockForm";
import { AddAttachmentLinkForm } from "@/components/AddAttachmentLinkForm";
import { AddAttachmentFileForm } from "@/components/AddAttachmentFileForm";
import { AddCommentForm } from "@/components/AddCommentForm";
import { deleteContentBlock, deleteAttachment } from "@/lib/actions/content";

const ATTACHMENT_TYPE_LABELS: Record<string, string> = {
  PDF: "PDF",
  VIDEO: "Video",
  AUDIO: "Audio",
  IMAGE: "Imagen",
  LINK: "Link",
};

export default async function ClassPage({
  params,
}: {
  params: Promise<{ levelId: string; courseId: string; classId: string }>;
}) {
  const { levelId, courseId, classId } = await params;
  const [session, cls] = await Promise.all([
    auth(),
    prisma.class.findUnique({
      where: { id: classId },
      include: {
        course: true,
        contentBlocks: { orderBy: { order: "asc" } },
        attachments: { orderBy: { createdAt: "asc" } },
        comments: { orderBy: { createdAt: "asc" }, include: { author: true } },
      },
    }),
  ]);

  if (!cls || cls.courseId !== courseId || cls.course.levelId !== levelId) notFound();

  const isTeacher = session?.user.role === "TEACHER";

  return (
    <div className="min-h-screen bg-sky-50">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Link href={`/lobby/${levelId}/${courseId}`} className="text-sm text-sky-600 hover:underline">
          &larr; Volver a {cls.course.title}
        </Link>
        <h1 className="mb-1 mt-2 text-2xl font-semibold text-slate-900">{cls.title}</h1>
        {cls.description && <p className="mb-6 text-slate-600">{cls.description}</p>}

        <section className="mb-8 flex flex-col gap-4">
          {cls.contentBlocks.map((block) => (
            <div
              key={block.id}
              className="flex items-start justify-between rounded-lg border border-sky-200 bg-white p-4"
            >
              <p className="whitespace-pre-wrap text-sm text-slate-800">{block.body}</p>
              {isTeacher && (
                <form action={deleteContentBlock.bind(null, levelId, courseId, classId, block.id)}>
                  <button type="submit" className="ml-4 shrink-0 text-xs text-red-600 hover:underline">
                    Eliminar
                  </button>
                </form>
              )}
            </div>
          ))}
          {cls.contentBlocks.length === 0 && (
            <p className="text-sm text-slate-500">Esta clase todavia no tiene contenido.</p>
          )}
          {isTeacher && (
            <AddContentBlockForm levelId={levelId} courseId={courseId} classId={classId} />
          )}
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Material adjunto</h2>
          <div className="flex flex-col gap-2">
            {cls.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between rounded-lg border border-sky-200 bg-white p-3"
              >
                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-sky-700 hover:underline"
                >
                  <span className="mr-2 rounded bg-sky-100 px-1.5 py-0.5 text-xs font-medium text-sky-700">
                    {ATTACHMENT_TYPE_LABELS[attachment.type]}
                  </span>
                  {attachment.filename || attachment.url}
                </a>
                {isTeacher && (
                  <form action={deleteAttachment.bind(null, levelId, courseId, classId, attachment.id)}>
                    <button type="submit" className="text-xs text-red-600 hover:underline">
                      Eliminar
                    </button>
                  </form>
                )}
              </div>
            ))}
            {cls.attachments.length === 0 && (
              <p className="text-sm text-slate-500">No hay material adjunto todavia.</p>
            )}
          </div>
          {isTeacher && (
            <div className="mt-4 flex flex-col gap-3">
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500">Subir archivo (PDF, video, audio, imagen — max 20MB)</p>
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
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Comentarios</h2>
          <div className="mb-4 flex flex-col gap-3">
            {cls.comments.map((comment) => (
              <div key={comment.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-medium text-slate-500">
                  {comment.author.name}{" "}
                  <span className="font-normal text-slate-400">
                    ({comment.author.role === "TEACHER" ? "profesor" : "alumno"})
                  </span>
                </p>
                <p className="mt-1 text-sm text-slate-800">{comment.body}</p>
              </div>
            ))}
            {cls.comments.length === 0 && (
              <p className="text-sm text-slate-500">Todavia no hay comentarios.</p>
            )}
          </div>
          <AddCommentForm levelId={levelId} courseId={courseId} classId={classId} />
        </section>
      </main>
    </div>
  );
}
