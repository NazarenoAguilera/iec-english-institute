import { deleteAttachment } from "@/lib/actions/content";
import { getEmbedInfo } from "@/lib/mediaEmbed";

const ATTACHMENT_TYPE_STYLES: Record<string, { label: string; className: string }> = {
  PDF: { label: "PDF", className: "bg-blue-100 text-blue-700" },
  VIDEO: { label: "Video", className: "bg-indigo-100 text-indigo-700" },
  AUDIO: { label: "Audio", className: "bg-cyan-100 text-cyan-700" },
  IMAGE: { label: "Imagen", className: "bg-sky-100 text-sky-700" },
  LINK: { label: "Link", className: "bg-slate-100 text-slate-600" },
};

export function AttachmentCard({
  levelId,
  courseId,
  classId,
  isTeacher,
  attachment,
}: {
  levelId: string;
  courseId: string;
  classId: string;
  isTeacher: boolean;
  attachment: { id: string; type: string; url: string; filename: string | null };
}) {
  const style = ATTACHMENT_TYPE_STYLES[attachment.type] ?? ATTACHMENT_TYPE_STYLES.LINK;
  const embed = getEmbedInfo(attachment);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between p-3">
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
            <button
              type="submit"
              className="text-xs font-medium text-red-500 hover:text-red-700 hover:underline"
            >
              Eliminar
            </button>
          </form>
        )}
      </div>

      {(embed.kind === "youtube" || embed.kind === "vimeo") && (
        <div className="aspect-video w-full bg-black">
          <iframe
            src={embed.embedUrl}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {embed.kind === "video" && (
        <video controls className="max-h-[480px] w-full bg-black" src={embed.url} />
      )}

      {embed.kind === "audio" && (
        <div className="px-3 pb-3">
          <audio controls className="w-full" src={embed.url} />
        </div>
      )}

      {embed.kind === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={embed.url}
          alt={attachment.filename ?? "Imagen adjunta"}
          className="max-h-96 w-full bg-slate-50 object-contain"
        />
      )}

      {embed.kind === "pdf" && (
        <iframe src={embed.url} className="h-[480px] w-full border-t border-slate-100" />
      )}
    </div>
  );
}
